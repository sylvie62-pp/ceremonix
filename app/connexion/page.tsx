"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";
import { errorMessage } from "@/lib/config";

function LoginForm() {
  const params = useSearchParams();
  const router = useRouter();
  const [mode, setMode] = useState<"connexion" | "inscription">(params.get("mode") === "inscription" ? "inscription" : "connexion");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const next = params.get("suite") || "/tableau-de-bord";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    const supabase = createClient();
    try {
      if (mode === "inscription") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback?suite=${encodeURIComponent(next)}` },
        });
        if (error) throw error;
        if (!data.session) {
          setInfo("Compte créé. Ouvre l'email de confirmation que tu viens de recevoir, puis reviens te connecter.");
          setBusy(false);
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-sm">
      <h1 className="mb-2 text-3xl font-bold">{mode === "inscription" ? "Créer ton compte" : "Connexion"}</h1>
      <p className="mb-6 text-muted">
        {mode === "inscription" ? "Essai gratuit : 1 événement, jusqu'à 30 invités." : "Accède à tes événements."}
      </p>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password" className="label">Mot de passe</label>
          <input id="password" type="password" required minLength={6} autoComplete={mode === "inscription" ? "new-password" : "current-password"} className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {info && <p role="status" className="rounded-xl bg-[#E6F4EC] p-3 text-sm text-ok">{info}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? "Un instant…" : mode === "inscription" ? "Créer mon compte" : "Se connecter"}
        </button>
      </form>
      <button
        type="button"
        onClick={() => { setMode(mode === "inscription" ? "connexion" : "inscription"); setError(""); setInfo(""); }}
        className="mt-5 w-full text-center text-sm font-semibold text-aub underline"
      >
        {mode === "inscription" ? "J'ai déjà un compte" : "Pas encore de compte ? Inscris-toi"}
      </button>
    </div>
  );
}

export default function ConnexionPage() {
  return (
    <div className="min-h-screen bg-lil">
      <div className="container-x py-5"><Logo /></div>
      <div className="flex justify-center px-5 py-10">
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
