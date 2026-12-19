import { EVENT_KINDS, formatDate, toWhatsAppNumber } from "./config";
import type { EventRow, Guest } from "./types";

export function inviteLink(token: string) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/i/${token}`;
}

export function inviteMessage(ev: EventRow, g: Guest, reminder = false) {
  const when = [formatDate(ev.event_date), ev.event_time ? `à ${ev.event_time}` : ""].filter(Boolean).join(" ");
  const kind = (EVENT_KINDS[ev.kind] ?? "événement").toLowerCase();
  const lines = reminder
    ? [
        `Bonjour ${g.name}, petit rappel pour ${ev.title}${when ? ` le ${when}` : ""}.`,
        `Merci de confirmer votre présence ici : ${inviteLink(g.token)}`,
      ]
    : [
        `Bonjour ${g.name},`,
        `Vous êtes invité(e) au ${kind} « ${ev.title} »${when ? ` le ${when}` : ""}${ev.venue ? `, ${ev.venue}` : ""}.`,
        `Merci de confirmer votre présence en un clic : ${inviteLink(g.token)}`,
      ];
  return lines.join("\n");
}

export function whatsappUrl(phone: string | null, text: string) {
  const n = toWhatsAppNumber(phone);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
}
