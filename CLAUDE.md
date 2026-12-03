CLAUDE.md — BDFinder
Moteur de recherche documentaire et d'estimation de bandes dessinées
1. Présentation du projet
1.1 Objectif

Développer une application permettant d'identifier, de documenter et d'estimer la valeur marchande de bandes dessinées de toutes époques et de toutes origines.

L'utilisateur doit pouvoir effectuer une recherche à partir de différents critères :

Titre de la bande dessinée.
Nom de la série.
Nom du scénariste.
Nom du dessinateur ou illustrateur.
Nom du coloriste.
Nom de l'éditeur.
Année de publication.
ISBN ou autre identifiant bibliographique.
Numéro de tome ou de fascicule.

L'application doit identifier précisément l'édition recherchée et calculer une estimation à partir des prix réellement observés sur le marché, des résultats d'enchères et des références documentaires disponibles.

L'objectif est de fournir une estimation aussi fiable que possible, avec une transparence totale sur les données utilisées et leur niveau de fiabilité.

1.2 Périmètre documentaire

Le projet doit couvrir :

BD franco-belge.
Comics américains.
Mangas japonais.
Bandes dessinées européennes.
Bandes dessinées asiatiques.
Bandes dessinées internationales.
Publications anciennes et historiques.
Publications contemporaines.
Éditions originales.
Rééditions.
Éditions limitées et numérotées.
Tirages de tête.
Séries complètes.
Revues et fascicules.
Albums de collection.
Planches et dessins originaux (à prévoir comme catégorie distincte).

Aucune limite chronologique ne doit être imposée.

La base documentaire doit pouvoir accueillir des publications allant des premières bandes dessinées historiques aux dernières parutions.

2. Principes fondamentaux

Le développement doit respecter les principes suivants.

L'identification précise de l'édition est indispensable avant toute estimation.
Les prix de ventes réellement réalisées sont prioritaires par rapport aux prix affichés.
Chaque prix enregistré doit conserver sa source et sa date.
Une estimation doit toujours être accompagnée d'un niveau de confiance.
Les éditions originales et les rééditions ne doivent jamais être confondues.
Les données provenant de différentes sources doivent être rapprochées et dédupliquées.
Les informations inconnues ne doivent jamais être inventées.
Les sources documentaires et les sources de valorisation doivent être séparées.
L'application doit rester fonctionnelle même lorsqu'une source externe est indisponible.
L'architecture doit permettre d'ajouter de nouvelles sources sans réécrire le moteur principal.

Le système doit distinguer les informations vérifiées, les informations estimées et les informations manquantes.

3. Sources documentaires

Les sources documentaires servent à identifier les albums, les éditions, les séries, les auteurs, les illustrateurs et les éditeurs.

Elles ne doivent pas être considérées automatiquement comme des sources de prix.

3.1 Sources françaises et européennes
BDGest / La Bédéthèque

Site : https://www.bedetheque.com/

BDGest Online : https://online.bdgest.com/

Priorité : TRÈS HAUTE.

Base documentaire de référence pour la bande dessinée franco-belge.

Informations recherchées :

Albums.
Séries.
Auteurs.
Illustrateurs.
Scénaristes.
Coloristes.
Éditeurs.
Dates de publication.
Collections.
Éditions.
Couvertures.
Informations bibliographiques.

Cette base doit être étudiée en priorité pour enrichir le catalogue franco-belge.

IMPORTANT :

Ne pas supposer l'existence d'une API publique exploitable.
Vérifier les conditions d'accès.
Vérifier les droits de réutilisation des données et des couvertures.
Privilégier un partenariat ou un accès officiellement autorisé.
Ne pas mettre en place de scraping non autorisé.
BnF / Gallica

Site : https://gallica.bnf.fr/

API : https://api.bnf.fr/

Priorité : HAUTE.

Utilisation :

Publications anciennes.
Revues historiques.
Albums anciens.
Références bibliographiques.
Éditions et dates de publication.
Documents historiques.

Privilégier les interfaces officielles et les métadonnées dont les licences permettent la réutilisation.

Wikidata

Site : https://www.wikidata.org/

Requêtes : https://query.wikidata.org/

Priorité : HAUTE.

Utilisation :

Identification des auteurs.
Identification des illustrateurs.
Dates de naissance et de décès.
Nationalités.
Pseudonymes.
Relations entre œuvres et créateurs.
Identifiants externes.

Wikidata doit notamment servir à rapprocher les différentes formes d'écriture d'un même nom.

Open Library

Site : https://openlibrary.org/

API : https://openlibrary.org/developers/api

Priorité : MOYENNE.

Utilisation :

ISBN.
Éditions.
Auteurs.
Dates de publication.
Couvertures.
Informations bibliographiques.

Vérifier les conditions de réutilisation et les limitations de l'API.

3.2 Sources spécialisées dans les comics
Grand Comics Database (GCD)

Site : https://www.comics.org/

GitHub : https://github.com/GrandComicsDatabase

Priorité : TRÈS HAUTE.

C'est la source documentaire principale à privilégier pour les comics américains.

Elle permet notamment de documenter :

Séries.
Numéros.
Éditeurs.
Scénaristes.
Dessinateurs.
Encreurs.
Coloristes.
Couvertures.
Histoires.
Dates de publication.
Variantes.

Le projet propose une API initiale ainsi que des possibilités d'import de données structurées.

IMPORTANT :

Vérifier régulièrement la documentation technique.
L'API est susceptible d'évoluer.
Vérifier les licences et les conditions de réutilisation.
Prévoir un connecteur indépendant.
Ne jamais rendre le fonctionnement global dépendant exclusivement de cette API.
Metron

Site : https://metron.cloud/

GitHub : https://github.com/Metron-Project/metron

Documentation API : https://github.com/Metron-Project/metron/blob/master/api/README.md

Priorité : HAUTE.

Base communautaire complémentaire au GCD.

Utilisation :

Séries.
Numéros.
Créateurs.
Éditeurs.
Personnages.
Variantes.
Univers.
Informations bibliographiques.

L'API REST nécessite une authentification.

Prévoir :

Gestion des identifiants.
Pagination.
Gestion des limitations.
Cache des résultats.
Gestion des erreurs.
Respect des attributions de contenu.
Comic Vine

Site : https://comicvine.gamespot.com/

API : https://comicvine.gamespot.com/api/

Priorité : HAUTE, sous réserve de disponibilité et de conditions d'accès.

Utilisation :

Séries.
Numéros.
Créateurs.
Personnages.
Éditeurs.
Couvertures.
Informations complémentaires.

Vérifier les quotas, les conditions d'utilisation et les possibilités de réutilisation.

3.3 Autres sources à étudier
MangaDex : https://mangadex.org/
MangaUpdates : https://www.mangaupdates.com/

Ces sources peuvent compléter la documentation des mangas et publications asiatiques.

Ne pas considérer leur disponibilité technique comme une autorisation automatique de réutilisation commerciale.

3.4 Stratégie d'intégration documentaire

Chaque source doit disposer d'un connecteur indépendant.

Créer une interface commune permettant d'uniformiser les résultats.

Chaque information importée doit conserver :

Le nom de la source.
L'identifiant externe.
L'URL d'origine.
La date de récupération.
La date de dernière mise à jour connue.
Le niveau de fiabilité.
Les conditions de réutilisation applicables.

Ne jamais écraser une information provenant d'une autre source sans conserver son origine.

4. Sources de cotation et d'enchères

Ces sources constituent la matière première du moteur d'estimation.

Il faut distinguer :

Les ventes effectivement réalisées.
Les prix adjugés.
Les prix de vente entre particuliers.
Les prix affichés dans les annonces.
Les estimations publiées par les commissaires-priseurs.
Les cotes indicatives publiées par les sites spécialisés.

Ces informations ne doivent jamais être mélangées sans distinction.

4.1 Sources françaises
NEO Enchères

https://neo-encheres.com/

Priorité : TRÈS HAUTE.

Source spécialisée dans les ventes et l'expertise de bandes dessinées.

À étudier :

Historique des adjudications.
Prix réalisés.
Éditions originales.
Albums de collection.
Planches originales.
Dessins.
Résultats de ventes.
Drouot

https://drouot.com/

Catégorie BD : https://drouot.com/fr/c/27/bandes-dessinees

Priorité : TRÈS HAUTE.

Source majeure du marché français des enchères.

Données recherchées :

Descriptions des lots.
Résultats des ventes.
Prix d'adjudication.
Estimations.
Dates des ventes.
Maisons de ventes.
Photographies des lots.
Gazette Drouot

https://www.gazette-drouot.com/

Source complémentaire pour :

Résultats.
Analyses du marché.
Publications spécialisées.
Ventes remarquables.
Interencheres

https://www.interencheres.com/

Catégorie BD : https://www.interencheres.com/art-decoration/bd-manga-et-comics/

Priorité : HAUTE.

À étudier :

Résultats d'enchères.
Descriptions.
Estimations.
Prix réalisés.
Maisons de ventes.
Dates de vente.
EncheresPro

https://encherespro.fr/

Source complémentaire d'agrégation des résultats de ventes.

Vérifier les conditions d'accès et les possibilités d'exploitation des données.

4.2 Sources internationales de ventes aux enchères
Heritage Auctions

https://comics.ha.com/

Priorité : TRÈS HAUTE.

Source internationale majeure pour les comics américains et les originaux.

Informations recherchées :

Historique des ventes.
Prix réalisés.
Éditions.
État de conservation.
Certification CGC.
Numéros rares.
Variantes.
Planches originales.
Dessins.

Constitue une référence importante pour les comics de collection.

ComicLink

https://www.comiclink.com/

Priorité : HAUTE.

Spécialisation :

Comics américains.
Éditions anciennes.
Comics certifiés.
Variantes.
Objets de collection.

Étudier les archives de ventes et les possibilités d'accès aux résultats historiques.

ComicConnect

https://www.comicconnect.com/

Priorité : HAUTE.

Spécialisation :

Comics américains.
Comics anciens.
Éditions rares.
Originaux.
Ventes aux enchères.
Catawiki

https://www.catawiki.com/

Priorité : MOYENNE.

À étudier pour :

Bandes dessinées européennes.
Albums de collection.
Éditions originales.
Séries complètes.
Objets de collection.
Mandarake

https://www.mandarake.co.jp/

Priorité : MOYENNE.

Particulièrement intéressant pour :

Mangas anciens.
Publications japonaises.
Éditions rares.
Objets de collection japonais.
Auctionet

https://auctionet.com/

Source complémentaire pour les ventes européennes.

4.3 Marché secondaire
eBay

https://www.ebay.fr/

Documentation développeurs : https://developer.ebay.com/

Priorité : HAUTE.

eBay constitue une source potentiellement importante pour observer les transactions du marché secondaire.

Il faut impérativement distinguer :

Annonces actives.
Annonces terminées.
Ventes effectivement réalisées.
Annonces retirées ou invendues.

L'API Browse permet notamment de rechercher les annonces actives.

L'accès aux historiques de ventes est soumis à des restrictions et autorisations spécifiques.

Ne jamais considérer une annonce active comme une vente réalisée.

4.4 Sites spécialisés dans la cotation
GoCollect

https://www.gocollect.com/

Spécialité : comics américains et exemplaires certifiés.

CovrPrice

https://www.covrprice.com/

Spécialité : cotation des comics américains.

Comics Price Guide

https://www.comicspriceguide.com/

Spécialité : références et cotations de comics.

Overstreet

https://www.overstreetaccess.com/

Spécialité : guide de référence des comics américains.

PriceCharting

https://www.pricecharting.com/

Source complémentaire de prix historiques et de tendances du marché des objets de collection.

IMPORTANT :

Ces services peuvent être payants ou soumis à abonnement.

Ils peuvent être utilisés comme sources de comparaison uniquement dans le respect de leurs conditions d'utilisation.

Une cote publiée ne doit pas être assimilée automatiquement à un prix de vente réel.

4.5 Agrégateur spécialisé à étudier
ComicArtTracker

https://comicarttracker.com/

Résultats : https://comicarttracker.com/encheres/resultats

Source complémentaire particulièrement intéressante pour surveiller les ventes d'originaux de bande dessinée.

Étudier :

Les maisons de ventes suivies.
Les historiques disponibles.
Les prix.
Les lots.
Les artistes.
Les œuvres originales.

Cette source peut faciliter la veille du marché des planches originales.

5. Règles d'intégration des sources

Aucune source externe ne doit être intégrée sans étude préalable.

Pour chaque fournisseur, documenter :

Existence d'une API officielle.
Authentification nécessaire.
Quotas.
Conditions d'utilisation.
Licence des données.
Autorisation de stockage.
Autorisation de réutilisation commerciale.
Conditions d'accès aux images.
Possibilités d'export.
Limites techniques.

Créer un registre des sources avec les statuts suivants :

AVAILABLE : intégration autorisée et opérationnelle.
LIMITED : accès limité ou soumis à des conditions.
PARTNERSHIP_REQUIRED : autorisation ou partenariat nécessaire.
MANUAL_ONLY : consultation manuelle uniquement.
DISABLED : source désactivée.

Ne jamais développer de scraping destiné à contourner :

Une authentification.
Un abonnement.
Un mécanisme anti-robot.
Une limitation d'accès.
Des conditions contractuelles.

Privilégier les API officielles, les exports autorisés et les accords de partenariat.

6. Fonctionnalités de l'application
6.1 Recherche

L'utilisateur doit pouvoir rechercher une bande dessinée par :

Titre exact.
Titre partiel.
Série.
Auteur.
Illustrateur.
Scénariste.
Éditeur.
Année.
ISBN.
Numéro de publication.

Prévoir une recherche tolérante aux erreurs :

Accents.
Majuscules et minuscules.
Variantes orthographiques.
Pseudonymes.
Noms alternatifs.
Traductions.
Titres internationaux.

La recherche par auteur ou illustrateur doit permettre d'afficher ses œuvres et publications.

6.2 Identification d'une édition

Lorsqu'un titre est recherché, afficher toutes les éditions identifiées.

Pour chaque édition, afficher autant que possible :

Titre.
Série.
Numéro.
Auteur.
Illustrateur.
Éditeur.
Collection.
Année de première publication.
Date de cette édition.
ISBN.
Pays.
Langue.
Format.
Nombre de pages.
Type d'impression.
Mention d'édition originale.
Tirage limité éventuel.
Particularités.
Couverture.
Identifiants externes.

Ne jamais fusionner deux éditions différentes uniquement parce qu'elles ont le même titre.

6.3 Fiche détaillée

Chaque album doit disposer d'une fiche détaillée.

La fiche doit présenter :

Identification bibliographique.
Informations sur l'édition.
Auteurs et illustrateurs.
Couverture.
Historique des prix.
Ventes comparables.
Estimation actuelle.
Niveau de confiance.
Sources utilisées.
6.4 État de conservation

L'état de conservation est un facteur essentiel de valorisation.

Prévoir les états suivants :

Neuf.
Comme neuf.
Très bon état.
Bon état.
État moyen.
Mauvais état.
Très mauvais état.

Prévoir également des observations détaillées :

Coins abîmés.
Dos frotté.
Dos cassé.
Pages manquantes.
Pages détachées.
Déchirures.
Taches.
Humidité.
Décoloration.
Écriture ou annotation.
Restauration.
Réparation.
Déchirure de couverture.
Décoloration du dos.

Ne pas appliquer de coefficient automatique définitif sans disposer de données de marché suffisantes.

Pour les comics certifiés, prévoir les systèmes de notation CGC et CBCS.

Les notes certifiées doivent être conservées séparément des états descriptifs classiques.

7. Moteur d'estimation
7.1 Objectif

Déterminer une fourchette de valeur marchande à partir de transactions comparables.

Le moteur doit exploiter prioritairement les ventes réellement réalisées.

7.2 Critères de comparaison

Pour identifier des ventes comparables, utiliser :

Même album.
Même édition.
Même éditeur.
Même année.
Même variante.
Même état.
Même certification, le cas échéant.
Même type de vente.

Une vente concernant une réédition ne doit pas être considérée comme strictement comparable à une édition originale.

7.3 Pondération des données

Créer un système de pondération prenant en compte :

Identité exacte de l'édition.
Proximité de l'état.
Ancienneté de la vente.
Fiabilité de la source.
Nature de la transaction.
Présence de frais acheteur.
Nombre de ventes comparables.

Les ventes récentes et précisément identifiées doivent avoir davantage de poids.

Les ventes anciennes peuvent être utilisées avec une pondération temporelle adaptée.

Ne pas confondre prix adjugé et prix total payé par l'acheteur.

Conserver les deux valeurs lorsqu'elles sont disponibles.

7.4 Calcul statistique

Prévoir plusieurs indicateurs :

Prix minimum observé.
Prix maximum observé.
Prix médian.
Moyenne.
Médiane pondérée.
Nombre de transactions.
Date de la dernière transaction.
Évolution sur 12 mois.
Évolution sur plusieurs années.

La médiane doit être privilégiée comme indicateur central lorsque les prix comportent des valeurs extrêmes.

Les ventes exceptionnelles doivent être détectées et signalées plutôt que supprimées arbitrairement.

7.5 Résultat de l'estimation

Chaque estimation doit contenir :

Valeur basse.
Valeur centrale.
Valeur haute.
Prix conseillé pour une vente rapide.
Valeur indicative pour un collectionneur.
Date de calcul.
Nombre de ventes comparables.
Période d'observation.
Sources exploitées.
Niveau de confiance.

Niveaux de confiance :

ÉLEVÉ : nombreuses ventes récentes portant sur la même édition et un état comparable.
MOYEN : plusieurs ventes pertinentes, mais avec quelques différences.
FAIBLE : peu de données ou comparables indirects.
INSUFFISANT : données trop rares pour produire une estimation sérieuse.

Si les données sont insuffisantes, afficher clairement qu'aucune estimation fiable n'est possible.

Ne jamais inventer un prix pour remplir une fiche.

8. Modèle de données

Utiliser une base relationnelle permettant de conserver l'historique documentaire et commercial.

8.1 Tables principales
publishers
id
name
country
website
series
id
title
original_title
country
language
start_year
end_year
publisher_id
creators
id
first_name
last_name
display_name
pseudonyms
birth_date
death_date
nationality
creator_roles
id
creator_id
role

Rôles possibles :

Writer
Scriptwriter
Illustrator
Penciller
Inker
Colorist
Letterer
Translator
Editor
albums
id
series_id
title
volume_number
issue_number
publication_date
original_publication_date
publisher_id
isbn
country
language
page_count
format
edition_type
description
editions
id
album_id
publisher_id
publication_date
edition_number
printing_number
isbn
print_run
limited_edition
signed
special_features
external_identifier

Une œuvre peut posséder plusieurs éditions.

Une édition doit toujours être distinguée de l'œuvre originale.

external_sources
id
name
website
api_url
access_type
license
status
terms_url
last_sync_at
external_references
id
source_id
entity_type
internal_entity_id
external_id
external_url
retrieved_at

Permet de relier les entités locales aux bases externes.

sales
id
edition_id
source_id
sale_date
lot_title
description
sale_type
condition
grading_company
grading_score
hammer_price
buyer_premium
total_price
currency
original_currency
source_url
lot_identifier
reliability_score
verification_status
valuations
id
edition_id
condition
estimated_low
estimated_mid
estimated_high
quick_sale_price
collector_price
confidence_level
comparable_sales_count
calculated_at
methodology_version
sale_images
id
sale_id
image_url
license
source_url

Ne stocker les images externes que lorsque les droits le permettent.

8.2 Historisation

Les informations de prix ne doivent jamais être écrasées.

Chaque nouvelle estimation doit créer un nouvel enregistrement.

Il doit être possible de retrouver :

Les anciennes estimations.
Les variations de prix.
Les transactions historiques.
Les sources utilisées à chaque calcul.
9. Architecture technique

L'architecture doit être modulaire, maintenable et évolutive.

9.1 Backend

Technologie recommandée : Python avec FastAPI.

Responsabilités :

API REST.
Gestion documentaire.
Gestion des sources externes.
Recherche.
Identification des éditions.
Calcul des estimations.
Gestion des transactions.
Authentification.
Historisation.
9.2 Frontend

Technologie recommandée : Next.js et React.

Interface responsive.

Pages principales :

Accueil.
Recherche.
Résultats.
Fiche album.
Fiche auteur.
Historique des ventes.
Estimation.
Administration des sources.
9.3 Base de données

PostgreSQL.

Utiliser :

Relations normalisées.
Index sur les titres.
Index sur les auteurs.
Index sur les ISBN.
Index sur les dates.
Index sur les identifiants externes.

Prévoir PostgreSQL Full Text Search ou Meilisearch pour la recherche avancée.

9.4 Cache

Redis pour :

Cache des réponses externes.
Sessions.
Limitation des appels.
Tâches différées si nécessaire.
9.5 Collecte et synchronisation

Chaque connecteur doit fonctionner indépendamment.

Créer un système de synchronisation permettant :

L'import initial.
La mise à jour incrémentale.
La reprise après erreur.
La journalisation.
La détection des doublons.
Le suivi de la dernière synchronisation.
10. Organisation du code

Structure indicative :

text
bd-value/
│
├── CLAUDE.md
├── README.md
├── docker-compose.yml
├── .env.example
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   │   ├── search/
│   │   │   ├── matching/
│   │   │   └── valuation/
│   │   ├── connectors/
│   │   │   ├── bedetheque/
│   │   │   ├── gcd/
│   │   │   ├── metron/
│   │   │   ├── comicvine/
│   │   │   ├── wikidata/
│   │   │   ├── openlibrary/
│   │   │   ├── bnf/
│   │   │   ├── drouot/
│   │   │   ├── heritage/
│   │   │   ├── interencheres/
│   │   │   └── ebay/
│   │   ├── tasks/
│   │   └── main.py
│   │
│   ├── tests/
│   └── migrations/
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── features/
│   ├── services/
│   └── public/
│
├── docs/
│   ├── architecture.md
│   ├── sources.md
│   ├── data-model.md
│   ├── valuation-methodology.md
│   └── api.md
│
└── scripts/
    ├── import/
    ├── maintenance/
    └── analysis/


Cette organisation est indicative et peut évoluer selon les besoins du projet.

11. API applicative

Prévoir notamment les endpoints suivants :

Recherche
GET /api/search?q=
GET /api/search/albums
GET /api/search/creators
GET /api/search/series
Albums
GET /api/albums
GET /api/albums/{id}
GET /api/albums/{id}/editions
GET /api/albums/{id}/sales
GET /api/albums/{id}/valuation
Auteurs
GET /api/creators
GET /api/creators/{id}
GET /api/creators/{id}/works
Éditions
GET /api/editions/{id}
GET /api/editions/{id}/sales
GET /api/editions/{id}/valuation
Sources
GET /api/sources
GET /api/sources/{id}
POST /api/sources/{id}/sync
Estimations
POST /api/valuations/calculate
GET /api/valuations/{id}
GET /api/valuations/{id}/comparables

Prévoir une documentation OpenAPI.

12. Interface utilisateur
12.1 Page d'accueil

L'accueil doit proposer une recherche centrale.

Exemple :

« Rechercher une bande dessinée, un auteur ou un illustrateur »

Suggestions :

Tintin.
Astérix.
Blake et Mortimer.
Spider-Man.
Batman.
Dragon Ball.
12.2 Résultats de recherche

Afficher :

Couverture.
Titre.
Série.
Auteur.
Illustrateur.
Éditeur.
Année.
Nombre d'éditions identifiées.

Permettre de filtrer par :

Pays.
Époque.
Éditeur.
Auteur.
Série.
Type de publication.
12.3 Fiche d'album

Afficher clairement les différentes éditions.

L'utilisateur doit pouvoir sélectionner précisément celle qu'il possède.

12.4 Estimation

Présenter graphiquement :

Fourchette de prix.
Prix médian.
Historique des ventes.
Évolution des prix.
Comparables.
Niveau de confiance.

Toujours afficher la date de l'estimation.

Ne jamais présenter une estimation comme une garantie de prix de revente.

13. Sécurité et configuration

Les clés API doivent être stockées dans des variables d'environnement.

Créer un fichier .env.example.

Ne jamais :

Publier des clés API.
Inscrire des mots de passe dans le code.
Commiter des secrets.
Exposer les identifiants des fournisseurs.

Prévoir :

Gestion des erreurs.
Logs structurés.
Limitation des requêtes.
Validation des entrées.
Protection des endpoints administratifs.
Sauvegardes PostgreSQL.
14. Tests et qualité

Chaque module doit disposer de tests.

Tests documentaires

Vérifier :

Identification des albums.
Identification des auteurs.
Correspondance des éditions.
Détection des doublons.
Gestion des pseudonymes.
Tests des connecteurs

Vérifier :

Authentification.
Réponses API.
Pagination.
Gestion des erreurs.
Données manquantes.
Respect des quotas.

Utiliser des réponses simulées pour les tests automatisés.

Les tests ne doivent pas dépendre en permanence de services externes.

Tests du moteur d'estimation

Vérifier :

Calcul des médianes.
Calcul des moyennes.
Pondération temporelle.
Détection des valeurs extrêmes.
Comparaison des états.
Gestion des devises.
Conversion monétaire.
Niveau de confiance.

Créer un jeu de données de référence comprenant des ventes connues et vérifiées.

15. Feuille de route de développement

Le développement doit être progressif.

Phase 1 — Socle technique
Initialiser le dépôt.
Configurer le backend.
Configurer le frontend.
Installer PostgreSQL.
Mettre en place Docker.
Créer les modèles de données.
Configurer les migrations.
Créer les premiers tests.

Objectif : disposer d'une application fonctionnelle avec une base documentaire vide.

Phase 2 — Recherche documentaire

Intégrer en priorité :

Wikidata.
Grand Comics Database.
Metron.
Open Library.
BnF / Gallica.

Étudier parallèlement les possibilités d'intégration de BDGest / La Bédéthèque.

Objectif : pouvoir retrouver et identifier des albums et leurs différentes éditions.

Phase 3 — Sources de prix

Étudier et intégrer progressivement :

NEO Enchères.
Drouot.
Heritage Auctions.
Interencheres.
ComicLink.
ComicConnect.
eBay, selon les autorisations disponibles.

Les autres sources doivent pouvoir être ajoutées ensuite.

Objectif : constituer un historique de ventes vérifiées.

Phase 4 — Moteur d'estimation
Identifier les ventes comparables.
Développer les règles de rapprochement.
Calculer les statistiques.
Pondérer les ventes.
Gérer les états.
Gérer les devises.
Produire les fourchettes de prix.
Calculer la confiance.

Objectif : produire une première estimation argumentée.

Phase 5 — Interface
Développer la recherche.
Développer les résultats.
Créer les fiches albums.
Créer les fiches éditions.
Afficher les historiques.
Présenter les estimations.

Objectif : disposer d'un produit utilisable.

Phase 6 — Amélioration
Ajouter de nouvelles sources.
Améliorer le rapprochement des éditions.
Enrichir les statistiques.
Ajouter les mangas.
Ajouter les publications historiques.
Ajouter la reconnaissance visuelle des couvertures.
Prévoir l'analyse de photographies fournies par les utilisateurs.
Améliorer le moteur d'estimation.
16. Directives de travail pour Claude Code

Tu interviens comme un développeur senior et architecte logiciel.

Tu dois respecter les règles suivantes.

Avant toute modification
Lire le présent fichier CLAUDE.md.
Examiner l'architecture existante.
Identifier les composants déjà développés.
Ne pas recréer inutilement des fonctionnalités existantes.
Proposer une approche cohérente avec l'architecture actuelle.
Pendant le développement
Privilégier un code simple et maintenable.
Utiliser le typage lorsque possible.
Séparer les responsabilités.
Éviter les dépendances inutiles.
Documenter les composants importants.
Ajouter des tests.
Gérer les erreurs explicitement.
Ne pas introduire de données fictives dans les données de production.
Ne pas coder en dur les clés API.
Ne pas mélanger logique métier et logique d'interface.
Gestion des sources externes
Chaque source doit être isolée dans son propre connecteur.
Les erreurs d'une source ne doivent pas bloquer les autres.
Prévoir des mécanismes de reprise.
Respecter les quotas.
Mettre en cache les réponses lorsque cela est autorisé.
Conserver les références externes.
Respecter les licences et les conditions d'utilisation.
Gestion des estimations
Ne jamais inventer de ventes.
Ne jamais inventer d'éditions.
Ne jamais inventer de prix.
Toujours conserver la provenance des transactions.
Distinguer les prix affichés des prix réalisés.
Signaler les données insuffisantes.
Expliquer les estimations produites.
Méthode de développement

Pour chaque nouvelle fonctionnalité :

Expliquer brièvement l'approche proposée.
Identifier les fichiers concernés.
Développer la fonctionnalité.
Ajouter les tests nécessaires.
Exécuter les tests.
Corriger les erreurs.
Mettre à jour la documentation.
Présenter un résumé des modifications.

Ne pas développer plusieurs fonctionnalités complexes simultanément sans validation de l'architecture.

17. Critères de réussite du projet

Le projet sera considéré comme fonctionnel lorsque les objectifs suivants seront atteints :

Recherche par titre opérationnelle.
Recherche par auteur opérationnelle.
Recherche par illustrateur opérationnelle.
Identification des séries.
Identification des différentes éditions.
Distinction entre éditions originales et rééditions.
Connexion à plusieurs sources documentaires.
Enregistrement des ventes historiques.
Conservation de la provenance des prix.
Identification des ventes comparables.
Calcul d'une fourchette d'estimation.
Calcul d'un niveau de confiance.
Présentation de l'historique des prix.
Gestion des données manquantes.
Interface simple et compréhensible.

Le moteur doit pouvoir fonctionner sur plusieurs familles de bandes dessinées et plusieurs époques.

La qualité de l'identification bibliographique et la fiabilité des transactions sont prioritaires sur la quantité de données collectées.

18. Vision à long terme

L'objectif final est de constituer un référentiel documentaire et commercial international de la bande dessinée.

L'application doit devenir un outil permettant :

D'identifier une bande dessinée.
De retrouver ses différentes éditions.
De connaître son historique de ventes.
De comparer les prix du marché.
D'estimer sa valeur actuelle.
De suivre l'évolution de sa cote.
De découvrir les auteurs et illustrateurs.
D'identifier les éditions rares et recherchées.

À terme, le projet pourra intégrer :

Reconnaissance automatique des couvertures par intelligence artificielle.
Identification à partir de photographies.
Détection des éditions originales.
Reconnaissance des variantes.
Évaluation visuelle de l'état de conservation avec validation humaine.
Alertes de variations de prix.
Estimation d'une collection complète.
Analyse des tendances du marché.
Comparaison entre pays et marchés internationaux.

Principe directeur : produire une estimation documentée, traçable et justifiable, et non une simple valeur générée par un algorithme.