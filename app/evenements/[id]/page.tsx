"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/lib/useProfile";
import { CONFIG, EVENT_KINDS, errorMessage, formatDate } from "@/lib/config";
import { inviteLink, inviteMessage, whatsappUrl } from "@/lib/invite";
import { isProActive, type EventRow, type Guest } from "@/lib/types";

const STATUS_LABEL: Record<Guest["status"], string> = { en_attente: "En attente", confirme: "Confirmé", decline: "Ne vient pas" };
const STATUS_STYLE: Record<Guest["status"], string> = {
  en_attente: "bg-[#FDF1DE] text-wait",
  confirme: "bg-[#E6F4EC] text-ok",
  decline: "bg-red-50 text-red-700",
};

const emptyGuest = { name: "", phone: "", family: "", table_name: "", seats: 1 };

export default function EventPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useProfile();
  const [ev, setEv] = useState<EventRow | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState(emptyGuest);
  const [bulk, setBulk] = useState("");
  const [showBulk, setShowBulk] = useState(false);
  const [editing, setEditing] = useState<Guest | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"tous" | Guest["status"] | "arrives">("tous");
  const [showSettings, setShowSettings] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [{ data: e, error: e1 }, { data: g, error: e2 }] = await Promise.all([
      supabase.from("events").select("*").eq("id", id).maybeSingle(),
      supabase.from("guests").select("*").eq("event_id", id).order("family", { nullsFirst: false }).order("name"),
    ]);
    if (e1 || e2) setError(errorMessage(e1 || e2));
    setEv((e as EventRow) ?? null);
    setGuests((g as Guest[]) ?? []);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  const active = !!ev && (ev.paid || isProActive(profile));

  const stats = useMemo(() => {
    const s = { invites: guests.length, places: 0, attendus: 0, attente: 0, declines: 0, arrives: 0 };
    for (const g of guests) {
      s.places += g.seats;
      if (g.status === "confirme") s.attendus += g.confirmed_seats;
      if (g.status === "en_attente") s.attente += 1;
      if (g.status === "decline") s.declines += 1;
      if (g.checked_in_at) s.arrives += g.status === "confirme" ? g.confirmed_seats : g.seats;
    }
    return s;
  }, [guests]);

  const tables = useMemo(() => {
    const m = new Map<string, { places: number; confirmes: number; noms: string[] }>();
    for (const g of guests) {
      const k = g.table_name?.trim() || "Sans table";
      const t = m.get(k) ?? { places: 0, confirmes: 0, noms: [] };
      t.places += g.seats;
      if (g.status === "confirme") t.confirmes += g.confirmed_seats;
      t.noms.push(g.name);
      m.set(k, t);
    }
    return Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0], "fr", { numeric: true }));
  }, [guests]);

  const visible = guests.filter((g) => {
    const q = search.trim().toLowerCase();
    if (q && !`${g.name} ${g.family ?? ""} ${g.table_name ?? ""} ${g.phone ?? ""}`.toLowerCase().includes(q)) return false;
    if (filter === "arrives") return !!g.checked_in_at;
    if (filter !== "tous") return g.status === filter;
    return true;
  });

  async function addGuest(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await createClient().from("guests").insert({
      event_id: id,
      name: form.name.trim(),
      phone: form.phone.trim() || null,
      family: form.family.trim() || null,
      table_name: form.table_name.trim() || null,
      seats: Math.max(1, Math.min(50, Number(form.seats) || 1)),
    });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    setForm({ ...emptyGuest, family: form.family, table_name: form.table_name });
    load();
  }

  async function addBulk() {
    const rows = bulk
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const [name, phone, seats, table_name, family] = l.split(/[;,\t]/).map((x) => x?.trim());
        return {
          event_id: id,
          name,
          phone: phone || null,
          seats: Math.max(1, Math.min(50, Number(seats) || 1)),
          table_name: table_name || null,
          family: family || null,
        };
      })
      .filter((r) => r.name);
    if (!rows.length) return;
    setBusy(true);
    setError("");
    let added = 0;
    for (const r of rows) {
      const { error } = await createClient().from("guests").insert(r);
      if (error) {
        setError(`${added} invité(s) ajouté(s). ${errorMessage(error)}`);
        break;
      }
      added++;
    }
    setBusy(false);
    if (added === rows.length) {
      setNotice(`${added} invité(s) ajouté(s).`);
      setBulk("");
      setShowBulk(false);
    }
    load();
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const { error } = await createClient()
      .from("guests")
      .update({
        name: editing.name.trim(),
        phone: editing.phone?.trim() || null,
        family: editing.family?.trim() || null,
        table_name: editing.table_name?.trim() || null,
        seats: Math.max(1, Math.min(50, Number(editing.seats) || 1)),
        status: editing.status,
        confirmed_seats:
          editing.status === "confirme" ? Math.max(1, Math.min(Number(editing.seats) || 1, Number(editing.confirmed_seats) || Number(editing.seats) || 1)) : 0,
      })
      .eq("id", editing.id);
    if (error) return setError(errorMessage(error));
    setEditing(null);
    load();
  }

  async function removeGuest(g: Guest) {
    if (!confirm(`Supprimer ${g.name} de la liste ?`)) return;
    const { error } = await createClient().from("guests").delete().eq("id", g.id);
    if (error) return setError(errorMessage(error));
    load();
  }

  async function sendInvite(g: Guest) {
    if (!ev) return;
    const reminder = !!g.invited_at && g.status === "en_attente";
    window.open(whatsappUrl(g.phone, inviteMessage(ev, g, reminder)), "_blank", "noopener");
    await createClient().from("guests").update({ invited_at: new Date().toISOString() }).eq("id", g.id);
    load();
  }

  async function copyLink(g: Guest) {
    try {
      await navigator.clipboard.writeText(inviteLink(g.token));
      setNotice(`Lien d'invitation de ${g.name} copié.`);
    } catch {
      prompt("Copie ce lien :", inviteLink(g.token));
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!ev) return;
    const { error } = await createClient()
      .from("events")
      .update({
        title: ev.title.trim(),
        kind: ev.kind,
        event_date: ev.event_date || null,
        event_time: ev.event_time || null,
        venue: ev.venue || null,
        message: ev.message || null,
      })
      .eq("id", ev.id);
    if (error) return setError(errorMessage(error));
    setShowSettings(false);
    setNotice("Événement mis à jour.");
    load();
  }

  async function deleteEvent() {
    if (!ev || !confirm(`Supprimer définitivement « ${ev.title} » et tous ses invités ? Cette action est irréversible.`)) return;
    const { error } = await createClient().from("events").delete().eq("id", ev.id);
    if (error) return setError(errorMessage(error));
    router.push("/tableau-de-bord");
  }

  if (loading) return <div className="min-h-screen bg-lil"><AppHeader /><p className="container-x py-8 text-muted">Chargement…</p></div>;
  if (!ev) return <div className="min-h-screen bg-lil"><AppHeader /><p className="container-x py-8">Événement introuvable. <Link href="/tableau-de-bord" className="text-aub underline">Retour</Link></p></div>;

  return (
    <div className="min-h-screen bg-lil">
      <AppHeader isAdmin={profile?.is_admin} />
      <main className="container-x py-8">
        <Link href="/tableau-de-bord" className="text-sm font-semibold text-aub">← Mes événements</Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-wait">{EVENT_KINDS[ev.kind] ?? ev.kind}</p>
            <h1 className="text-3xl font-bold">{ev.title}</h1>
            <p className="text-muted">{[formatDate(ev.event_date), ev.event_time, ev.venue].filter(Boolean).join(" · ") || "Date et lieu à préciser"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/evenements/${ev.id}/accueil`} className="btn-primary">Accueil jour J</Link>
            <button onClick={() => setShowSettings((s) => !s)} className="btn-outline">Modifier</button>
          </div>
        </div>

        {!active && (
          <div className="mt-5 rounded-2xl border border-[#F0D7AE] bg-[#FFF8EC] p-4 text-sm">
            <strong>Essai gratuit :</strong> {guests.length} / {CONFIG.freeGuestLimit} invités.{" "}
            <Link href={`/abonnement?evenement=${ev.id}`} className="font-semibold text-aub underline">Activer cet événement</Link> pour inviter sans limite.
          </div>
        )}

        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mt-4 rounded-xl bg-[#E6F4EC] p-3 text-sm text-ok" onClick={() => setNotice("")}>{notice}</p>}

        {showSettings && (
          <form onSubmit={saveSettings} className="card mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label htmlFor="t" className="label">Nom</label><input id="t" required className="input" value={ev.title} onChange={(e) => setEv({ ...ev, title: e.target.value })} /></div>
            <div><label htmlFor="k" className="label">Type</label>
              <select id="k" className="input" value={ev.kind} onChange={(e) => setEv({ ...ev, kind: e.target.value })}>
                {Object.entries(EVENT_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select></div>
            <div><label htmlFor="v" className="label">Lieu</label><input id="v" className="input" value={ev.venue ?? ""} onChange={(e) => setEv({ ...ev, venue: e.target.value })} /></div>
            <div><label htmlFor="d" className="label">Date</label><input id="d" type="date" className="input" value={ev.event_date ?? ""} onChange={(e) => setEv({ ...ev, event_date: e.target.value })} /></div>
            <div><label htmlFor="h" className="label">Heure</label><input id="h" type="time" className="input" value={ev.event_time ?? ""} onChange={(e) => setEv({ ...ev, event_time: e.target.value })} /></div>
            <div className="sm:col-span-2"><label htmlFor="m" className="label">Message pour les invités</label><textarea id="m" rows={3} className="input" value={ev.message ?? ""} onChange={(e) => setEv({ ...ev, message: e.target.value })} /></div>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button type="submit" className="btn-primary">Enregistrer</button>
              <button type="button" onClick={deleteEvent} className="btn text-red-700 hover:bg-red-50">Supprimer l&apos;événement</button>
            </div>
          </form>
        )}

        <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            ["Invitations", stats.invites, "text-ink", "bg-white"],
            ["Personnes attendues", stats.attendus, "text-ok", "bg-[#E6F4EC]"],
            ["En attente", stats.attente, "text-wait", "bg-[#FDF1DE]"],
            ["Ne viennent pas", stats.declines, "text-red-700", "bg-red-50"],
            ["Déjà arrivés", stats.arrives, "text-aub", "bg-white"],
          ].map(([l, n, c, bg]) => (
            <div key={l as string} className={`rounded-2xl p-4 ${bg}`}>
              <p className={`font-display text-3xl font-extrabold ${c}`}>{n as number}</p>
              <p className="text-sm text-muted">{l as string}</p>
            </div>
          ))}
        </section>

        <section className="card mt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Ajouter des invités</h2>
            <button type="button" onClick={() => setShowBulk((s) => !s)} className="text-sm font-semibold text-aub underline">
              {showBulk ? "Ajouter un par un" : "Coller une liste"}
            </button>
          </div>
          {showBulk ? (
            <div className="flex flex-col gap-3">
              <label htmlFor="bulk" className="label">Une ligne par invité : Nom ; téléphone ; places ; table ; famille</label>
              <textarea id="bulk" rows={6} className="input font-mono text-sm" placeholder={"Famille Nzé ; 077123456 ; 4 ; Table 1 ; Nzé\nMme Moussavou ; 066112233 ; 2 ; Table 2"} value={bulk} onChange={(e) => setBulk(e.target.value)} />
              <button type="button" onClick={addBulk} disabled={busy} className="btn-primary self-start">{busy ? "Ajout…" : "Ajouter la liste"}</button>
            </div>
          ) : (
            <form onSubmit={addGuest} className="grid gap-3 sm:grid-cols-6">
              <div className="sm:col-span-2"><label htmlFor="gn" className="label">Nom</label><input id="gn" required className="input" placeholder="Famille Nzé" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="sm:col-span-2"><label htmlFor="gp" className="label">WhatsApp</label><input id="gp" type="tel" className="input" placeholder="077 12 34 56" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><label htmlFor="gs" className="label">Places</label><input id="gs" type="number" min={1} max={50} className="input" value={form.seats} onChange={(e) => setForm({ ...form, seats: Number(e.target.value) })} /></div>
              <div><label htmlFor="gt" className="label">Table</label><input id="gt" className="input" placeholder="Table 1" value={form.table_name} onChange={(e) => setForm({ ...form, table_name: e.target.value })} /></div>
              <div className="sm:col-span-2"><label htmlFor="gf" className="label">Famille ou groupe</label><input id="gf" className="input" placeholder="Famille du marié" value={form.family} onChange={(e) => setForm({ ...form, family: e.target.value })} /></div>
              <div className="flex items-end sm:col-span-4"><button type="submit" disabled={busy} className="btn-primary">{busy ? "Ajout…" : "Ajouter l'invité"}</button></div>
            </form>
          )}
        </section>

        <section className="card mt-6">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 className="mr-auto text-xl font-bold">Liste des invités</h2>
            <input aria-label="Rechercher un invité" className="input max-w-[220px] py-2" placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select aria-label="Filtrer" className="input max-w-[180px] py-2" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
              <option value="tous">Tous</option>
              <option value="en_attente">En attente</option>
              <option value="confirme">Confirmés</option>
              <option value="decline">Ne viennent pas</option>
              <option value="arrives">Déjà arrivés</option>
            </select>
          </div>
          {visible.length === 0 ? (
            <p className="text-muted">{guests.length ? "Aucun invité ne correspond." : "Ajoute ton premier invité ci-dessus."}</p>
          ) : (
            <ul className="divide-y divide-[#EEEAF4]">
              {visible.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-[1_1_220px]">
                    <p className="font-semibold">{g.name} <span className="font-normal text-muted">· {g.status === "confirme" ? `${g.confirmed_seats}/${g.seats}` : g.seats} pers.</span></p>
                    <p className="text-sm text-muted">{[g.family, g.table_name, g.phone].filter(Boolean).join(" · ") || "—"}{g.invited_at ? " · invité ✓" : ""}{g.checked_in_at ? " · arrivé ✓" : ""}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[g.status]}`}>{STATUS_LABEL[g.status]}</span>
                  <div className="flex flex-wrap gap-1">
                    <button onClick={() => sendInvite(g)} className="btn-wa px-4 py-2 text-sm">{g.invited_at && g.status === "en_attente" ? "Relancer" : "WhatsApp"}</button>
                    <button onClick={() => copyLink(g)} className="btn-ghost px-3 py-2 text-sm">Lien</button>
                    <button onClick={() => setEditing({ ...g })} className="btn-ghost px-3 py-2 text-sm">Modifier</button>
                    <button onClick={() => removeGuest(g)} className="btn-ghost px-3 py-2 text-sm text-red-700" aria-label={`Supprimer ${g.name}`}>Suppr.</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {tables.length > 0 && (
          <section className="card mt-6">
            <h2 className="mb-4 text-xl font-bold">Plan des tables</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tables.map(([name, t]) => (
                <div key={name} className="rounded-2xl bg-lil p-4">
                  <div className="flex items-baseline justify-between"><p className="font-bold">{name}</p><p className="text-sm text-muted">{t.confirmes} confirmés / {t.places} places</p></div>
                  <p className="mt-1 text-sm text-muted">{t.noms.join(", ")}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label={`Modifier ${editing.name}`}>
          <form onSubmit={saveEdit} className="grid w-full max-w-lg gap-3 rounded-3xl bg-white p-6 sm:grid-cols-2">
            <h2 className="text-xl font-bold sm:col-span-2">Modifier l&apos;invité</h2>
            <div className="sm:col-span-2"><label htmlFor="en" className="label">Nom</label><input id="en" required className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
            <div><label htmlFor="ep" className="label">WhatsApp</label><input id="ep" className="input" value={editing.phone ?? ""} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></div>
            <div><label htmlFor="es" className="label">Places</label><input id="es" type="number" min={1} max={50} className="input" value={editing.seats} onChange={(e) => setEditing({ ...editing, seats: Number(e.target.value) })} /></div>
            <div><label htmlFor="et" className="label">Table</label><input id="et" className="input" value={editing.table_name ?? ""} onChange={(e) => setEditing({ ...editing, table_name: e.target.value })} /></div>
            <div><label htmlFor="ef" className="label">Famille</label><input id="ef" className="input" value={editing.family ?? ""} onChange={(e) => setEditing({ ...editing, family: e.target.value })} /></div>
            <div><label htmlFor="est" className="label">Réponse</label>
              <select id="est" className="input" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as Guest["status"] })}>
                <option value="en_attente">En attente</option><option value="confirme">Confirmé</option><option value="decline">Ne vient pas</option>
              </select></div>
            {editing.status === "confirme" && (
              <div><label htmlFor="ec" className="label">Personnes confirmées</label><input id="ec" type="number" min={1} max={editing.seats} className="input" value={editing.confirmed_seats || editing.seats} onChange={(e) => setEditing({ ...editing, confirmed_seats: Number(e.target.value) })} /></div>
            )}
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" className="btn-primary">Enregistrer</button>
              <button type="button" onClick={() => setEditing(null)} className="btn-ghost">Annuler</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
