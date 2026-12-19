"use client";

import { useCallback, useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/lib/useProfile";
import { errorMessage, formatDate } from "@/lib/config";
import type { EventRow } from "@/lib/types";

type AdminUser = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  plan: "essai" | "pro";
  pro_until: string | null;
  created_at: string;
  events_count: number;
};

export default function AdminPage() {
  const { profile, loading } = useProfile();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [events, setEvents] = useState<(EventRow & { guests: { count: number }[] })[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const [{ data: u, error: e1 }, { data: ev, error: e2 }] = await Promise.all([
      supabase.rpc("admin_list_users"),
      supabase.from("events").select("*, guests(count)").order("created_at", { ascending: false }).limit(500),
    ]);
    if (e1 || e2) setError(errorMessage(e1 || e2));
    setUsers((u as AdminUser[]) ?? []);
    setEvents((ev as (EventRow & { guests: { count: number }[] })[]) ?? []);
  }, []);

  useEffect(() => {
    if (profile?.is_admin) load();
  }, [profile, load]);

  async function setPro(u: AdminUser, months: number) {
    const { error } = await createClient().rpc("admin_set_pro", { p_user: u.id, p_months: months });
    if (error) return setError(errorMessage(error));
    setNotice(months > 0 ? `${u.email} : Pro prolongé de ${months} mois.` : `${u.email} : retour à l'essai.`);
    load();
  }

  async function setPaid(e: EventRow, paid: boolean) {
    const { error } = await createClient().rpc("admin_set_event_paid", { p_event: e.id, p_paid: paid });
    if (error) return setError(errorMessage(error));
    setNotice(`« ${e.title} » ${paid ? "activé" : "désactivé"}.`);
    load();
  }

  if (loading) return <div className="min-h-screen bg-lil"><AppHeader /></div>;
  if (!profile?.is_admin)
    return (
      <div className="min-h-screen bg-lil">
        <AppHeader />
        <p className="container-x py-8">Accès réservé à l&apos;administrateur.</p>
      </div>
    );

  const q = search.trim().toLowerCase();
  const emailOf = (id: string) => users.find((u) => u.id === id)?.email ?? "";
  const fu = users.filter((u) => !q || `${u.email} ${u.full_name ?? ""} ${u.phone ?? ""}`.toLowerCase().includes(q));
  const fe = events.filter((e) => !q || `${e.title} ${emailOf(e.owner_id)}`.toLowerCase().includes(q));
  const proCount = users.filter((u) => u.plan === "pro" && (!u.pro_until || new Date(u.pro_until) > new Date())).length;

  return (
    <div className="min-h-screen bg-lil">
      <AppHeader isAdmin />
      <main className="container-x py-8">
        <h1 className="text-3xl font-bold">Administration</h1>
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white p-4"><p className="font-display text-3xl font-extrabold">{users.length}</p><p className="text-sm text-muted">comptes</p></div>
          <div className="rounded-2xl bg-white p-4"><p className="font-display text-3xl font-extrabold text-aub">{proCount}</p><p className="text-sm text-muted">Pro actifs</p></div>
          <div className="rounded-2xl bg-white p-4"><p className="font-display text-3xl font-extrabold text-ok">{events.filter((e) => e.paid).length}</p><p className="text-sm text-muted">événements payés</p></div>
        </div>

        <input aria-label="Rechercher" className="input mt-6 max-w-md" placeholder="Rechercher un email ou un événement" value={search} onChange={(e) => setSearch(e.target.value)} />
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mt-4 rounded-xl bg-[#E6F4EC] p-3 text-sm text-ok">{notice}</p>}

        <section className="card mt-6 overflow-x-auto">
          <h2 className="mb-3 text-xl font-bold">Comptes</h2>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="text-muted"><th className="py-2">Email</th><th>Offre</th><th>Événements</th><th>Inscrit le</th><th>Actions</th></tr></thead>
            <tbody>
              {fu.map((u) => {
                const active = u.plan === "pro" && (!u.pro_until || new Date(u.pro_until) > new Date());
                return (
                  <tr key={u.id} className="border-t border-[#EEEAF4]">
                    <td className="py-2">{u.email}</td>
                    <td>{active ? `Pro → ${u.pro_until ? new Date(u.pro_until).toLocaleDateString("fr-FR") : "illimité"}` : "Essai"}</td>
                    <td>{u.events_count}</td>
                    <td>{new Date(u.created_at).toLocaleDateString("fr-FR")}</td>
                    <td className="flex flex-wrap gap-1 py-2">
                      <button onClick={() => setPro(u, 1)} className="btn-primary px-3 py-1.5 text-xs">Pro +1 mois</button>
                      {active && <button onClick={() => setPro(u, 0)} className="btn-ghost px-3 py-1.5 text-xs">Retirer Pro</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="card mt-6 overflow-x-auto">
          <h2 className="mb-3 text-xl font-bold">Événements</h2>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="text-muted"><th className="py-2">Événement</th><th>Organisateur</th><th>Date</th><th>Invités</th><th>Paiement</th></tr></thead>
            <tbody>
              {fe.map((e) => (
                <tr key={e.id} className="border-t border-[#EEEAF4]">
                  <td className="py-2 font-semibold">{e.title}</td>
                  <td>{emailOf(e.owner_id)}</td>
                  <td>{formatDate(e.event_date)}</td>
                  <td>{e.guests?.[0]?.count ?? 0}</td>
                  <td className="py-2">
                    {e.paid ? (
                      <button onClick={() => setPaid(e, false)} className="btn-ghost px-3 py-1.5 text-xs text-ok">Payé ✓ (annuler)</button>
                    ) : (
                      <button onClick={() => setPaid(e, true)} className="btn-wa px-3 py-1.5 text-xs">Marquer payé</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
