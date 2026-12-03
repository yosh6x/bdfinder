# Méthodologie d'estimation (version 0.1.0)

Code : `src/services/valuation/engine.ts`. Tests : `tests/valuation.test.ts`.

## Ventes retenues

Une vente n'est comparable que si **toutes** ces conditions sont réunies :

- même édition (`editionId`) : une réédition n'est jamais comparée à l'originale ;
- vente réalisée (`auction_realized` ou `private_realized`) : annonces actives,
  invendus, estimations de commissaire-priseur et cotes publiées sont exclus ;
- vente vérifiée ;
- même devise que la demande (aucune conversion pour l'instant) ;
- prix connu dans la base demandée : prix adjugé **ou** prix total, jamais mélangés.

Chaque vente écartée est conservée avec la raison de son exclusion.

## Pondération

- Récence : demi-vie de 3 ans (une vente de 3 ans pèse moitié moins).
- État : poids 1 pour le même état, divisé par deux par cran d'écart,
  0,5 si l'état de la vente est inconnu.

## Résultat

- Valeur centrale : médiane pondérée. Fourchette : quartiles pondérés (25 % / 75 %).
- Vente rapide = valeur basse, valeur collectionneur = valeur haute
  (règle provisoire, à affiner avec des données réelles).
- Statistiques brutes : min, max, médiane, moyenne, nombre, dernière vente.
- Valeurs extrêmes signalées par la règle de Tukey (1,5 × IQR), jamais supprimées.

## Niveau de confiance

| Niveau | Règle v0.1 |
| --- | --- |
| INSUFFISANT | moins de 3 ventes comparables : **aucune valeur produite** |
| FAIBLE | 3 ventes ou plus, mais moins de 4 récentes (≤ 2 ans) dans le même état |
| MOYEN | 4 à 7 ventes récentes dans le même état |
| ÉLEVÉ | 8 ventes récentes ou plus dans le même état |

Ces seuils sont un point de départ et devront être calibrés sur un jeu de
ventes réelles vérifiées.
