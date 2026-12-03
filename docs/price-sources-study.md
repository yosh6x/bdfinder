# Étude : sources gratuites ou ouvertes pour suivre la valorisation d'une BD

Mise à jour : 3 décembre 2026, d'après le CLAUDE.md révisé (BD franco-belge et
comics américains ; quatre piliers : transactions, rareté, cote, prix des vendeurs).
À revérifier avant toute intégration (CLAUDE.md §4.5).

Règle appliquée : seuls comptent les accès officiels (API, export, licence
ouverte ou accord écrit). Les « scrapers » vendus par des tiers (Apify, Bright
Data, ScrapingBee…) existent pour presque tous les sites cités ; ils sont exclus.

## Synthèse

| Besoin | Source gratuite et autorisée | Limite |
| --- | --- | --- |
| A. Ventes réalisées | **Aucune** pour la BD en volume | eBay Marketplace Insights sur demande ; maisons de ventes sur partenariat |
| B. Rareté (tirage) | Wikidata (P1092 « quantité produite », rarement renseigné) ; GCD (données ouvertes) pour les caractéristiques d'édition | Pas de base ouverte des tirages ; Comichron et BDGest à étudier |
| B. Rareté (disponibilité) | **eBay Browse API** (annonces en cours, gratuite) | Annonces ≠ ventes ; licence eBay à respecter |
| C. Cote | **Aucune gratuite** | GoCollect, PriceCharting, CovrPrice : payantes ou sur demande, redistribution interdite |
| D. Prix des vendeurs | **eBay Browse API** | Une seule plateforme ; Etsy interdit l'usage analytique |
| §8 Taux de change | **Frankfurter** (BCE et banques centrales, historique par date, sans clé) | — |

## Détail par source

### Utilisables gratuitement

**eBay Browse API** — compte développeur gratuit, 5 000 appels/jour par défaut
(au-delà : « Application Growth Check »). Renvoie les annonces en cours (prix
fixe par défaut, enchères sur filtre), jamais les ventes conclues. Utile pour le
pilier D (prix pratiqués) et la rareté commerciale (nombre d'annonces, vendeurs
distincts). La clé doit rester secrète : collecte par GitHub Actions ou backend,
pas depuis le navigateur. eBay demande une validation et un contrat pour la
production ; la licence API (stockage, affichage) reste à lire avant d'intégrer.
Doc : https://developer.ebay.com/develop/api/buy/api_call_limits

**Frankfurter** — taux de change de référence (BCE seule avec `providers=ecb`),
historique par date, sans clé ni quota, usage commercial autorisé, cache
encouragé. Répond exactement au §8 (taux du jour de vente / du jour de collecte).
Doc : https://frankfurter.dev/

**Enchères du Domaine (DNID, data.gouv.fr)** — fichier annuel des lots vendus,
Licence Ouverte 2.0, avec description et prix d'adjudication. Ventes de l'État :
présence de BD à vérifier, sans doute marginale.

**Données documentaires déjà prévues** (Wikidata CC0, GCD, Metron, Open Library,
BnF) — pas de prix, mais nécessaires à la rareté éditoriale (édition originale,
variante, tirage de tête) et à l'identification précise de l'édition.

### Accès sur demande ou payant

| Source | Accès | Données | Point bloquant |
| --- | --- | --- | --- |
| eBay Marketplace Insights | « Limited Release », sur demande | Ventes conclues (historique court) | Accès rarement accordé aux petits projets |
| GoCollect | API sur demande (compte gratuit ou Pro), jeton | Valeurs de marché par note (comics US certifiés) | Cote, pas vente ; conditions de stockage non publiques |
| PriceCharting | API et CSV avec abonnement payant (CSV : formule « Legendary ») | Valeur actuelle par état/note ; pas d'historique ni de ventes individuelles | Usage interne uniquement : redistribution interdite sans licence commerciale |
| CovrPrice | Pas d'API publique (partenariat avec CLZ) | Cote comics US | Partenariat |
| ALT/FNDATA (CMBI) | Abonnement sur demande (AWS Data Exchange) | Indice de marché comics (45 000 lots depuis 2001) | Payant ; indice de tendance, pas une cote par album |
| CGC Census | Consultation web gratuite, pas d'API | Nombre d'exemplaires certifiés par note | Pas d'export officiel ; utile pour la rareté si accord |
| Delcampe | « API Pass » réservé aux vendeurs pro | Synchronisation de sa propre boutique | Ne donne pas accès aux annonces des autres |
| Etsy | API gratuite mais conditions strictes | Annonces | Usage analytique interdit sans accord écrit |

### Partenariat requis (aucune API publique)

Heritage Auctions (archives de prix réalisés consultables sur le site), Drouot,
Gazette Drouot, Interencheres, EncheresPro, NEO Enchères, ComicLink,
ComicConnect, Catawiki, ComicArtTracker, BDGest / Bédéthèque (cotes et place de
marché « ventes BD »), Overstreet, Comics Price Guide.

### Sites open source

Aucun projet open source ne publie aujourd'hui un historique de ventes de BD
réutilisable. Les projets existants (GCD, Metron, ComicTagger, Mylar) sont
documentaires. Les « jeux de données de prix » trouvés en ligne proviennent de
scraping et ne peuvent pas être utilisés.

## Ce que l'on peut construire sans partenariat

1. **Pilier D et rareté commerciale** avec eBay Browse API, collectée par une
   tâche GitHub Actions (clé en secret), stockée comme `listing_active` et jamais
   utilisée comme vente réalisée.
2. **Normalisation des devises** avec Frankfurter (dès maintenant, côté site).
3. **Rareté éditoriale** à partir des sources documentaires.

Les piliers A (ventes réalisées) et C (cote) restent vides tant qu'un accès
n'est pas obtenu : le moteur doit continuer d'afficher « INSUFFISANT ».

## Démarches à lancer (propriétaire du projet)

1. Créer un compte développeur eBay (Browse API) et demander Marketplace Insights.
2. Demander l'accès API GoCollect (comics US), en vérifiant le droit d'affichage.
3. Écrire à NEO Enchères, BDGest, puis Drouot et Interencheres pour un export des
   résultats de ventes BD.

## Pipeline prévu (indépendant des sources)

- Ventes et annonces stockées dans des fichiers JSON versionnés, validés par les
  tests (source, URL, date, type, devise, prix adjugé / total / net séparés).
- Tâche programmée : chaque connecteur tourne isolément ; ajout seulement ;
  dédoublonnage par source + identifiant ; nouvelles données livrées par pull
  request à relire.
