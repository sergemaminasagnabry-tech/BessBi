# Guide de mise en place de la base de données BessBi (Supabase)

Ce dossier contient toute l'architecture backend **sans aucun secret** :
- `schema.sql` : toutes les tables, règles de sécurité (RLS), triggers automatiques et calculs de pourcentage d'étoiles.
- `notify-new-client.ts` : fonction serveur prête à t'envoyer le **nombre total d'inscrits** à chaque nouveau compte (par **SMS** via Twilio ou **gratuitement** via Telegram).

## Étape 1 : Créer le projet gratuit sur Supabase
1. Va sur `https://supabase.com` et connecte-toi avec ton compte GitHub.
2. Clique sur **New Project**.
3. Nomme le projet `bessbi-db`, choisis une région proche (ex. *West EU / Paris*) et enregistre bien ton mot de passe base de données.

## Étape 2 : Installer les tables et la sécurité
1. Dans Supabase, ouvre **SQL Editor** → **New Query**.
2. Copie **tout le contenu** de `database/schema.sql`.
3. Colle-le dans l'éditeur puis clique sur **Run**.

Tu obtiens immédiatement :
- `profiles` (comptes clients + rôle `client` / `admin`)
- `products` (catalogue public sans `costPrice`)
- `orders` (commandes avec référence automatique `BB-1001`, `BB-1002`…)
- `order_items` (articles de chaque commande)
- `order_status_history` (historique pour la timeline de suivi de colis)
- `product_reviews` (avis vérifiés — impossible de noter un produit non commandé)
- `product_rating_stats` (vue qui calcule automatiquement la moyenne et les % de **5★ à 1★**)
- `notifications_log` (journal des nouveaux clients avec le **total exact d'inscrits**)
- `get_dashboard_kpis()` (fonction admin : total clients, commandes, chiffre d'affaires, avis)

## Étape 3 : Te définir comme administrateur
1. Inscris-toi une première fois sur ton site / dans **Authentication → Users**.
2. Dans **SQL Editor**, exécute (en remplaçant par ton email) :
```sql
update public.profiles set role = 'admin' where email = 'TON_EMAIL_ICI';
```

## Étape 4 : Activer l'alerte automatique (SMS au 765831606 ou Telegram gratuit)
1. Dans Supabase, déploie la fonction `notify-new-client.ts` (**Edge Functions**).
2. Ajoute tes clés **uniquement dans Supabase Secrets** (jamais dans `script.js` ni GitHub) :
   - **Option gratuite (Telegram)** : `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.
   - **Option SMS (Twilio)** : `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`, `ADMIN_PHONE=+221765831606`.
3. Dans **Database → Webhooks**, crée un webhook `INSERT` sur la table `public.notifications_log` qui appelle `notify-new-client`.

## Étape 5 : Connecter le site BessBi
Quand ton projet Supabase est créé, récupère dans **Project Settings → API** :
- ton **Project URL**
- ta clé publique **anon public key** (celle-ci peut être côté client car les règles RLS protègent toutes les données).
Tu pourras alors brancher `bessbi-client.js` sur Supabase pour remplacer `localStorage` par cette vraie base de données multi-appareils.
