# SeaTemp

[![On GitHub's Eye View](https://img.shields.io/badge/on-GitHub's_Eye_View-39d0ff)](https://johnnythetank.github.io/githubs-eye-view/#layers=europe-sea-temperature)

Site statique (Astro) de température de l'eau de mer en Europe : ~3 500 villes et plages côtières.

## Données
- **Lieux** : `scripts/build-spots.ts` → `data/spots.json`. Localités GeoNames proches de la côte (2 km, jusqu'à 10 km pour les grandes villes),
  noms et régions en français, cellule océanique NOAA la plus proche, mer d'après les polygones Natural Earth.
  Sources téléchargées dans `data/raw/` (non versionné).
- **Température de l'eau heure par heure, prévisions 7 jours, vagues** : modèle Copernicus Marine GLO12 (1/12°),
  `scripts/fetch-model.py` → `data/model.json` (non versionné, refait à chaque build). Compte Copernicus Marine gratuit :
  secrets `COPERNICUSMARINE_SERVICE_USERNAME` / `COPERNICUSMARINE_SERVICE_PASSWORD`.
- **Mesure satellite + historique** : NOAA Coral Reef Watch CoralTemp (0,05°), `scripts/fetch-sst.ts` → `data/sst.json`.
  Nouvelle donnée NOAA 1 fois par jour.
- **Normales mensuelles (10 ans)** : `scripts/aggregate-climate.ts` → `data/climate.json`. À relancer une fois par an.

- **Noms en anglais, allemand, italien** : `scripts/build-names.ts` → `data/names.json` (noms alternatifs GeoNames ; Neapel, Napoli…).

Après modification des spots : `build-spots` → `build-names` → `aggregate-climate` → `fetch-sst`.

## Langues
Français, anglais, allemand, italien, chacun sous `/fr/`, `/en/`, `/de/`, `/it/` avec des URL traduites
(`/de/italien/kampanien/neapel/`). `/` renvoie vers la langue du navigateur (`functions/index.ts`, Cloudflare Pages Function),
ou vers celle choisie dans le sélecteur (cookie `lang`). Les anciennes URL sans langue redirigent vers `/fr/` (`public/_redirects`).
- Textes : `src/i18n/<langue>.ts` (interface), `src/i18n/prose/<langue>.ts` (phrases générées), `src/content/guides/<langue>/`.
- Pages : une seule route `src/pages/[lang]/[...path].astro`, liste dans `src/lib/routes.ts`, vues dans `src/views/`.
- 4 langues ≈ 17 200 fichiers : on reste sous la limite gratuite de Cloudflare Pages (20 000). Une 5e langue ne passerait pas.

## Commandes
```sh
nvm use 24
npm install
npx tsx scripts/fetch-sst.ts   # met à jour les températures
npm run dev                    # http://localhost:4321
npm run build && npm run preview
```

## Déploiement (GitHub Actions → Cloudflare Pages)
`.github/workflows/build.yml`, lancé toutes les heures par le Worker Cloudflare de `cron/` :
fetch-model → fetch-sst → commit de `data/sst.json` → build → `wrangler pages deploy`.

À configurer une fois :
1. Cloudflare : projet Pages `tempeau` (Direct Upload) + API token « Cloudflare Pages: Edit ».
2. Secrets GitHub : `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, identifiants Copernicus Marine. Variable : `SITE_URL`.
3. Worker : `npx wrangler@4 deploy --config cron/wrangler.toml`, puis son secret `GITHUB_TOKEN`
   (token fine-grained limité au dépôt, « Actions: Read and write »).

Limite Cloudflare Pages gratuit : 20 000 fichiers (aujourd'hui ~17 200 avec les 4 langues).
