import { getSource } from "../../core/sources";
import { asRecord, asString, fetchJson } from "../http";
import type { DocumentaryConnector, DocumentaryResult, FetchLike, SearchQuery } from "../types";

const SOURCE_ID = "wikidata";
const API = "https://www.wikidata.org/w/api.php";

/**
 * Connecteur Wikidata (wbsearchentities).
 * Sert d'abord à identifier auteurs, illustrateurs et séries, et à rapprocher
 * les différentes graphies d'un même nom (CLAUDE.md §3.1).
 *
 * Le type d'entité n'est pas déduit de la description : il reste "unknown"
 * tant qu'une requête sur les propriétés (P31…) ne l'a pas établi.
 */
export class WikidataConnector implements DocumentaryConnector {
  readonly sourceId = SOURCE_ID;

  constructor(
    private readonly fetchImpl: FetchLike = (input, init) => fetch(input, init),
    private readonly now: () => Date = () => new Date(),
    private readonly language = "fr",
    private readonly limit = 10,
  ) {}

  async search(query: SearchQuery, options: { signal?: AbortSignal } = {}): Promise<DocumentaryResult[]> {
    const params = new URLSearchParams({
      action: "wbsearchentities",
      search: query.isbn ?? query.text,
      language: this.language,
      uselang: this.language,
      type: "item",
      limit: String(this.limit),
      format: "json",
      origin: "*",
    });

    const data = asRecord(await fetchJson(this.fetchImpl, SOURCE_ID, `${API}?${params}`, options.signal));
    const items = Array.isArray(data?.search) ? data.search : [];
    const retrievedAt = this.now().toISOString();
    const source = getSource(SOURCE_ID);

    return items.flatMap((raw): DocumentaryResult[] => {
      const item = asRecord(raw);
      const id = asString(item?.id);
      const label = asString(item?.label);
      if (!item || !id || !label) return [];
      return [
        {
          entityType: "unknown",
          title: label,
          description: asString(item.description),
          provenance: {
            sourceId: SOURCE_ID,
            sourceName: source?.name ?? "Wikidata",
            externalId: id,
            externalUrl: asString(item.concepturi) ?? `https://www.wikidata.org/wiki/${id}`,
            retrievedAt,
            reliability: "medium",
            license: source?.license ?? "CC0 1.0",
          },
        },
      ];
    });
  }
}
