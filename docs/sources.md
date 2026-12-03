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
| Wikidata | `wbsearchentities` puis SPARQL (`query.wikidata.org`) | CC0. Seuls les BD et livres sont gardés (type établi par P31 et P279). Un personnage, une franchise ou une série renvoie aux volumes de la série (P179, tome en P1545). Jeux vidéo, films, séries TV et personnages sont exclus. Classes dans `src/connectors/wikidata/sparql.ts`. Pour ménager le service : 12 éléments au plus, sous-classes sur deux niveaux seulement (pas de `P279*`), SPARQL en POST et une requête à la fois, cache de 15 min, un seul nouvel essai sur erreur passagère (Retry-After respecté), délai de 25 s. |
| Open Library | `search.json` | Résultats au niveau « œuvre » : regroupent plusieurs éditions. Catalogue de livres uniquement, donc pas de filtrage de type nécessaire. |

## Ajouter une source

1. Ajouter l'entrée dans `src/core/sources.ts` avec un statut prudent.
2. Créer `src/connectors/<id>/index.ts` implémentant `DocumentaryConnector`.
3. Remplir la provenance complète de chaque résultat.
4. Ajouter des tests avec réponses simulées dans `tests/`.
5. Brancher le connecteur dans `src/main.ts`.

Ne jamais développer de scraping destiné à contourner une authentification, un
abonnement, un mécanisme anti-robot ou des conditions contractuelles.

## Liens de comparaison externes

`src/core/external-valuation.ts` ajoute, sur chaque résultat et chaque BD
sélectionnée, des liens vers la recherche de sites de référence (Bédéthèque,
eBay ventes réussies, Catawiki, GoCollect, Heritage). Ce sont de simples liens
sortants : aucune donnée n'est récupérée et rien n'entre dans l'estimation.

- Choix des sites selon le marché deviné par la langue de la source (français →
  franco-belge, anglais → comics) ; si la langue est inconnue, aucun site n'est
  présenté comme « le plus fiable ».
- Recherche préremplie avec série, tome et titre ; l'ISBN de l'exemplaire est
  utilisé pour eBay quand il est saisi.
- Les adresses de recherche ne sont pas des API documentées et peuvent changer :
  à revérifier en cliquant (dernière mise à jour : 3 décembre 2026).
