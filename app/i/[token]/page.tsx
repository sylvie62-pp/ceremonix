"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import QRCode from "qrcode";
import { LogoMark } from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";
import { EVENT_KINDS, errorMessage, formatDate } from "@/lib/config";

type Invitation = {
  guest: { name: string; seats: number; status: "en_attente" | "confirme" | "decline"; confirmed_seats: number; table_name: string | null; token: string };
  event: { title: string; kind: string; event_date: string | null; event_time: string | null; venue: string | null; message: string | null };
};

export default function InvitationPage() {
  const { token } = useParams<{ token: string }>();
  const [inv, setInv] = useState<Invitation | null>(null);
  const [state, setState] = useState<"chargement" | "ok" | "introuvable">("chargement");
  const [seats, setSeats] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [qr, setQr] = useState("");
  const [changing, setChanging] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await createClient().rpc("get_invitation", { p_token: token });
    if (error || !data) return setState("introuvable");
    const i = data as Invitation;
    setInv(i);
    setSeats(i.guest.status === "confirme" ? i.guest.confirmed_seats : i.guest.seats);
    setState("ok");
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (inv?.guest.status === "confirme") {
      QRCode.toDataURL(`CEREMONIX:${inv.guest.token}`, { width: 520, margin: 1, color: { dark: "#1B1530", light: "#FFFFFF" } }).then(setQr);
    }
  }, [inv]);

  async function respond(status: "confirme" | "decline") {
    setBusy(true);
    setError("");
    const { error } = await createClient().rpc("respond_invitation", { p_token: token, p_status: status, p_seats: seats });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    setChanging(false);
    load();
  }

  if (state === "chargement") return <main className="flex min-h-screen items-center justify-center bg-lil"><p className="text-muted">Chargement de votre invitation…</p></main>;
  if (state === "introuvable" || !inv)
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-lil p-6 text-center">
        <LogoMark size={48} />
        <h1 className="text-2xl font-bold">Invitation introuvable</h1>
        <p className="text-muted">Ce lien n&apos;est plus valable. Demandez un nouveau lien à l&apos;organisateur.</p>
      </main>
    );

  const { guest: g, event: e } = inv;
  const answered = g.status !== "en_attente" && !changing;

  return (
    <main className="min-h-screen bg-lil px-5 py-10">
      <div className="mx-auto flex max-w-md flex-col gap-6 rounded-[28px] bg-white p-7 shadow-sm">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-wait">{EVENT_KINDS[e.kind] ?? "Invitation"}</p>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight">{e.title}</h1>
          <p className="mt-3 text-lg">Bonjour <strong>{g.name}</strong>,</p>
          <p className="text-muted">vous êtes invité(e) !</p>
        </div>

        <div className="flex flex-col gap-2 rounded-2xl bg-lil p-5 text-[15px]">
          {e.event_date && <p><strong>Date :</strong> {formatDate(e.event_date)}{e.event_time ? ` à ${e.event_time}` : ""}</p>}
          {e.venue && <p><strong>Lieu :</strong> {e.venue}</p>}
          <p><strong>Places réservées :</strong> {g.seats} personne{g.seats > 1 ? "s" : ""}</p>
          {g.table_name && g.status === "confirme" && <p><strong>Table :</strong> {g.table_name}</p>}
        </div>

        {e.message && <p className="whitespace-pre-line text-center italic text-muted">{e.message}</p>}

        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {answered ? (
          g.status === "confirme" ? (
            <div className="flex flex-col items-center gap-3 text-center">
              <p className="rounded-full bg-[#E6F4EC] px-4 py-2 font-semibold text-ok">Présence confirmée · {g.confirmed_seats} personne{g.confirmed_seats > 1 ? "s" : ""}</p>
              {qr && <img src={qr} alt="QR code d'entrée à présenter à l'accueil" width={260} height={260} className="rounded-xl border border-[#EEEAF4]" />}
              <p className="text-sm text-muted">Présentez ce QR code à l&apos;entrée le jour J. Faites une capture d&apos;écran pour le garder.</p>
              <button onClick={() => setChanging(true)} className="text-sm font-semibold text-aub underline">Modifier ma réponse</button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 text-center">
              <p className="rounded-full bg-red-50 px-4 py-2 font-semibold text-red-700">Vous avez indiqué ne pas pouvoir venir</p>
              <button onClick={() => setChanging(true)} className="text-sm font-semibold text-aub underline">Modifier ma réponse</button>
            </div>
          )
        ) : (
          <div className="flex flex-col gap-4">
            {g.seats > 1 && (
              <div>
                <label htmlFor="seats" className="label">Combien serez-vous ?</label>
                <select id="seats" className="input" value={seats} onChange={(ev) => setSeats(Number(ev.target.value))}>
                  {Array.from({ length: g.seats }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} personne{n > 1 ? "s" : ""}</option>)}
                </select>
              </div>
            )}
            <button onClick={() => respond("confirme")} disabled={busy} className="btn-wa w-full py-4 text-lg">Je serai présent(e)</button>
            <button onClick={() => respond("decline")} disabled={busy} className="btn-ghost w-full border border-[#E4DFEE]">Je ne pourrai pas venir</button>
          </div>
        )}

        <p className="flex items-center justify-center gap-2 text-xs text-muted">
          <LogoMark size={18} /> Invitation créée avec <a href="/" className="font-semibold text-aub">Ceremonix</a>
        </p>
      </div>
    </main>
  );
}
