# Architecture

## Phase actuelle : site statique (GitHub Pages)

Le cahier des charges (CLAUDE.md §9) vise à terme FastAPI + PostgreSQL + Next.js.
Le projet démarre volontairement par un site statique publié sur GitHub Pages :
il permet de valider la recherche documentaire, le modèle de provenance et le
moteur d'estimation sans infrastructure.

Pile : TypeScript strict, Vite (build), Vitest (tests). Aucune dépendance d'exécution.

```
src/
├── core/            provenance et registre des sources (sans dépendance UI)
├── connectors/      un dossier par source, interface commune DocumentaryConnector
├── services/
│   ├── search/      interroge les connecteurs en parallèle, isole les pannes
│   └── valuation/   moteur d'estimation pur (aucun appel réseau)
├── lib/             utilitaires (normalisation, ISBN)
└── ui/              rendu DOM, séparé de la logique métier
```

### Navigation

Le site a quatre vues, choisies par le fragment de l'URL (`src/ui/router.ts`),
sans serveur à configurer sur GitHub Pages :

- `#/` Recherche : résultats compacts, albums regroupés sous leur série
  (regroupement par source, jamais entre sources) ;
- `#/album/<source>:<identifiant>` fiche d'un résultat : faits connus, manques
  signalés, provenance, liens de cote externes ;
- `#/selection` Ma sélection : estimation par BD et total ;
- `#/sources` registre des sources.

Sur téléphone (moins de 640 px), la navigation devient une barre d'onglets
fixée en bas de l'écran, avec le nombre de BD sélectionnées. Les anciennes
ancres `#estimation` et `#sources` restent comprises.

## Limites d'un site statique

- **Pas de secret possible.** Tout ce qui est publié est lisible. Les sources à
  clé API (Metron, Comic Vine, eBay) nécessitent un backend ou un proxy.
- **CORS.** Le navigateur ne peut appeler que les API qui l'autorisent
  explicitement (Wikidata avec `origin=*`, Open Library). Les autres sources
  (GCD, BnF SRU…) restent à vérifier une par une.
- **Pas de scraping.** De toute façon exclu par le cahier des charges (§5), et
  impossible côté navigateur pour les sites de ventes.
- **Pas de base de données.** Les ventes vérifiées devront être stockées ailleurs.

## Évolution prévue

1. Ajouter des connecteurs navigateur quand l'API le permet (GCD, BnF à vérifier).
2. Publier des données curées (ventes vérifiées saisies à la main, avec source et
   date) sous forme de fichiers JSON versionnés dans le dépôt, éventuellement
   alimentés par une collecte programmée GitHub Actions pour les sources autorisées.
3. Introduire le backend FastAPI + PostgreSQL du cahier des charges quand les
   sources à authentification ou le volume de données l'exigent. Les connecteurs
   et le moteur d'estimation, écrits sans dépendance UI, servent de spécification.
