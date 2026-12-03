/**
 * Modèle des ventes et des estimations (CLAUDE.md §4, §7, §8).
 */

/**
 * Nature d'un prix. Seuls les deux premiers types sont des ventes réalisées ;
 * les autres ne sont jamais mélangés au calcul (CLAUDE.md §4).
 */
export type SaleType =
  | "auction_realized" // adjudication effective
  | "private_realized" // vente réalisée entre particuliers / marketplace
  | "listing_active" // annonce en cours
  | "listing_unsold" // annonce terminée sans vente ou retirée
  | "auctioneer_estimate" // estimation publiée par le commissaire-priseur
  | "published_quote"; // cote indicative d'un site spécialisé

export const REALIZED_SALE_TYPES: readonly SaleType[] = ["auction_realized", "private_realized"];

/** États descriptifs (CLAUDE.md §6.4). */
export type Condition =
  | "neuf"
  | "comme_neuf"
  | "tres_bon"
  | "bon"
  | "moyen"
  | "mauvais"
  | "tres_mauvais";

export const CONDITIONS: readonly Condition[] = [
  "neuf",
  "comme_neuf",
  "tres_bon",
  "bon",
  "moyen",
  "mauvais",
  "tres_mauvais",
];

export interface Sale {
  id: string;
  /** Édition précise concernée. Une réédition a un editionId différent de l'originale. */
  editionId: string;
  sourceId: string;
  sourceUrl: string;
  /** Date de la vente (ISO 8601, AAAA-MM-JJ). */
  saleDate: string;
  saleType: SaleType;
  condition?: Condition;
  /** Notes certifiées conservées séparément de l'état descriptif. */
  gradingCompany?: "CGC" | "CBCS";
  gradingScore?: number;
  /** Prix adjugé (marteau). */
  hammerPrice?: number;
  /** Frais acheteur. */
  buyerPremium?: number;
  /** Prix total payé par l'acheteur. */
  totalPrice?: number;
  currency: string;
  verificationStatus: "verified" | "unverified";
}

export type ConfidenceLevel = "ÉLEVÉ" | "MOYEN" | "FAIBLE" | "INSUFFISANT";

/** Base de prix retenue : on ne mélange jamais prix adjugé et prix total. */
export type PriceBasis = "hammer" | "total";

export interface ValuationRequest {
  editionId: string;
  currency: string;
  condition?: Condition;
  priceBasis?: PriceBasis;
  /** Date de calcul ; par défaut maintenant. */
  asOf?: Date;
}

export interface ComparableSale {
  sale: Sale;
  price: number;
  weight: number;
  /** Vente exceptionnelle signalée (non supprimée). */
  outlier: boolean;
}

export interface ExcludedSale {
  sale: Sale;
  reason: string;
}

export interface Statistics {
  min: number;
  max: number;
  median: number;
  mean: number;
  weightedMedian: number;
  count: number;
  lastSaleDate: string;
}

export interface Valuation {
  editionId: string;
  currency: string;
  priceBasis: PriceBasis;
  condition?: Condition;
  calculatedAt: string;
  methodologyVersion: string;
  confidence: ConfidenceLevel;
  /** null lorsque la confiance est INSUFFISANT : aucune valeur n'est produite. */
  estimate: {
    low: number;
    mid: number;
    high: number;
    quickSale: number;
    collector: number;
  } | null;
  statistics: Statistics | null;
  observationPeriod: { from: string; to: string } | null;
  sourceIds: string[];
  comparables: ComparableSale[];
  excluded: ExcludedSale[];
  explanation: string[];
}
