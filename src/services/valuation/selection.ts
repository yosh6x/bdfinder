import { toIsbn13 } from "../../lib/normalize";
import { estimate } from "./engine";
import type { Condition, ConfidenceLevel, PriceBasis, Sale, Valuation } from "./types";

/**
 * Estimation d'une sélection de BD : une estimation par BD, plus un total.
 *
 * Règles (CLAUDE.md §2 et §7) :
 * - une BD n'est estimée que si son édition est précisément identifiée (ISBN) ;
 * - chaque BD passe par le moteur d'estimation, qui refuse de produire un prix
 *   sous 3 ventes réalisées et vérifiées de la même édition ;
 * - le total n'additionne QUE les BD réellement estimées : une BD non estimée
 *   ne compte jamais pour 0 ni pour un prix imaginé ; le total est alors partiel.
 */

/** Une BD choisie par l'utilisateur dans les résultats. */
export interface SelectedItem {
  /** Clé stable : `<source>:<identifiant externe>`. */
  key: string;
  title: string;
  /** ISBN de l'exemplaire possédé, saisi ou choisi par l'utilisateur. */
  isbn?: string;
  condition?: Condition;
}

export type ItemStatus =
  /** Estimation produite. */
  | "estimated"
  /** Édition identifiée, mais pas assez de ventes comparables. */
  | "insufficient"
  /** Édition non identifiée (pas d'ISBN valide) : aucune estimation possible. */
  | "edition_unknown";

export interface ItemEstimate {
  item: SelectedItem;
  status: ItemStatus;
  /** Identifiant d'édition déduit de l'ISBN, si valide. */
  editionId?: string;
  /** Résultat du moteur, présent dès que l'édition est identifiée. */
  valuation?: Valuation;
  /** Explication lisible du statut. */
  reason: string;
}

export interface Range {
  low: number;
  mid: number;
  high: number;
  quickSale: number;
  collector: number;
}

export interface SelectionEstimate {
  items: ItemEstimate[];
  counts: { selected: number; estimated: number; insufficient: number; editionUnknown: number };
  /** Somme des BD estimées uniquement ; null si aucune ne l'est. */
  total: Range | null;
  /** Vrai seulement si toutes les BD sélectionnées sont estimées. */
  complete: boolean;
  /** Confiance la plus faible parmi les BD estimées ; INSUFFISANT si aucune. */
  totalConfidence: ConfidenceLevel;
  currency: string;
  priceBasis: PriceBasis;
  calculatedAt: string;
  explanation: string[];
}

export interface SelectionOptions {
  currency: string;
  priceBasis?: PriceBasis;
  asOf?: Date;
}

/** Ordre du plus faible au plus fort. */
const CONFIDENCE_ORDER: readonly ConfidenceLevel[] = ["INSUFFISANT", "FAIBLE", "MOYEN", "ÉLEVÉ"];

/** Identifiant d'édition canonique à partir d'un ISBN (10 ou 13). */
export function editionIdFromIsbn(isbn: string | undefined): string | null {
  if (!isbn) return null;
  const isbn13 = toIsbn13(isbn);
  return isbn13 ? `isbn:${isbn13}` : null;
}

export function estimateItem(item: SelectedItem, sales: readonly Sale[], options: SelectionOptions): ItemEstimate {
  const editionId = editionIdFromIsbn(item.isbn);
  if (!editionId) {
    return {
      item,
      status: "edition_unknown",
      reason: item.isbn
        ? "ISBN invalide : l'édition ne peut pas être identifiée."
        : "Édition non précisée : indiquez l'ISBN de votre exemplaire pour l'identifier.",
    };
  }
  const valuation = estimate(sales, {
    editionId,
    currency: options.currency,
    condition: item.condition,
    priceBasis: options.priceBasis,
    asOf: options.asOf,
  });
  if (!valuation.estimate) {
    return {
      item,
      status: "insufficient",
      editionId,
      valuation,
      reason: `${valuation.comparables.length} vente(s) réalisée(s) et vérifiée(s) connue(s) pour cette édition : il en faut au moins 3. Aucune estimation fiable n'est possible.`,
    };
  }
  return { item, status: "estimated", editionId, valuation, reason: `Confiance ${valuation.confidence}.` };
}

export function estimateSelection(
  items: readonly SelectedItem[],
  sales: readonly Sale[],
  options: SelectionOptions,
): SelectionEstimate {
  const asOf = options.asOf ?? new Date();
  const priceBasis = options.priceBasis ?? "hammer";
  const results = items.map((item) => estimateItem(item, sales, { ...options, priceBasis, asOf }));
  const estimated = results.filter((r) => r.status === "estimated");
  const counts = {
    selected: results.length,
    estimated: estimated.length,
    insufficient: results.filter((r) => r.status === "insufficient").length,
    editionUnknown: results.filter((r) => r.status === "edition_unknown").length,
  };

  let total: Range | null = null;
  if (estimated.length > 0) {
    total = { low: 0, mid: 0, high: 0, quickSale: 0, collector: 0 };
    for (const r of estimated) {
      const e = r.valuation!.estimate!;
      total.low += e.low;
      total.mid += e.mid;
      total.high += e.high;
      total.quickSale += e.quickSale;
      total.collector += e.collector;
    }
  }

  const totalConfidence = estimated.reduce<ConfidenceLevel>(
    (weakest, r) =>
      CONFIDENCE_ORDER.indexOf(r.valuation!.confidence) < CONFIDENCE_ORDER.indexOf(weakest) ? r.valuation!.confidence : weakest,
    estimated.length > 0 ? "ÉLEVÉ" : "INSUFFISANT",
  );

  const complete = counts.selected > 0 && counts.estimated === counts.selected;
  const explanation: string[] = [`${counts.estimated} BD estimée(s) sur ${counts.selected} sélectionnée(s).`];
  if (counts.editionUnknown > 0) explanation.push(`${counts.editionUnknown} BD sans édition identifiée.`);
  if (counts.insufficient > 0) explanation.push(`${counts.insufficient} BD avec trop peu de ventes vérifiées.`);
  if (total === null) {
    explanation.push("Aucun total n'est calculé : aucune BD de la sélection n'a pu être estimée.");
  } else {
    if (!complete) {
      explanation.push("Total partiel : les BD non estimées n'y sont pas comptées, ni pour zéro ni pour un prix supposé.");
    }
    explanation.push(
      "Le total additionne les valeurs basses, centrales et hautes de chaque BD estimée.",
      "Sa confiance est celle de la BD estimée la moins fiable.",
    );
  }

  return {
    items: results,
    counts,
    total,
    complete,
    totalConfidence,
    currency: options.currency,
    priceBasis,
    calculatedAt: asOf.toISOString(),
    explanation,
  };
}
