"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { errorMessage } from "@/lib/config";
import type { EventRow, Guest } from "@/lib/types";

type Result = { kind: "ok" | "deja" | "inconnu" | "decline"; guest?: Guest };

// BarcodeDetector est disponible dans Chrome sur Android, pas encore partout.
type Detector = { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => Detector;
  }
}

export default function CheckInPage() {
  const { id } = useParams<{ id: string }>();
  const [ev, setEv] = useState<EventRow | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [search, setSearch] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanSupported, setScanSupported] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const guestsRef = useRef<Guest[]>([]);
  const lastRef = useRef<{ token: string; at: number }>({ token: "", at: 0 });

  const load = useCallback(async () => {
    const supabase = createClient();
    const [{ data: e }, { data: g, error: err }] = await Promise.all([
      supabase.from("events").select("*").eq("id", id).maybeSingle(),
      supabase.from("guests").select("*").eq("event_id", id).order("name"),
    ]);
    if (err) setError(errorMessage(err));
    setEv((e as EventRow) ?? null);
    setGuests((g as Guest[]) ?? []);
    guestsRef.current = (g as Guest[]) ?? [];
  }, [id]);

  useEffect(() => {
    load();
    setScanSupported(typeof window !== "undefined" && !!window.BarcodeDetector);
    const t = setInterval(load, 15000);
    return () => {
      clearInterval(t);
      stopScan();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  async function checkIn(g: Guest, undo = false) {
    const { error } = await createClient()
      .from("guests")
      .update({ checked_in_at: undo ? null : new Date().toISOString() })
      .eq("id", g.id);
    if (error) return setError(errorMessage(error));
    await load();
  }

  async function handleToken(token: string) {
    const g = guestsRef.current.find((x) => x.token === token);
    if (!g) return setResult({ kind: "inconnu" });
    if (g.checked_in_at) return setResult({ kind: "deja", guest: g });
    if (g.status === "decline") return setResult({ kind: "decline", guest: g });
    await checkIn(g);
    setResult({ kind: "ok", guest: g });
    if (navigator.vibrate) navigator.vibrate(120);
  }

  async function startScan() {
    setError("");
    if (!window.BarcodeDetector) return setScanSupported(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setScanning(true);
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      const tick = async () => {
        if (!streamRef.current) return;
        try {
          const codes = await detector.detect(video);
          const raw = codes[0]?.rawValue;
          if (raw) {
            const token = raw.replace(/^CEREMONIX:/, "").split("/").pop() ?? "";
            const now = Date.now();
            if (token !== lastRef.current.token || now - lastRef.current.at > 4000) {
              lastRef.current = { token, at: now };
              await handleToken(token);
            }
          }
        } catch {
          /* image pas encore prête */
        }
        setTimeout(tick, 300);
      };
      tick();
    } catch {
      setError("Impossible d'ouvrir la caméra. Autorise l'accès à la caméra, ou utilise la recherche par nom.");
      stopScan();
    }
  }

  function stopScan() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }

  const q = search.trim().toLowerCase();
  const found = q ? guests.filter((g) => `${g.name} ${g.family ?? ""} ${g.phone ?? ""}`.toLowerCase().includes(q)).slice(0, 20) : [];
  const expected = guests.filter((g) => g.status === "confirme").reduce((s, g) => s + g.confirmed_seats, 0);
  const arrived = guests.filter((g) => g.checked_in_at).reduce((s, g) => s + (g.status === "confirme" ? g.confirmed_seats : g.seats), 0);

  const banner: Record<Result["kind"], [string, string]> = {
    ok: ["bg-ok text-white", "Bienvenue !"],
    deja: ["bg-[#FDF1DE] text-wait", "Déjà enregistré"],
    decline: ["bg-red-600 text-white", "A répondu ne pas venir"],
    inconnu: ["bg-red-600 text-white", "QR code inconnu pour cet événement"],
  };

  return (
    <div className="min-h-screen bg-ink text-white">
      <header className="container-x flex flex-wrap items-center justify-between gap-3 py-4">
        <Link href={`/evenements/${id}`} className="text-sm font-semibold text-gold">← Retour à la liste</Link>
        <p className="text-sm text-[#D9D3E8]">{ev?.title}</p>
      </header>
      <main className="container-x flex flex-col gap-5 pb-10">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/10 p-4"><p className="font-display text-4xl font-extrabold text-gold">{arrived}</p><p className="text-sm text-[#D9D3E8]">arrivés</p></div>
          <div className="rounded-2xl bg-white/10 p-4"><p className="font-display text-4xl font-extrabold">{expected}</p><p className="text-sm text-[#D9D3E8]">attendus</p></div>
        </div>

        {result && (
          <div role="status" className={`rounded-2xl p-5 ${banner[result.kind][0]}`}>
            <p className="text-2xl font-bold">{banner[result.kind][1]}</p>
            {result.guest && (
              <p className="mt-1 text-lg">
                {result.guest.name} · {result.guest.status === "confirme" ? result.guest.confirmed_seats : result.guest.seats} pers.
                {result.guest.table_name ? ` · ${result.guest.table_name}` : ""}
              </p>
            )}
          </div>
        )}
        {error && <p role="alert" className="rounded-xl bg-red-600 p-3 text-sm">{error}</p>}

        <div className="flex flex-col gap-3 rounded-2xl bg-white/5 p-4">
          {scanSupported ? (
            <>
              <video ref={videoRef} playsInline muted className={`w-full rounded-xl bg-black ${scanning ? "block" : "hidden"}`} style={{ aspectRatio: "1 / 1", objectFit: "cover" }} />
              {scanning ? (
                <button onClick={stopScan} className="btn bg-white/15 text-white">Arrêter la caméra</button>
              ) : (
                <button onClick={startScan} className="btn bg-gold py-4 text-lg font-bold text-ink">Scanner un QR code</button>
              )}
            </>
          ) : (
            <p className="text-sm text-[#D9D3E8]">Le scan du QR code fonctionne avec Chrome sur Android. Sur ce téléphone, utilise la recherche par nom ci-dessous.</p>
          )}
        </div>

        <div>
          <label htmlFor="s" className="mb-1 block text-sm font-semibold">Rechercher un invité</label>
          <input id="s" className="input text-ink" placeholder="Nom, famille ou téléphone" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <ul className="flex flex-col gap-2">
          {found.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white/10 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{g.name}</p>
                <p className="text-sm text-[#D9D3E8]">
                  {g.status === "confirme" ? `${g.confirmed_seats} pers. confirmées` : g.status === "decline" ? "Ne vient pas" : `${g.seats} pers. · sans réponse`}
                  {g.table_name ? ` · ${g.table_name}` : ""}
                </p>
              </div>
              {g.checked_in_at ? (
                <button onClick={() => checkIn(g, true)} className="btn bg-white/15 px-4 py-2 text-sm text-white">Arrivé ✓ (annuler)</button>
              ) : (
                <button onClick={() => { checkIn(g); setResult({ kind: "ok", guest: g }); }} className="btn bg-ok px-4 py-2 text-sm text-white">Marquer arrivé</button>
              )}
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
