# Sources

Le registre complet, avec statut et remarque pour chaque source, est dans
`src/core/sources.ts` et affiché sur le site (section « Registre des sources »).

## Statuts

| Statut | Signification |
| --- | --- |
| AVAILABLE | Intégration autorisée et opérationnelle |
| LIMITED | Accès limité ou soumis à conditions (quota, clé, backend nécessaire) |
| PARTNERSHIP_REQUIRED | Autorisation ou partenariat nécessaire |
| MANUAL_ONLY | Consultation manuelle uniquement |
| DISABLED | Source désactivée ou pas encore étudiée |

## Connecteurs actifs

| Source | Point d'accès | Remarques |
| --- | --- | --- |
| Wikidata | `wbsearchentities` | CC0. Le type d'entité n'est pas encore déterminé (P31 à interroger). |
| Open Library | `search.json` | Résultats au niveau « œuvre » : regroupent plusieurs éditions. |

## Ajouter une source

1. Ajouter l'entrée dans `src/core/sources.ts` avec un statut prudent.
2. Créer `src/connectors/<id>/index.ts` implémentant `DocumentaryConnector`.
3. Remplir la provenance complète de chaque résultat.
4. Ajouter des tests avec réponses simulées dans `tests/`.
5. Brancher le connecteur dans `src/main.ts`.

Ne jamais développer de scraping destiné à contourner une authentification, un
abonnement, un mécanisme anti-robot ou des conditions contractuelles.
