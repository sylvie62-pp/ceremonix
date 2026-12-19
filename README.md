# Ceremonix

Application de gestion des invités pour mariages, baptêmes, anniversaires et funérailles :
liste des invités et des tables, invitations par WhatsApp avec confirmation en un clic,
contrôle à l'entrée par QR code, comptes pros multi-événements et paiement Mobile Money.

Technologies : Next.js 14 (application), Supabase (base de données et comptes), Vercel (hébergement).
Les trois ont une offre gratuite suffisante pour démarrer.

---

## Mise en ligne en 5 étapes (environ 30 minutes)

### 1. Créer la base de données sur Supabase

1. Crée un compte sur https://supabase.com, puis **New project**. Région conseillée : la plus proche (Europe).
2. Une fois le projet prêt, ouvre **SQL Editor** > **New query**.
3. Colle tout le contenu du fichier `supabase/schema.sql`, puis clique sur **Run**. Le message « Success » doit s'afficher.
4. Va dans **Project Settings** > **API** et note :
   - **Project URL**
   - **anon public key**

### 2. Régler les comptes (Supabase > Authentication)

- **URL Configuration** > **Site URL** : l'adresse de ton site (par exemple `https://ceremonix.vercel.app`, puis ton nom de domaine plus tard).
- **Redirect URLs** : ajoute `https://TON-SITE/auth/callback`.
- Pour aller plus vite au début, tu peux désactiver la confirmation par email dans
  **Sign In / Providers** > **Email** > **Confirm email**. Les clients pourront se connecter tout de suite.

### 3. Mettre le code sur GitHub

```bash
cd ceremonix
git init && git add . && git commit -m "Ceremonix v1"
git branch -M main
git remote add origin https://github.com/TON-COMPTE/ceremonix.git
git push -u origin main
```

### 4. Héberger sur Vercel

1. Sur https://vercel.com, **Add New** > **Project**, puis importe le dépôt `ceremonix`.
2. Dans **Environment Variables**, ajoute :
   - `NEXT_PUBLIC_SUPABASE_URL` = ta Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = ta anon public key
3. Clique sur **Deploy**. Ton site est en ligne en 2 minutes.
4. Nom de domaine : **Settings** > **Domains**, ajoute par exemple `ceremonix.com`. N'oublie pas de mettre aussi
   la nouvelle adresse dans Supabase (étape 2).

### 5. Devenir administrateur

1. Inscris-toi sur ton propre site avec ton email.
2. Dans Supabase > **SQL Editor**, lance :
   ```sql
   update public.profiles set is_admin = true where email = 'TON-EMAIL@exemple.com';
   ```
3. Reconnecte-toi : le menu **Admin** apparaît.

---

## Encaisser les paiements (Mobile Money manuel)

1. Le client choisit une offre dans **Abonnement**, paie par Airtel Money et touche « J'ai payé » :
   WhatsApp s'ouvre vers ton numéro avec son email et la capture du paiement.
2. Tu vérifies le paiement sur ton téléphone.
3. Dans **Admin** :
   - offre Événement : **Marquer payé** sur son événement (invités illimités pour cet événement) ;
   - offre Pro : **Pro +1 mois** sur son compte (événements et invités illimités).

Règles de l'essai gratuit (dans `supabase/schema.sql`) : 1 événement non payé, 30 invités maximum.

## Modifier les prix, numéros et textes

Tout est dans `lib/config.ts` : numéro WhatsApp, numéros Airtel/Moov Money, prix, limite d'essai.
Si tu changes la limite de 30 invités, change-la aussi dans `supabase/schema.sql` (fonction `enforce_guest_limit`)
et relance cette fonction dans le SQL Editor.

## Pages de l'application

| Adresse | Rôle |
| --- | --- |
| `/` | Page d'accueil publique (vitrine, tarifs, FAQ) |
| `/connexion` | Inscription et connexion |
| `/tableau-de-bord` | Liste des événements, création d'un événement |
| `/evenements/[id]` | Invités, envoi WhatsApp, relances, plan des tables |
| `/evenements/[id]/accueil` | Jour J : scan des QR codes et recherche par nom |
| `/i/[code]` | Page d'invitation que reçoit l'invité (sans compte) |
| `/abonnement` | Offres et instructions de paiement |
| `/admin` | Ton espace : activer les paiements et les comptes Pro |

## Bon à savoir

- **Scan des QR codes** : il utilise la caméra avec Chrome sur Android. Sur les autres téléphones, l'accueil
  utilise la recherche par nom, qui marche partout.
- **Envoi des invitations** : chaque bouton WhatsApp ouvre la conversation avec le message prêt, l'organisateur
  n'a plus qu'à appuyer sur Envoyer. Pas besoin d'API WhatsApp payante.
- **Sécurité** : chaque organisateur ne voit que ses événements (Row Level Security). Un invité ne peut voir et
  modifier que sa propre réponse, grâce à son code unique.

## Lancer en local (facultatif)

```bash
npm install
cp .env.example .env.local   # puis remplis les deux valeurs
npm run dev                  # http://localhost:3000
```
