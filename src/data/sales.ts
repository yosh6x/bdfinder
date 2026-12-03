import type { Sale } from "../services/valuation/types";

/**
 * Ventes réalisées et vérifiées utilisées par le moteur d'estimation.
 *
 * VIDE À DESSEIN : aucune source de prix n'est encore intégrée (voir
 * docs/sources.md). On n'ajoute ici que des ventes réelles, avec leur source,
 * leur URL, leur date et leur type. Jamais de donnée fictive (CLAUDE.md §16).
 *
 * Identifiant d'édition : `isbn:<ISBN-13>` (voir editionIdFromIsbn). Une
 * réédition a un autre ISBN, donc un autre identifiant : elle n'est jamais
 * mélangée à l'édition originale.
 */
export const VERIFIED_SALES: readonly Sale[] = [];
