# Réno salle de bain — liste de souhaits et catalogue

Application web (Next.js, front et back) pour planifier une rénovation de salle de bain au Canada :

- **Liste de souhaits** éditable (ajout, modification, suppression), enregistrée dans Postgres.
- **Recherche** de chaque élément chez **Patrick Morin**. Les adaptateurs Home Depot Canada, Rona, Canac et BMR existent mais sont désactivés par défaut (voir [Magasins activés](#magasins-activés)).
- **Sélection** des produits voulus (« ♡ Choisir »).
- **Catalogue** des produits choisis : photo, prix, lien vers la fiche du magasin, note client (étoiles sur 5 et nombre d'avis, ou « Aucune note »), et estimation du total.

## Stack

| Couche | Choix |
| --- | --- |
| Front + API | Next.js 16 (App Router, React 19, TypeScript). Les routes `app/api/*` deviennent des fonctions serverless sur Vercel |
| Base de données | Postgres via `DATABASE_URL` / `POSTGRES_URL` (Neon ou Vercel Postgres). En local sans variable : **PGlite** (Postgres embarqué, fichiers dans `.data/`) |
| Recherche magasins | `fetch` côté serveur, extraction JSON (Bloomreach, SAP OCC) ou JSON-LD (`cheerio`) |

## État des magasins

Les tests ont été faits depuis une IP de centre de données (AWS), comparable à Vercel.

| Magasin | Statut | Source | Notes clients |
| --- | --- | --- | --- |
| **Patrick Morin** | ✅ Fonctionne (seul magasin activé par défaut) | API publique Bloomreach (`core.dxpapi.com`), avec les clés publiques intégrées au site | ❌ Le site n'en publie pas |
| Canac | ⛔ Bloqué (Cloudflare) | API SAP Commerce OCC (`apisapcc.canac.ca`), adaptateur prêt | ✅ `averageRating` / `numberOfReviews` si l'accès passe |
| Rona | ⛔ Bloqué (Cloudflare, même avec un vrai Chrome) | Page de recherche + JSON-LD | ✅ via `aggregateRating` si l'accès passe |
| BMR | ⛔ Bloqué (Cloudflare, même avec un vrai Chrome) | Page de recherche + JSON-LD | ✅ via `aggregateRating` si l'accès passe |
| Home Depot Canada | ⛔ Bloqué (Akamai : connexion sans réponse, « Access Denied » dans Chrome) | Page de recherche + JSON-LD | ✅ via `aggregateRating` si l'accès passe |

### Magasins activés

Par défaut, seul **Patrick Morin** est activé : les quatre autres magasins n'apparaissent pas dans l'interface. Leur code reste dans `lib/adapters/`. Pour les réactiver, définissez la variable d'environnement `ENABLED_STORES` (identifiants séparés par des virgules, ou `all`) :

```bash
ENABLED_STORES=patrick-morin,canac,rona,bmr,home-depot   # ou ENABLED_STORES=all
```

Identifiants : `patrick-morin`, `canac`, `rona`, `bmr`, `home-depot`. Un magasin activé mais bloqué s'affiche avec un badge « Bloqué » et un bouton **« Rechercher … sur <magasin> ↗ »**. Chaque magasin est interrogé dans sa propre requête, avec un délai maximal de 7 s, pour respecter la limite de 10 s du plan Vercel Hobby.

Pour vérifier l'état de **tous** les magasins, y compris les désactivés, depuis n'importe quelle machine :

```bash
npm run probe -- "toilette"
```

## Lancer en local

Prérequis : Node.js 20 ou plus récent.

```bash
cd reno-app
npm install
npm run dev          # http://localhost:3000, avec la base PGlite locale (.data/)
```

Mode production local :

```bash
npm run build && npm start
```

Pour utiliser un vrai Postgres en local, créez `.env.local` avec `DATABASE_URL=postgres://…`.

## Déployer sur Vercel (import GitHub)

L'application se trouve dans le sous-dossier **`reno-app/`** du dépôt. Le réglage *Root Directory* est donc indispensable.

1. **Importer le dépôt** : sur [vercel.com/new](https://vercel.com/new), choisissez *Import Git Repository*, puis `loghmanishadi-a11y/extension-project`.
2. **Root Directory** : dans l'écran de configuration, cliquez sur *Edit* à côté de *Root Directory* et choisissez **`reno-app`**. Le *Framework Preset* devient automatiquement **Next.js** ; laissez les commandes de build par défaut.
3. **Déployer** une première fois (*Deploy*). Le site s'affiche, mais l'API renvoie une erreur tant qu'aucune base n'est connectée.
4. **Ajouter la base** : dans le projet, ouvrez l'onglet **Storage**, cliquez sur **Create Database** et choisissez **Neon** (Serverless Postgres), l'intégration Postgres de Vercel. Choisissez une région proche (par ex. `us-east-1`), puis **Connect** la base au projet pour les environnements *Production*, *Preview* et *Development*.
5. **Variables d'environnement** : l'intégration crée automatiquement `DATABASE_URL` (et `POSTGRES_URL`). Vérifiez-les dans *Settings → Environment Variables*. L'application lit `DATABASE_URL`, puis `POSTGRES_URL` à défaut. Avec une base Neon externe, ajoutez vous-même `DATABASE_URL` (chaîne de connexion avec `sslmode=require`).
6. **Redéployer** : dans *Deployments*, ouvrez le menu **⋯** du dernier déploiement et choisissez **Redeploy**, pour que les nouvelles variables soient prises en compte.
7. **Migration de la base** : rien à faire, les tables sont créées automatiquement (`CREATE TABLE IF NOT EXISTS`) à la première requête. Pour lancer la migration manuellement, par exemple avant d'ouvrir le site :

   ```bash
   cd reno-app
   DATABASE_URL="postgres://…" npm run db:migrate
   ```

### Variables d'environnement

| Variable | Obligatoire | Rôle |
| --- | --- | --- |
| `DATABASE_URL` | Oui sur Vercel (ou `POSTGRES_URL`) | Chaîne de connexion Postgres (Neon / Vercel Postgres) |
| `POSTGRES_URL` | Non | Utilisée si `DATABASE_URL` est absente |
| `<PRÉFIXE>_DATABASE_URL` | Non | Détectée automatiquement si l'intégration Neon a été créée avec un préfixe personnalisé (ex. `STORAGE_DATABASE_URL`) |
| `ENABLED_STORES` | Non (`patrick-morin` par défaut) | Magasins actifs, séparés par des virgules, ou `all` |
| `STORE_TIMEOUT_MS` | Non (7000 par défaut) | Délai maximal par magasin |
| `PGLITE_DIR` | Non | Dossier de la base locale PGlite (dev uniquement) |

`vercel.json` fixe la région des fonctions à `yul1` (Montréal), proche des magasins et des utilisateurs québécois.

### Dépannage : « Ajouter » ne fonctionne pas

Ouvrez **`https://<votre-site>/api/health`**. La réponse indique l'état de la base :

| `db.code` | Cause | Correctif |
| --- | --- | --- |
| *(absent)*, `"ok": true` | Base fonctionnelle | — |
| `DB_NOT_CONFIGURED` | Aucune variable `DATABASE_URL` / `POSTGRES_URL` dans le déploiement | Étapes 4 à 6 ci-dessus : créer et **connecter** une base Neon dans l'onglet *Storage* (cocher *Production*), puis **Redeploy** |
| `DB_CONNECTION_FAILED` | Variable présente, mais connexion impossible | Vérifier la valeur de la chaîne de connexion (*Settings → Environment Variables*) et que la base Neon n'est ni supprimée ni suspendue, puis **Redeploy** |

Points fréquents : la variable n'est définie que pour *Preview* (et pas pour *Production*), ou le projet n'a pas été redéployé après la connexion de la base. Une variable ajoutée ne s'applique qu'aux **nouveaux** déploiements.

## Structure

```
reno-app/
  app/                 pages (liste, catalogue) et routes API serverless
  components/          cartes produit, étoiles, utilitaires client
  lib/adapters/        un adaptateur par magasin (patrickMorin, canac, htmlSearch → HD/Rona/BMR)
  lib/db.ts            connexion Postgres / PGlite et schéma
  lib/repo.ts          accès aux données (éléments, sélections)
  scripts/             migrate.ts, probe-stores.ts
```

### Ajouter ou modifier un magasin

Implémentez l'interface `StoreAdapter` (`lib/adapters/types.ts`) : `search(query, limit)` renvoie des `Product` (titre, prix, URL, image, `rating`, `reviewCount`). Levez une `BlockedError` pour un blocage anti-robot. Enregistrez ensuite l'adaptateur dans `lib/adapters/index.ts`.

### API

| Méthode | Route | Rôle |
| --- | --- | --- |
| GET / POST | `/api/items` | Lister / créer un élément |
| GET / PUT / DELETE | `/api/items/:id` | Lire / modifier / supprimer un élément |
| GET / POST | `/api/items/:id/selections` | Produits choisis pour un élément / en choisir un |
| DELETE | `/api/selections/:id` | Retirer un produit choisi |
| GET | `/api/search?q=…&stores=rona,canac` | Rechercher dans les magasins |
| GET | `/api/stores` | Liste des magasins |
| GET | `/api/catalogue` | Éléments et produits choisis |
