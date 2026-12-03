import { parseIsbn } from "../../lib/normalize";
import type { DocumentaryConnector, DocumentaryResult, SearchQuery } from "../../connectors/types";

export type SourceOutcome =
  | { sourceId: string; status: "ok"; results: DocumentaryResult[]; durationMs: number }
  | { sourceId: string; status: "error"; message: string; durationMs: number };

export interface SearchResponse {
  query: SearchQuery;
  outcomes: SourceOutcome[];
}

export function buildQuery(text: string): SearchQuery {
  const trimmed = text.trim();
  const isbn = parseIsbn(trimmed);
  return isbn ? { text: trimmed, isbn } : { text: trimmed };
}

/**
 * Interroge toutes les sources en parallèle. L'échec d'une source n'empêche
 * jamais l'affichage des autres (CLAUDE.md §2 et §16).
 */
export async function searchAll(
  connectors: readonly DocumentaryConnector[],
  text: string,
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<SearchResponse> {
  const query = buildQuery(text);
  const timeoutMs = options.timeoutMs ?? 10_000;

  const outcomes = await Promise.all(
    connectors.map(async (connector): Promise<SourceOutcome> => {
      const started = performance.now();
      const connectorTimeout = connector.timeoutMs ?? timeoutMs;
      const signal = options.signal
        ? AbortSignal.any([options.signal, AbortSignal.timeout(connectorTimeout)])
        : AbortSignal.timeout(connectorTimeout);
      try {
        const results = await connector.search(query, { signal });
        return { sourceId: connector.sourceId, status: "ok", results, durationMs: performance.now() - started };
      } catch (err) {
        const message =
          err instanceof DOMException && err.name === "TimeoutError"
            ? "Délai dépassé"
            : err instanceof Error
              ? err.message
              : "Erreur inconnue";
        return { sourceId: connector.sourceId, status: "error", message, durationMs: performance.now() - started };
      }
    }),
  );

  return { query, outcomes };
}
