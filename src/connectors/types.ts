import type { Provenance } from "../core/provenance";

/**
 * Interface commune des connecteurs documentaires (CLAUDE.md §3.4).
 * Chaque connecteur est isolé : il ne connaît ni l'interface ni les autres sources.
 */

export type DocumentaryEntityType = "edition" | "work" | "series" | "creator" | "publisher" | "unknown";

/**
 * Résultat documentaire normalisé. Tout champ absent chez la source reste
 * `undefined` : on n'invente jamais une information manquante.
 */
export interface DocumentaryResult {
  entityType: DocumentaryEntityType;
  title: string;
  description?: string;
  /** Série à laquelle appartient le volume, si la source l'indique. */
  series?: string;
  /** Numéro de tome tel que donné par la source (peut être « 12 », « 3a »…). */
  volumeNumber?: string;
  creators?: string[];
  publishers?: string[];
  /** Année de première publication connue de l'œuvre (pas de l'édition). */
  firstPublicationYear?: number;
  isbns?: string[];
  languages?: string[];
  /** Nombre d'éditions déclaré par la source, s'il est fourni. */
  editionCount?: number;
  coverUrl?: string;
  provenance: Provenance;
}

export interface SearchQuery {
  /** Texte libre saisi par l'utilisateur. */
  text: string;
  /** ISBN détecté et nettoyé, le cas échéant. */
  isbn?: string;
}

export interface DocumentaryConnector {
  /** Doit correspondre à un identifiant du registre des sources. */
  readonly sourceId: string;
  /** Délai maximal propre à la source (ms), si elle a besoin de plus que le délai par défaut. */
  readonly timeoutMs?: number;
  search(query: SearchQuery, options?: { signal?: AbortSignal }): Promise<DocumentaryResult[]>;
}

/** Erreur typée d'un connecteur : elle n'interrompt jamais les autres sources. */
export class ConnectorError extends Error {
  constructor(
    readonly sourceId: string,
    message: string,
    override readonly cause?: unknown,
    /** Vrai pour une erreur passagère (réseau, quota, 5xx) qui peut être réessayée. */
    readonly retryable = false,
    /** Délai demandé par la source avant un nouvel essai (en-tête Retry-After), en ms. */
    readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "ConnectorError";
  }
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;
