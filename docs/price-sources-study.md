# Étude : collecte automatique des prix par GitHub Actions

Date de l'étude : 3 décembre 2026. À revoir avant toute intégration (CLAUDE.md §5).

## Contexte

Le site est statique. Une collecte programmée par GitHub Actions peut garder des
clés API dans les secrets du dépôt et écrire des ventes vérifiées dans un fichier
versionné que le site lit. Elle ne change rien à la règle : uniquement des accès
officiels (API, export, licence ouverte ou accord). Aucun scraping, y compris via
des services tiers (Apify, Bright Data…) qui proposent des « scrapers » de ces sites.

## Constat par source

| Source | Accès automatisé officiel | Ventes réalisées ? | Verdict |
| --- | --- | --- | --- |
| eBay — Marketplace Insights API | API « Limited Release » : accès sur demande et validation par eBay ; les demandes de petits projets sont souvent sans réponse d'après le forum développeurs | Oui (ventes conclues, historique court) | **À demander.** Seule voie officielle vers des ventes réalisées à grande échelle. |
| eBay — Browse API | Clé gratuite (compte développeur) | Non : annonces actives uniquement | Utilisable mais **inutile pour l'estimation** (annonce ≠ vente). |
| GoCollect | API sur demande (compte gratuit ou Pro), jeton Bearer ; conditions de stockage non publiques | Non : valeurs de marché (cote), comics US certifiés | Au mieux une **cote de comparaison**, jamais une vente. |
| Heritage Auctions | Archives de prix réalisés consultables sur le site ; aucune API ni export annoncé | Oui | **Partenariat requis.** |
| Drouot | Aucune API publique ; CGU du site à respecter | Oui | **Partenariat requis.** |
| Interencheres | Aucune API publique | Oui | **Partenariat requis.** |
| NEO Enchères | Aucune API connue | Oui (spécialiste BD) | **Partenariat requis** — interlocuteur le plus pertinent pour la BD franco-belge. |
| Catawiki | Aucune API publique | Oui | **Partenariat requis.** |
| Enchères du Domaine (DNID, data.gouv.fr) | Jeu de données annuel « Données de ventes », Licence Ouverte 2.0, avec description du lot et prix d'adjudication | Oui | **Légal et automatisable**, mais ventes de l'État (véhicules, mobilier…) : présence de BD **à vérifier**, sans doute marginale. |

## Conclusion

Aucune source gratuite et autorisée ne fournit aujourd'hui des ventes réalisées
de BD en volume. Une collecte GitHub Actions est techniquement simple, mais elle
n'aura rien à collecter tant qu'un accès n'est pas obtenu.

## Démarches à lancer (par le propriétaire du projet)

1. Demander l'accès à eBay Marketplace Insights (compte développeur eBay,
   formulaire d'accès aux API « Limited Release »).
2. Écrire à NEO Enchères, puis Drouot et Interencheres, pour un export ou un accès
   aux résultats de ventes BD (usage non commercial, attribution, lien vers le lot).
3. Vérifier si le jeu de données des Enchères du Domaine contient des BD.

## Pipeline prévu (indépendant des sources)

- Ventes stockées dans un fichier JSON versionné, validé par les tests (source,
  URL, date, type de vente, devise, prix adjugé / total séparés).
- Workflow programmé (hebdomadaire) : chaque connecteur de prix tourne isolément ;
  une panne n'arrête pas les autres ; ajout seulement, jamais d'écrasement ;
  dédoublonnage par source + identifiant de lot.
- Les nouvelles ventes arrivent par **pull request** à relire, pas par un commit
  direct, pour garder la vérification humaine.
