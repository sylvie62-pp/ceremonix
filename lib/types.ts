export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  plan: "essai" | "pro";
  pro_until: string | null;
  is_admin: boolean;
};

export type EventRow = {
  id: string;
  owner_id: string;
  title: string;
  kind: string;
  event_date: string | null;
  event_time: string | null;
  venue: string | null;
  message: string | null;
  paid: boolean;
  created_at: string;
};

export type Guest = {
  id: string;
  event_id: string;
  name: string;
  phone: string | null;
  family: string | null;
  table_name: string | null;
  seats: number;
  status: "en_attente" | "confirme" | "decline";
  confirmed_seats: number;
  invited_at: string | null;
  checked_in_at: string | null;
  token: string;
  created_at: string;
};

export function isProActive(p: Profile | null) {
  if (!p) return false;
  return p.plan === "pro" && (!p.pro_until || new Date(p.pro_until) > new Date());
}
