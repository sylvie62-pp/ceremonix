"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "./Logo";
import { createClient } from "@/lib/supabase/client";

export function AppHeader({ isAdmin = false }: { isAdmin?: boolean }) {
  const router = useRouter();
  async function logout() {
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }
  return (
    <header className="border-b border-[#EEEAF4] bg-white">
      <div className="container-x flex flex-wrap items-center justify-between gap-3 py-3">
        <Logo href="/tableau-de-bord" />
        <nav className="flex flex-wrap items-center gap-1 text-sm font-medium">
          <Link href="/tableau-de-bord" className="btn-ghost px-3">Mes événements</Link>
          <Link href="/abonnement" className="btn-ghost px-3">Abonnement</Link>
          {isAdmin && <Link href="/admin" className="btn-ghost px-3">Admin</Link>}
          <button onClick={logout} className="btn-ghost px-3">Déconnexion</button>
        </nav>
      </div>
    </header>
  );
}
