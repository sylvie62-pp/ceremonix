import Link from "next/link";
import { Logo } from "@/components/Logo";
import { CONFIG, fcfa } from "@/lib/config";

const WA = `https://wa.me/${CONFIG.whatsappIntl}`;

function Icon({ d }: { d: string }) {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#4B2A7B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function Home() {
  return (
    <div>
      <header className="container-x flex flex-wrap items-center justify-between gap-4 py-5">
        <Logo />
        <nav className="flex flex-wrap items-center gap-5 text-[15px] font-medium">
          <a href="#fonctions" className="hidden sm:inline">Fonctionnalités</a>
          <a href="#tarifs" className="hidden sm:inline">Tarifs</a>
          <Link href="/connexion">Connexion</Link>
          <Link href="/connexion?mode=inscription" className="btn-primary">Créer mon événement</Link>
        </nav>
      </header>

      <section className="bg-lil">
        <div className="container-x flex flex-wrap items-center gap-14 py-16">
          <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-6">
            <p className="self-start rounded-full bg-white px-4 py-2 text-sm font-semibold text-aub">
              Mariages · Baptêmes · Anniversaires · Funérailles
            </p>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-[56px]">
              Vos invités, leurs confirmations et l&apos;accueil du jour J, gérés depuis votre téléphone.
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted">
              Fini les listes sur papier, les relances interminables et les invités imprévus à l&apos;entrée. Avec Ceremonix,
              vous savez à tout moment qui vient, combien vous serez, et qui est déjà arrivé.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/connexion?mode=inscription" className="btn-primary px-7 py-4 text-[17px]">Essayer gratuitement</Link>
              <a href={WA} className="btn border-2 border-ok bg-white px-7 py-4 text-[17px] text-ok">Nous écrire sur WhatsApp</a>
            </div>
            <p className="text-[15px] text-muted">
              <strong className="text-ink">Essai gratuit :</strong> 1 événement, jusqu&apos;à {CONFIG.freeGuestLimit} invités, sans carte bancaire.
            </p>
          </div>
          <div className="flex min-w-0 flex-[1_1_320px] justify-center">
            <div className="w-[320px] rounded-[40px] bg-ink p-3.5">
              <div className="flex flex-col gap-4 rounded-[28px] bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B6480]">Exemple d&apos;événement</p>
                <p className="font-display text-[22px] font-bold">Mariage de Paul et Grâce</p>
                <div className="flex gap-2">
                  <div className="flex-1 rounded-2xl bg-lil p-3"><p className="text-2xl font-bold">150</p><p className="text-xs text-muted">invités</p></div>
                  <div className="flex-1 rounded-2xl bg-[#E6F4EC] p-3"><p className="text-2xl font-bold text-ok">92</p><p className="text-xs text-muted">confirmés</p></div>
                  <div className="flex-1 rounded-2xl bg-[#FDF1DE] p-3"><p className="text-2xl font-bold text-wait">41</p><p className="text-xs text-muted">en attente</p></div>
                </div>
                <ul className="flex flex-col gap-2.5 text-sm">
                  <li className="flex justify-between border-b border-[#EEEAF4] pb-2.5"><span>Famille Nzé · 4</span><span className="font-semibold text-ok">Confirmé</span></li>
                  <li className="flex justify-between border-b border-[#EEEAF4] pb-2.5"><span>Mme Moussavou · 2</span><span className="font-semibold text-ok">Confirmé</span></li>
                  <li className="flex justify-between border-b border-[#EEEAF4] pb-2.5"><span>M. Obame · 1</span><span className="font-semibold text-wait">En attente</span></li>
                  <li className="flex justify-between"><span>Famille Mba · 6</span><span className="font-semibold text-aub">Table 3</span></li>
                </ul>
                <div className="rounded-2xl bg-aub p-3 text-center text-sm font-semibold text-white">Relancer les 41 invités sur WhatsApp</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="fonctions" className="container-x py-20">
        <p className="mb-2 font-semibold text-wait">Ce que fait Ceremonix</p>
        <h2 className="mb-8 text-3xl font-bold sm:text-[38px]">Tout votre événement dans une seule application.</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { t: "Liste par famille et par table", d: "Ajoutez vos invités en quelques secondes, regroupés par famille, et placez-les à table.", i: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" },
            { t: "Invitations par WhatsApp", d: "Chaque invité reçoit son lien et confirme sa présence en un clic, sans rien installer.", i: "M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12zM8.5 12.5l2.5 2.5 4.5-5" },
            { t: "Confirmés en temps réel", d: "Le bon chiffre pour le traiteur et la salle, à jour à chaque réponse.", i: "M3 3v18h18M7 15l4-4 3 3 5-6" },
            { t: "Contrôle à l'entrée", d: "Le jour J, l'accueil scanne le QR code de chaque invité et voit qui est déjà arrivé.", i: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3z" },
          ].map((f) => (
            <div key={f.t} className="flex flex-col gap-3 rounded-[20px] bg-lil p-7">
              <Icon d={f.i} />
              <h3 className="text-xl font-bold">{f.t}</h3>
              <p className="leading-relaxed text-muted">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-ink text-white">
        <div className="container-x py-20">
          <h2 className="mb-10 text-3xl font-bold sm:text-[38px]">Prêt en 3 étapes</h2>
          <div className="grid gap-8 sm:grid-cols-3">
            {[
              ["Créez votre événement", "Date, lieu, type de cérémonie : 2 minutes suffisent."],
              ["Envoyez les invitations", "Chaque invité reçoit son lien sur WhatsApp. Suivez les réponses en direct."],
              ["Accueillez sereinement", "Le jour J, scannez les QR codes à l'entrée avec un simple téléphone."],
            ].map(([t, d], i) => (
              <div key={t} className="flex flex-col gap-2.5">
                <p className="font-display text-5xl font-extrabold text-gold">{i + 1}</p>
                <p className="text-xl font-bold">{t}</p>
                <p className="leading-relaxed text-[#D9D3E8]">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="tarifs" className="container-x py-20">
        <p className="mb-2 font-semibold text-wait">Tarifs</p>
        <h2 className="mb-3 text-3xl font-bold sm:text-[38px]">Un prix clair, payable par Mobile Money.</h2>
        <p className="mb-8 text-lg text-muted">Paiement par Airtel Money{CONFIG.moovMoney ? " ou Moov Money" : ""}.</p>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="card flex flex-col gap-4 p-8">
            <h3 className="text-xl font-bold">Essai gratuit</h3>
            <p className="text-muted">Pour découvrir Ceremonix.</p>
            <p className="font-display text-4xl font-extrabold">0 FCFA</p>
            <p className="text-[15px] text-muted">1 événement, jusqu&apos;à {CONFIG.freeGuestLimit} invités.</p>
            <Link href="/connexion?mode=inscription" className="btn-outline mt-auto">Commencer</Link>
          </div>
          <div className="card flex flex-col gap-4 p-8">
            <h3 className="text-xl font-bold">Événement</h3>
            <p className="text-muted">Pour un particulier qui organise lui-même.</p>
            <p className="font-display text-4xl font-extrabold">{fcfa(CONFIG.prices.event)}</p>
            <p className="text-[15px] text-muted">par événement, jusqu&apos;à 200 invités. {fcfa(CONFIG.prices.eventLarge)} au-delà.</p>
            <Link href="/connexion?mode=inscription" className="btn-outline mt-auto">Créer mon événement</Link>
          </div>
          <div className="flex flex-col gap-4 rounded-2xl border-2 border-aub bg-lil p-8">
            <p className="self-start rounded-full bg-aub px-3 py-1 text-[13px] font-semibold text-white">Pour les professionnels</p>
            <h3 className="text-xl font-bold">Pro</h3>
            <p className="text-muted">Wedding planners, salles de fête, traiteurs.</p>
            <p className="font-display text-4xl font-extrabold">{fcfa(CONFIG.prices.proMonthly)} <span className="text-base font-semibold">/ mois</span></p>
            <p className="text-[15px] text-muted">Événements et invités illimités.</p>
            <a href={WA} className="btn-primary mt-auto">Demander une démo</a>
          </div>
        </div>
      </section>

      <section className="bg-lil">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 px-5 py-20">
          <h2 className="mb-4 text-3xl font-bold sm:text-[38px]">Questions fréquentes</h2>
          {[
            ["Mes invités doivent-ils installer une application ?", "Non. Ils reçoivent un lien sur WhatsApp et répondent depuis leur téléphone."],
            ["Pour quels événements ?", "Mariages coutumiers, civils et religieux, baptêmes, anniversaires, funérailles, retraits de deuil, fêtes d'entreprise."],
            ["Comment je paie ?", `Par Airtel Money${CONFIG.moovMoney ? " ou Moov Money" : ""}. Votre offre est activée dès réception du paiement.`],
            ["Et si je ne suis pas à l'aise avec la technologie ?", "Nous vous accompagnons pour votre premier événement, de la liste des invités jusqu'au jour J."],
          ].map(([q, a]) => (
            <div key={q} className="rounded-2xl bg-white p-6">
              <h3 className="text-lg font-bold">{q}</h3>
              <p className="mt-2 leading-relaxed text-muted">{a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x py-20">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[28px] bg-aub px-10 py-14">
          <div className="min-w-0 flex-[1_1_420px]">
            <h2 className="text-3xl font-bold text-white sm:text-4xl">Votre prochaine cérémonie, sans stress.</h2>
            <p className="mt-3 text-lg text-[#E9E2F5]">Essai gratuit, sans engagement.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/connexion?mode=inscription" className="btn bg-gold px-7 py-4 text-[17px] font-bold text-ink">Créer mon événement</Link>
            <a href={WA} className="btn bg-white px-7 py-4 text-[17px] font-bold text-ok">WhatsApp</a>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E4DFEE]">
        <div className="container-x flex flex-wrap justify-between gap-4 py-8 text-sm text-muted">
          <p><strong className="text-ink">Ceremonix</strong> · {CONFIG.city}</p>
          <p>WhatsApp : {CONFIG.whatsappDisplay}</p>
        </div>
      </footer>
    </div>
  );
}
