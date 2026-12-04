# BDFinder

Moteur de recherche documentaire et d'estimation de bandes dessinées.
Le cahier des charges complet est dans [CLAUDE.md](CLAUDE.md).

Cette première version est un **site statique publié sur GitHub Pages** :
recherche documentaire depuis le navigateur, registre des sources et moteur
d'estimation testé, sans backend.

## Démarrer

```bash
npm ci
npm run dev        # site local sur http://localhost:5173
npm test           # tests unitaires (réponses simulées, aucun appel réseau)
npm run build      # vérification des types + build dans dist/
```

## Publication

Le workflow `.github/workflows/deploy.yml` lance les tests et le build à chaque
PR, et publie `dist/` sur GitHub Pages à chaque push sur `main`.

À faire une fois dans les réglages du dépôt :

1. **Settings › Pages › Build and deployment › Source : GitHub Actions.**
2. Avec un compte GitHub gratuit, Pages ne publie que les dépôts **publics**
   (Settings › General › Danger Zone › Change visibility).

Le site est ensuite servi à `https://<compte>.github.io/bdfinder/`.

### Application sur téléphone

Le site est installable (manifeste `public/manifest.webmanifest`, service worker
`public/sw.js`) : ajouté à l'écran d'accueil via « Installer l'application », il
s'ouvre en plein écran, sans barre d'adresse. Le service worker sert la version
en ligne en priorité et ne garde qu'une copie du site lui-même pour le mode hors
connexion ; il n'intercepte jamais les appels aux sources externes. Les icônes de
`public/icons/` sont produites par `python3 scripts/make-icons.py`.

## Ce qui est en place

| Élément | Emplacement |
| --- | --- |
| Registre des sources et statuts | `src/core/sources.ts` |
| Provenance des données | `src/core/provenance.ts` |
| Interface commune des connecteurs | `src/connectors/types.ts` |
| Connecteurs Wikidata et Open Library | `src/connectors/*/` |
| Recherche multi-sources tolérante aux pannes | `src/services/search/` |
| Moteur d'estimation (sans données de vente pour l'instant) | `src/services/valuation/` |
| Interface | `src/ui/`, `src/main.ts`, `index.html` |

Voir [docs/architecture.md](docs/architecture.md),
[docs/sources.md](docs/sources.md) et
[docs/valuation-methodology.md](docs/valuation-methodology.md).
