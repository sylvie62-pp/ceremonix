// Réglages de ton entreprise : modifie-les ici, ils s'appliquent partout dans l'application.
export const CONFIG = {
  appName: "Ceremonix",
  city: "Libreville, Gabon",
  // Numéro WhatsApp affiché aux clients (format local) et son équivalent international, sans le +
  whatsappDisplay: "074 11 46 22",
  whatsappIntl: "24174114622",
  // Numéros qui reçoivent les paiements Mobile Money
  airtelMoney: "074 11 46 22",
  moovMoney: "", // laisse vide si tu n'as pas de compte Moov Money
  prices: {
    event: 15000, // un événement, jusqu'à 200 invités
    eventLarge: 25000, // un événement, au-delà de 200 invités
    proMonthly: 35000, // offre Pro, par mois
  },
  freeGuestLimit: 30, // doit correspondre à la valeur dans supabase/schema.sql
};

export function fcfa(n: number) {
  return n.toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ") + " FCFA";
}

export const EVENT_KINDS: Record<string, string> = {
  mariage: "Mariage",
  dot: "Dot / mariage coutumier",
  bapteme: "Baptême",
  anniversaire: "Anniversaire",
  funerailles: "Funérailles / retrait de deuil",
  entreprise: "Événement d'entreprise",
  autre: "Autre",
};

// Transforme un numéro gabonais saisi librement en format international pour wa.me
export function toWhatsAppNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("241")) return d.length >= 11 ? d : null;
  if (d.startsWith("0") && d.length === 9) return "241" + d.slice(1);
  if (d.length === 8) return "241" + d;
  return d.length >= 8 ? d : null;
}

export function formatDate(d: string | null | undefined) {
  if (!d) return "";
  const [y, m, day] = d.split("-").map(Number);
  const months = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  return `${day} ${months[m - 1]} ${y}`;
}

export function errorMessage(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? String(e);
  if (msg.includes("LIMITE_EVENEMENTS"))
    return "L'essai gratuit permet 1 événement. Passe à une offre payante pour en créer d'autres.";
  if (msg.includes("LIMITE_INVITES"))
    return `L'essai gratuit est limité à ${CONFIG.freeGuestLimit} invités. Active ton événement pour en ajouter plus.`;
  if (msg.includes("Invalid login credentials")) return "Email ou mot de passe incorrect.";
  if (msg.includes("User already registered")) return "Un compte existe déjà avec cet email. Connecte-toi.";
  if (msg.includes("Password should be")) return "Le mot de passe doit contenir au moins 6 caractères.";
  return msg;
}
