# Dashboard GitHub (local)

Tableau de bord **local et en lecture seule** de tous tes dépôts GitHub : publics et privés, personnels et ceux des organisations dont tu es membre.

- **Vue d'ensemble** : nombre de dépôts (publics/privés), étoiles cumulées, issues et PR ouvertes, dépôts actifs (push < 30 jours) et dormants (aucun push depuis plus de 6 mois, ou dépôt vide), répartition des langages (pondérée par octets), heatmap des contributions sur 12 mois.
- **Liste** en tableau ou en cartes : recherche, filtres (visibilité, langage, propriétaire, forks, archivés), tri (dernier push, étoiles, nom, issues). Les filtres sont conservés dans l'URL.
- **Statut CI** de la branche par défaut (succès, échec, en cours, aucun) et badge « dormant ».
- **Fiche détail** : README rendu, 10 derniers commits, langages, issues et PR ouvertes, dernières releases.
- Cache mémoire de 5 minutes + bouton **Rafraîchir**, quota d'API restant dans le pied de page, mode clair/sombre.

Stack : Next.js 16 (App Router), TypeScript strict, Tailwind CSS 4, `@octokit/graphql` (API GraphQL v4), Recharts.

---

## Prérequis

- **Node.js ≥ 20** (`node --version`)
- Un **token GitHub** (voir ci-dessous), ou à défaut la **CLI `gh`** connectée (`gh auth login`)

## Installation et lancement

```bash
npm install
cp .env.example .env.local   # puis colle ton token dans GITHUB_TOKEN
npm run dev
```

Ouvre ensuite <http://127.0.0.1:3000>.

Le serveur écoute **uniquement sur 127.0.0.1** (jamais sur le réseau local).

> Si `GITHUB_TOKEN` est absent ou vide, l'application utilise automatiquement `gh auth token`. Avec la CLI `gh` déjà connectée, `npm install` puis `npm run dev` suffisent.

## Créer le token (fine-grained PAT, lecture seule)

1. Sur GitHub : **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token** (ou directement <https://github.com/settings/personal-access-tokens/new>).
2. **Token name** : par exemple `dashboard-local`. **Expiration** : choisis une durée courte (30 ou 90 jours).
3. **Resource owner** : ton compte.
4. **Repository access** : **All repositories**.
5. **Permissions → Repository permissions**, toutes en **Read-only** :

   | Permission | Accès | Pourquoi |
   |---|---|---|
   | Metadata | Read-only (obligatoire, coché d'office) | liste des dépôts, étoiles, topics, langages |
   | Contents | Read-only | README, commits, releases |
   | Issues | Read-only | issues ouvertes |
   | Pull requests | Read-only | PR ouvertes |
   | Actions | Read-only | statut des workflows (CI) |
   | *Commit statuses* | *Read-only — optionnel* | *statuts CI « classiques » envoyés par des services externes (hors GitHub Actions)* |

   Ne donne **aucune** permission en écriture et aucune permission de compte ou d'organisation : l'application ne fait que lire.
6. **Generate token**, copie-le, puis colle-le dans `.env.local` :

   ```bash
   GITHUB_TOKEN=github_pat_xxxxxxxx
   ```

7. Redémarre `npm run dev` pour qu'il soit pris en compte.

### Bon à savoir sur les fine-grained PAT

- Un fine-grained PAT ne cible **qu'un seul propriétaire** (ton compte *ou* une organisation). Pour voir aussi les dépôts d'une organisation avec ce type de token, l'organisation doit autoriser les fine-grained PAT et il faut un token créé pour elle. Le plus simple pour tout voir d'un coup : **laisser `GITHUB_TOKEN` vide** et utiliser le repli `gh auth token`.
- Sans la permission *Commit statuses*, les statuts CI venant de services externes peuvent manquer. Les champs refusés par le token sont ignorés (un avertissement s'affiche dans le terminal) : le reste du tableau de bord fonctionne.
- Les images d'un README de **dépôt privé** sont servies par `raw.githubusercontent.com`, qui exige une authentification : elles ne s'affichent pas dans le tableau de bord (le texte, lui, s'affiche).

## Site public sur GitHub Pages

Le dépôt publie automatiquement une version **publique** du tableau de bord sur GitHub Pages :
`https://<ton-identifiant>.github.io/Dashboard_Git/`

- **Dépôts publics uniquement** : un site GitHub Pages est public et sans serveur, donc sans vrai mot de passe. Les dépôts privés n'y apparaissent jamais (filtrés dans la requête GraphQL, puis une seconde fois au build).
- **Données figées** au moment de la génération : le workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) régénère le site **à chaque push sur `main` et toutes les heures**. Pour forcer une mise à jour : onglet **Actions → Site GitHub Pages → Run workflow**.
- **Aucun secret à créer** : le workflow utilise le token intégré de GitHub Actions, qui suffit pour lire des données publiques.
- Pas de bouton Rafraîchir ni de quota dans ce mode ; la date des données est affichée en haut de page.
- GitHub suspend les workflows planifiés d'un dépôt public après 60 jours sans activité : un simple push (ou « Run workflow ») les relance.

Techniquement, c'est la même application construite avec `STATIC_SITE=1` (`output: "export"` de Next.js). Pour tester l'export en local :

```bash
STATIC_SITE=1 DASHBOARD_LOGIN=ton-identifiant npm run build   # génère le dossier out/
```

## Mettre le site en ligne avec mot de passe (Vercel)

Alternative à GitHub Pages si tu veux **aussi voir tes dépôts privés** en ligne, avec des données en direct.

Pour consulter le tableau de bord sans le lancer sur ton Mac, tu peux l'héberger gratuitement sur [Vercel](https://vercel.com). Le site est alors **protégé par un identifiant et un mot de passe**.

1. Crée un compte sur <https://vercel.com/signup> avec **Continue with GitHub**.
2. **Add New… → Project**, puis **Import** le dépôt `Dashboard_Git` (autorise l'accès de Vercel à ce dépôt si on te le demande).
3. Avant de cliquer sur **Deploy**, ouvre **Environment Variables** et ajoute :

   | Nom | Valeur |
   |---|---|
   | `GITHUB_TOKEN` | ton fine-grained PAT en lecture seule (voir plus haut) |
   | `DASHBOARD_USER` | l'identifiant de ton choix (facultatif, `admin` par défaut) |
   | `DASHBOARD_PASSWORD` | un mot de passe long et unique (20 caractères ou plus) |

4. **Deploy**. Une fois terminé, Vercel affiche l'adresse du site (du type `https://dashboard-git-xxxx.vercel.app`). Le navigateur demande l'identifiant et le mot de passe à la première visite.

Ensuite, chaque `git push` sur `main` redéploie le site automatiquement.

**Points importants**
- Sur Vercel, `gh auth token` n'existe pas : `GITHUB_TOKEN` est **obligatoire**.
- Si `DASHBOARD_PASSWORD` n'est pas défini, le site en ligne **refuse de s'ouvrir** (erreur 503) : il n'est jamais exposé sans protection. En local, sans mot de passe, rien ne change.
- Pour changer le mot de passe ou le token : **Settings → Environment Variables** sur Vercel, puis **Deployments → Redeploy**.
- Le site n'est pas indexé par les moteurs de recherche (`X-Robots-Tag: noindex`).

## Sécurité

- Le token est lu **côté serveur uniquement** (modules `server-only`). Il n'est jamais envoyé au navigateur ni écrit dans les logs ; les erreurs sont nettoyées avant affichage.
- `.env.local` est ignoré par git depuis le premier commit. Seul `.env.example` (sans valeur) est versionné.
- Aucune écriture sur GitHub : uniquement des requêtes GraphQL de lecture et un `GET` REST pour le README (GraphQL ne sait pas trouver un README quel que soit son nom ou son dossier).

## Fonctionnement

- **Pagination complète** des dépôts (par pages de 50) : aucune limite à 100 dépôts.
- **Cache** mémoire de 5 minutes, partagé par toutes les pages. Le bouton **Rafraîchir** le vide et recharge la page.
- **Rate limit** : le quota GraphQL restant et l'heure de réinitialisation s'affichent dans le pied de page. En cas de 403/429, l'application réessaie avec un délai (en-têtes `retry-after` / `x-ratelimit-reset`, sinon 1 s, 2 s, 4 s).
- La répartition des langages exclut les forks (ce n'est pas ton code).
- **Dépôts masqués** : les dépôts listés dans [`src/lib/hidden-repos.ts`](src/lib/hidden-repos.ts) n'apparaissent nulle part (liste, KPIs, graphes, sites, fiches). Ajoute ou retire un nom puis pousse sur `main` pour mettre le site à jour.

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | serveur de développement sur 127.0.0.1:3000 |
| `npm run build` puis `npm start` | build de production, servi sur 127.0.0.1:3000 |
| `npm run typecheck` | vérification TypeScript |
| `npm run lint` | ESLint (interdit `any`) |
| `npm test` | tests unitaires (Vitest) |

## Dépannage

| Message | Solution |
|---|---|
| « Aucun token GitHub » | renseigne `GITHUB_TOKEN` dans `.env.local` ou lance `gh auth login` |
| « Token GitHub invalide ou expiré (401) » | régénère le token, mets à jour `.env.local`, redémarre le serveur |
| « Accès refusé (403) » | vérifie les permissions listées plus haut |
| « Limite de requêtes atteinte » | attends l'heure affichée puis clique sur Rafraîchir |
| Le port 3000 est occupé | `npx next dev -H 127.0.0.1 -p 3001` |

## Structure

```
src/
  app/                      pages (vue d'ensemble, fiche /repo/[owner]/[name]), états, Server Action
  components/               KPIs, graphiques, liste, badges, footer…
  lib/github/               token, client GraphQL (backoff, quota), requêtes, types, normalisation
  lib/                      cache, statistiques, filtres, formatage, réécriture d'URL du README
tests/                      tests unitaires
```
