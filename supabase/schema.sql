-- =========================================================
-- Ceremonix : schéma de la base de données (Supabase / Postgres)
-- À coller en entier dans Supabase > SQL Editor > New query > Run
-- =========================================================

-- ---------- Profils des organisateurs ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  phone text,
  plan text not null default 'essai' check (plan in ('essai', 'pro')),
  pro_until timestamptz,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- Crée automatiquement un profil à chaque inscription
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Fonctions utilitaires ----------
create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_pro(p_user uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select coalesce((
    select plan = 'pro' and (pro_until is null or pro_until > now())
    from public.profiles where id = p_user
  ), false)
$$;

-- ---------- Événements ----------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  kind text not null default 'mariage',
  event_date date,
  event_time text,
  venue text,
  message text,
  paid boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists events_owner_idx on public.events (owner_id);

-- ---------- Invités ----------
create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  phone text,
  family text,
  table_name text,
  seats int not null default 1 check (seats between 1 and 50),
  status text not null default 'en_attente' check (status in ('en_attente', 'confirme', 'decline')),
  confirmed_seats int not null default 0 check (confirmed_seats >= 0),
  invited_at timestamptz,
  checked_in_at timestamptz,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);
create index if not exists guests_event_idx on public.guests (event_id);

-- ---------- Règles de l'offre d'essai ----------
-- Essai gratuit : 1 événement non payé, 30 invités maximum.
-- Événement payé ou compte Pro actif : sans limite.
create or replace function public.event_is_active(p_event uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select coalesce((select e.paid or public.is_pro(e.owner_id) from public.events e where e.id = p_event), false)
$$;

create or replace function public.enforce_event_rules()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_admin() then
      new.paid := false;
      new.owner_id := auth.uid();
      if not public.is_pro(new.owner_id) and
         (select count(*) from public.events where owner_id = new.owner_id and paid = false) >= 1 then
        raise exception 'LIMITE_EVENEMENTS';
      end if;
    end if;
  elsif tg_op = 'UPDATE' then
    if not public.is_admin() then
      if new.paid is distinct from old.paid or new.owner_id is distinct from old.owner_id then
        raise exception 'MODIFICATION_INTERDITE';
      end if;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists events_rules on public.events;
create trigger events_rules before insert or update on public.events
  for each row execute function public.enforce_event_rules();

create or replace function public.enforce_guest_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.event_is_active(new.event_id) and
     (select count(*) from public.guests where event_id = new.event_id) >= 30 then
    raise exception 'LIMITE_INVITES';
  end if;
  return new;
end $$;

drop trigger if exists guests_limit on public.guests;
create trigger guests_limit before insert on public.guests
  for each row execute function public.enforce_guest_limit();

-- ---------- Sécurité (Row Level Security) ----------
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.guests enable row level security;

drop policy if exists "profil lisible" on public.profiles;
create policy "profil lisible" on public.profiles for select
  using (id = auth.uid() or public.is_admin());

drop policy if exists "evenements du proprietaire" on public.events;
create policy "evenements du proprietaire" on public.events for all
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists "invites du proprietaire" on public.guests;
create policy "invites du proprietaire" on public.guests for all
  using (exists (select 1 from public.events e where e.id = event_id and (e.owner_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.events e where e.id = event_id and (e.owner_id = auth.uid() or public.is_admin())));

-- ---------- Profil : mise à jour par l'utilisateur (nom, téléphone seulement) ----------
create or replace function public.update_my_profile(p_full_name text, p_phone text)
returns void language sql security definer set search_path = public as $$
  update public.profiles set full_name = p_full_name, phone = p_phone where id = auth.uid();
$$;

-- ---------- Invitation publique (sans compte) ----------
create or replace function public.get_invitation(p_token text)
returns json language sql security definer stable set search_path = public as $$
  select json_build_object(
    'guest', json_build_object('name', g.name, 'seats', g.seats, 'status', g.status,
      'confirmed_seats', g.confirmed_seats, 'table_name', g.table_name, 'token', g.token),
    'event', json_build_object('title', e.title, 'kind', e.kind, 'event_date', e.event_date,
      'event_time', e.event_time, 'venue', e.venue, 'message', e.message))
  from public.guests g join public.events e on e.id = g.event_id
  where g.token = p_token
$$;

create or replace function public.respond_invitation(p_token text, p_status text, p_seats int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_status not in ('confirme', 'decline') then
    raise exception 'STATUT_INVALIDE';
  end if;
  update public.guests
     set status = p_status,
         confirmed_seats = case when p_status = 'confirme'
                                then greatest(1, least(coalesce(p_seats, 1), seats)) else 0 end
   where token = p_token;
  if not found then
    raise exception 'INVITATION_INTROUVABLE';
  end if;
end $$;

-- ---------- Administration (toi) ----------
create or replace function public.admin_list_users()
returns table (id uuid, email text, full_name text, phone text, plan text, pro_until timestamptz,
               created_at timestamptz, events_count bigint)
language plpgsql security definer stable set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'ACCES_REFUSE'; end if;
  return query
    select p.id, p.email, p.full_name, p.phone, p.plan, p.pro_until, p.created_at,
           (select count(*) from public.events e where e.owner_id = p.id)
    from public.profiles p order by p.created_at desc;
end $$;

create or replace function public.admin_set_pro(p_user uuid, p_months int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'ACCES_REFUSE'; end if;
  if p_months <= 0 then
    update public.profiles set plan = 'essai', pro_until = null where id = p_user;
  else
    update public.profiles
       set plan = 'pro',
           pro_until = greatest(coalesce(pro_until, now()), now()) + make_interval(months => p_months)
     where id = p_user;
  end if;
end $$;

create or replace function public.admin_set_event_paid(p_event uuid, p_paid boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'ACCES_REFUSE'; end if;
  update public.events set paid = p_paid where id = p_event;
end $$;

-- ---------- Droits d'exécution ----------
revoke all on function public.get_invitation(text) from public;
revoke all on function public.respond_invitation(text, text, int) from public;
grant execute on function public.get_invitation(text) to anon, authenticated;
grant execute on function public.respond_invitation(text, text, int) to anon, authenticated;
grant execute on function public.update_my_profile(text, text) to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_pro(uuid, int) to authenticated;
grant execute on function public.admin_set_event_paid(uuid, boolean) to authenticated;

-- =========================================================
-- APRÈS ta propre inscription dans l'application, rends-toi admin :
--   update public.profiles set is_admin = true where email = 'TON-EMAIL@exemple.com';
-- =========================================================
