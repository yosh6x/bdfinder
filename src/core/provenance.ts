/**
 * Provenance : toute donnée importée conserve son origine (CLAUDE.md §3.4).
 */

/** Distinction vérifié / estimé / manquant (CLAUDE.md §2). */
export type VerificationStatus = "verified" | "estimated" | "missing";

/** Niveau de fiabilité d'une source ou d'une donnée. */
export type Reliability = "high" | "medium" | "low" | "unknown";

export interface Provenance {
  /** Identifiant de la source dans le registre (ex. "wikidata"). */
  sourceId: string;
  /** Nom lisible de la source. */
  sourceName: string;
  /** Identifiant de l'entité chez la source (ex. "Q12345"). */
  externalId: string;
  /** URL d'origine consultable. */
  externalUrl: string;
  /** Date de récupération (ISO 8601). */
  retrievedAt: string;
  /** Date de dernière mise à jour connue chez la source, si fournie. */
  sourceUpdatedAt?: string;
  reliability: Reliability;
  /** Conditions de réutilisation applicables (licence). */
  license: string;
}
