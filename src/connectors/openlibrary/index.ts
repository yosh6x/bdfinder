import { getSource } from "../../core/sources";
import { asNumber, asRecord, asString, asStringArray, fetchJson } from "../http";
import type { DocumentaryConnector, DocumentaryResult, FetchLike, SearchQuery } from "../types";

const SOURCE_ID = "openlibrary";
const BASE = "https://openlibrary.org";
const FIELDS = [
  "key",
  "title",
  "author_name",
  "first_publish_year",
  "publisher",
  "isbn",
  "language",
  "edition_count",
  "cover_i",
].join(",");

/**
 * Connecteur Open Library (API de recherche publique).
 * https://openlibrary.org/dev/docs/api/search
 *
 * Les résultats sont des « œuvres » Open Library : elles regroupent plusieurs
 * éditions, qu'il ne faut pas confondre entre elles.
 */
export class OpenLibraryConnector implements DocumentaryConnector {
  readonly sourceId = SOURCE_ID;

  constructor(
    private readonly fetchImpl: FetchLike = (input, init) => fetch(input, init),
    private readonly now: () => Date = () => new Date(),
    private readonly limit = 10,
  ) {}

  async search(query: SearchQuery, options: { signal?: AbortSignal } = {}): Promise<DocumentaryResult[]> {
    const params = new URLSearchParams({ fields: FIELDS, limit: String(this.limit) });
    if (query.isbn) params.set("isbn", query.isbn);
    else params.set("q", query.text);

    const data = asRecord(await fetchJson(this.fetchImpl, SOURCE_ID, `${BASE}/search.json?${params}`, options.signal));
    const docs = Array.isArray(data?.docs) ? data.docs : [];
    const retrievedAt = this.now().toISOString();
    const source = getSource(SOURCE_ID);

    return docs.flatMap((raw): DocumentaryResult[] => {
      const doc = asRecord(raw);
      const key = asString(doc?.key);
      const title = asString(doc?.title);
      if (!doc || !key || !title) return [];
      const coverId = asNumber(doc.cover_i);
      return [
        {
          entityType: "work",
          title,
          creators: asStringArray(doc.author_name),
          publishers: asStringArray(doc.publisher)?.slice(0, 5),
          firstPublicationYear: asNumber(doc.first_publish_year),
          isbns: asStringArray(doc.isbn)?.slice(0, 10),
          languages: asStringArray(doc.language),
          editionCount: asNumber(doc.edition_count),
          coverUrl: coverId !== undefined ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` : undefined,
          provenance: {
            sourceId: SOURCE_ID,
            sourceName: source?.name ?? "Open Library",
            externalId: key,
            externalUrl: `${BASE}${key}`,
            retrievedAt,
            reliability: "medium",
            license: source?.license ?? "À vérifier",
          },
        },
      ];
    });
  }
}
