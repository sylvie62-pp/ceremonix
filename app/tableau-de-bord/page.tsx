"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/lib/useProfile";
import { CONFIG, EVENT_KINDS, errorMessage, formatDate } from "@/lib/config";
import { isProActive, type EventRow } from "@/lib/types";

type EventWithCount = EventRow & { guests: { count: number }[] };

export default function Dashboard() {
  const router = useRouter();
  const { profile } = useProfile();
  const [events, setEvents] = useState<EventWithCount[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", kind: "mariage", event_date: "", event_time: "", venue: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const { data, error } = await createClient()
      .from("events")
      .select("*, guests(count)")
      .order("event_date", { ascending: true, nullsFirst: false });
    if (error) setError(errorMessage(error));
    setEvents((data as EventWithCount[]) ?? []);
  }
  useEffect(() => {
    load();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { data, error } = await createClient()
      .from("events")
      .insert({
        title: form.title.trim(),
        kind: form.kind,
        event_date: form.event_date || null,
        event_time: form.event_time || null,
        venue: form.venue || null,
        message: form.message || null,
      })
      .select("id")
      .single();
    setBusy(false);
    if (error) return setError(errorMessage(error));
    router.push(`/evenements/${data.id}`);
  }

  const pro = isProActive(profile);
  const mine = (events ?? []).filter((e) => !profile || e.owner_id === profile.id);

  return (
    <div className="min-h-screen bg-lil">
      <AppHeader isAdmin={profile?.is_admin} />
      <main className="container-x py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Mes événements</h1>
            <p className="text-muted">
              {pro
                ? `Offre Pro active${profile?.pro_until ? ` jusqu'au ${new Date(profile.pro_until).toLocaleDateString("fr-FR")}` : ""} : événements illimités.`
                : `Essai gratuit : 1 événement, ${CONFIG.freeGuestLimit} invités maximum. `}
              {!pro && <Link href="/abonnement" className="font-semibold text-aub underline">Voir les offres</Link>}
            </p>
          </div>
          <button onClick={() => setShowForm((s) => !s)} className="btn-primary">
            {showForm ? "Fermer" : "+ Nouvel événement"}
          </button>
        </div>

        {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {showForm && (
          <form onSubmit={create} className="card mb-8 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="title" className="label">Nom de l&apos;événement</label>
              <input id="title" required className="input" placeholder="Mariage de Paul et Grâce" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label htmlFor="kind" className="label">Type</label>
              <select id="kind" className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                {Object.entries(EVENT_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="venue" className="label">Lieu</label>
              <input id="venue" className="input" placeholder="Salle des fêtes, Libreville" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
            </div>
            <div>
              <label htmlFor="date" className="label">Date</label>
              <input id="date" type="date" className="input" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} />
            </div>
            <div>
              <label htmlFor="time" className="label">Heure</label>
              <input id="time" type="time" className="input" value={form.event_time} onChange={(e) => setForm({ ...form, event_time: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="message" className="label">Message pour les invités (facultatif)</label>
              <textarea id="message" rows={3} className="input" placeholder="Nous serions heureux de vous compter parmi nous…" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" disabled={busy} className="btn-primary">{busy ? "Création…" : "Créer l'événement"}</button>
            </div>
          </form>
        )}

        {events === null ? (
          <p className="text-muted">Chargement…</p>
        ) : mine.length === 0 ? (
          <div className="card text-center">
            <p className="mb-4 text-lg">Tu n&apos;as pas encore d&apos;événement.</p>
            <button onClick={() => setShowForm(true)} className="btn-primary">Créer mon premier événement</button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((ev) => (
              <Link key={ev.id} href={`/evenements/${ev.id}`} className="card flex flex-col gap-2 transition hover:border-aub">
                <p className="text-xs font-semibold uppercase tracking-wider text-wait">{EVENT_KINDS[ev.kind] ?? ev.kind}</p>
                <h2 className="text-xl font-bold">{ev.title}</h2>
                <p className="text-sm text-muted">{[formatDate(ev.event_date), ev.venue].filter(Boolean).join(" · ") || "Date à préciser"}</p>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span>{ev.guests?.[0]?.count ?? 0} invités</span>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ev.paid || pro ? "bg-[#E6F4EC] text-ok" : "bg-[#FDF1DE] text-wait"}`}>
                    {ev.paid ? "Activé" : pro ? "Pro" : "Essai"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
