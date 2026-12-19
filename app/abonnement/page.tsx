"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/lib/useProfile";
import { CONFIG, fcfa } from "@/lib/config";
import { isProActive } from "@/lib/types";

function Offers() {
  const params = useSearchParams();
  const eventId = params.get("evenement");
  const { profile } = useProfile();
  const [eventTitle, setEventTitle] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    createClient().from("events").select("title").eq("id", eventId).maybeSingle().then(({ data }) => setEventTitle(data?.title ?? null));
  }, [eventId]);

  function waLink(offer: string, amount: number) {
    const text = [
      `Bonjour, je viens de payer ${fcfa(amount)} pour l'offre ${offer} de Ceremonix.`,
      `Mon email de compte : ${profile?.email ?? ""}`,
      eventTitle ? `Événement : ${eventTitle}` : "",
      "Voici la capture du paiement :",
    ].filter(Boolean).join("\n");
    return `https://wa.me/${CONFIG.whatsappIntl}?text=${encodeURIComponent(text)}`;
  }

  const offers = [
    { name: "Événement", amount: CONFIG.prices.event, detail: "Un événement activé, jusqu'à 200 invités." },
    { name: "Événement 200+", amount: CONFIG.prices.eventLarge, detail: "Un événement activé, au-delà de 200 invités." },
    { name: "Pro (1 mois)", amount: CONFIG.prices.proMonthly, detail: "Événements et invités illimités pendant 1 mois." },
  ];

  return (
    <main className="container-x py-8">
      <h1 className="text-3xl font-bold">Abonnement</h1>
      <p className="mt-1 text-muted">
        Offre actuelle :{" "}
        <strong className="text-ink">
          {isProActive(profile)
            ? `Pro${profile?.pro_until ? ` jusqu'au ${new Date(profile.pro_until).toLocaleDateString("fr-FR")}` : ""}`
            : `Essai gratuit (1 événement, ${CONFIG.freeGuestLimit} invités)`}
        </strong>
      </p>
      {eventTitle && <p className="mt-2 rounded-xl bg-white p-3">Activation pour : <strong>{eventTitle}</strong></p>}

      <section className="card mt-6">
        <h2 className="mb-3 text-xl font-bold">Comment payer</h2>
        <ol className="list-decimal space-y-2 pl-5 text-[15px]">
          <li>Envoie le montant de l&apos;offre choisie par <strong>Airtel Money au {CONFIG.airtelMoney}</strong>{CONFIG.moovMoney && <> ou par <strong>Moov Money au {CONFIG.moovMoney}</strong></>}.</li>
          <li>Touche le bouton « J&apos;ai payé » de l&apos;offre : WhatsApp s&apos;ouvre avec un message déjà rempli.</li>
          <li>Joins la capture d&apos;écran du paiement et envoie le message.</li>
          <li>Ton offre est activée dès vérification du paiement, généralement dans l&apos;heure.</li>
        </ol>
      </section>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {offers.map((o) => (
          <div key={o.name} className="card flex flex-col gap-3">
            <h3 className="text-lg font-bold">{o.name}</h3>
            <p className="font-display text-3xl font-extrabold">{fcfa(o.amount)}</p>
            <p className="text-sm text-muted">{o.detail}</p>
            <a href={waLink(o.name, o.amount)} target="_blank" rel="noopener noreferrer" className="btn-wa mt-auto">J&apos;ai payé, envoyer la preuve</a>
          </div>
        ))}
      </div>
    </main>
  );
}

export default function AbonnementPage() {
  const { profile } = useProfile();
  return (
    <div className="min-h-screen bg-lil">
      <AppHeader isAdmin={profile?.is_admin} />
      <Suspense fallback={null}>
        <Offers />
      </Suspense>
    </div>
  );
}
