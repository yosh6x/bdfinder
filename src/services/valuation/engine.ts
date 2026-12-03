import { flagOutliers, mean, median, weightedQuantile } from "./stats";
import {
  CONDITIONS,
  REALIZED_SALE_TYPES,
  type ComparableSale,
  type ConfidenceLevel,
  type ExcludedSale,
  type PriceBasis,
  type Sale,
  type Valuation,
  type ValuationRequest,
} from "./types";

export const METHODOLOGY_VERSION = "0.1.0";

/** Demi-vie de la pondération temporelle : une vente de 3 ans pèse moitié moins. */
const HALF_LIFE_DAYS = 3 * 365;
/** En dessous de ce nombre de ventes comparables, aucune estimation n'est produite. */
const MIN_SALES = 3;
const DAY_MS = 86_400_000;

/**
 * Calcule une estimation à partir de ventes réellement réalisées (CLAUDE.md §7).
 *
 * Règles :
 * - seules les ventes de la même édition sont comparables (jamais une réédition) ;
 * - seuls les types de vente réalisée sont retenus ;
 * - une seule devise et une seule base de prix (adjugé OU total) ;
 * - ventes anciennes pondérées à la baisse, écarts d'état pondérés à la baisse ;
 * - valeurs extrêmes signalées, pas supprimées ;
 * - si les données sont insuffisantes, aucune valeur n'est produite.
 */
export function estimate(sales: readonly Sale[], request: ValuationRequest): Valuation {
  const asOf = request.asOf ?? new Date();
  const basis: PriceBasis = request.priceBasis ?? "hammer";
  const excluded: ExcludedSale[] = [];
  const kept: { sale: Sale; price: number; weight: number }[] = [];

  for (const sale of sales) {
    const reason = exclusionReason(sale, request, basis, asOf);
    if (reason) {
      excluded.push({ sale, reason });
      continue;
    }
    const price = priceOf(sale, basis)!;
    kept.push({ sale, price, weight: timeWeight(sale, asOf) * conditionWeight(sale, request) });
  }

  const outlierFlags = flagOutliers(kept.map((k) => k.price));
  const comparables: ComparableSale[] = kept.map((k, i) => ({ ...k, outlier: outlierFlags[i] ?? false }));
  const confidence = confidenceLevel(comparables, request, asOf);
  const explanation: string[] = [
    `${comparables.length} vente(s) comparable(s) retenue(s), ${excluded.length} écartée(s).`,
    `Base de prix : ${basis === "hammer" ? "prix adjugé (hors frais)" : "prix total payé par l'acheteur"}, en ${request.currency}.`,
  ];

  const base = {
    editionId: request.editionId,
    currency: request.currency,
    priceBasis: basis,
    condition: request.condition,
    calculatedAt: asOf.toISOString(),
    methodologyVersion: METHODOLOGY_VERSION,
    confidence,
    sourceIds: [...new Set(comparables.map((c) => c.sale.sourceId))].sort(),
    comparables,
    excluded,
  };

  if (confidence === "INSUFFISANT") {
    explanation.push(
      `Moins de ${MIN_SALES} ventes réalisées et vérifiées pour cette édition : aucune estimation fiable n'est possible.`,
    );
    return { ...base, estimate: null, statistics: null, observationPeriod: null, explanation };
  }

  const prices = comparables.map((c) => c.price);
  const weighted = comparables.map((c) => ({ value: c.price, weight: c.weight }));
  const dates = comparables.map((c) => c.sale.saleDate).sort();
  const low = weightedQuantile(weighted, 0.25);
  const mid = weightedQuantile(weighted, 0.5);
  const high = weightedQuantile(weighted, 0.75);
  const outliers = comparables.filter((c) => c.outlier).length;

  if (outliers > 0) explanation.push(`${outliers} vente(s) exceptionnelle(s) signalée(s), conservée(s) dans le calcul.`);
  explanation.push(
    "Valeur centrale : médiane pondérée (récence et proximité d'état). Fourchette : quartiles pondérés.",
    "Vente rapide = valeur basse ; valeur collectionneur = valeur haute (règle provisoire v0.1).",
    "Cette estimation n'est pas une garantie de prix de revente.",
  );

  return {
    ...base,
    estimate: { low, mid, high, quickSale: low, collector: high },
    statistics: {
      min: Math.min(...prices),
      max: Math.max(...prices),
      median: median(prices),
      mean: mean(prices),
      weightedMedian: mid,
      count: prices.length,
      lastSaleDate: dates[dates.length - 1]!,
    },
    observationPeriod: { from: dates[0]!, to: dates[dates.length - 1]! },
    explanation,
  };
}

function priceOf(sale: Sale, basis: PriceBasis): number | undefined {
  return basis === "hammer" ? sale.hammerPrice : sale.totalPrice;
}

function exclusionReason(sale: Sale, request: ValuationRequest, basis: PriceBasis, asOf: Date): string | null {
  if (sale.editionId !== request.editionId) return "Édition différente";
  if (!REALIZED_SALE_TYPES.includes(sale.saleType)) return "Pas une vente réalisée";
  if (sale.verificationStatus !== "verified") return "Vente non vérifiée";
  if (sale.currency !== request.currency) return `Devise différente (${sale.currency})`;
  const price = priceOf(sale, basis);
  if (price === undefined || !(price > 0)) {
    return basis === "hammer" ? "Prix adjugé inconnu" : "Prix total inconnu";
  }
  const date = Date.parse(sale.saleDate);
  if (Number.isNaN(date)) return "Date de vente invalide";
  if (date > asOf.getTime()) return "Date de vente dans le futur";
  return null;
}

function ageInDays(sale: Sale, asOf: Date): number {
  return Math.max(0, (asOf.getTime() - Date.parse(sale.saleDate)) / DAY_MS);
}

function timeWeight(sale: Sale, asOf: Date): number {
  return Math.pow(0.5, ageInDays(sale, asOf) / HALF_LIFE_DAYS);
}

/** Pondération d'état : 1 pour le même état, divisée par deux par cran d'écart ; 0,5 si inconnu. */
function conditionWeight(sale: Sale, request: ValuationRequest): number {
  if (!request.condition) return 1;
  if (!sale.condition) return 0.5;
  const gap = Math.abs(CONDITIONS.indexOf(sale.condition) - CONDITIONS.indexOf(request.condition));
  return Math.pow(0.5, gap);
}

function confidenceLevel(comparables: readonly ComparableSale[], request: ValuationRequest, asOf: Date): ConfidenceLevel {
  if (comparables.length < MIN_SALES) return "INSUFFISANT";
  const recentSameCondition = comparables.filter(
    (c) =>
      ageInDays(c.sale, asOf) <= 2 * 365 &&
      (!request.condition || c.sale.condition === request.condition),
  ).length;
  if (recentSameCondition >= 8) return "ÉLEVÉ";
  if (recentSameCondition >= 4) return "MOYEN";
  return "FAIBLE";
}
