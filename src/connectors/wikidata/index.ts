import { getSource } from "../../core/sources";
import { asRecord, asString, fetchJson } from "../http";
import type { DocumentaryConnector, DocumentaryResult, FetchLike, SearchQuery } from "../types";
import { buildFilterQuery } from "./sparql";

const SOURCE_ID = "wikidata";
const API = "https://www.wikidata.org/w/api.php";
const SPARQL = "https://query.wikidata.org/sparql";
const ENTITY_PREFIX = "http://www.wikidata.org/entity/";

/**
 * Connecteur Wikidata, en deux temps :
 *  1. `wbsearchentities` trouve les éléments dont le libellé correspond à la saisie ;
 *  2. une requête SPARQL établit leur type (P31/P279*) et ne garde que les bandes
 *     dessinées et les livres. Un personnage ou une série est remplacé par les
 *     volumes de la série correspondante (voir ./sparql.ts).
 *
 * Le type d'entité vient des propriétés Wikidata, jamais de la description.
 */
export class WikidataConnector implements DocumentaryConnector {
  readonly sourceId = SOURCE_ID;

  constructor(
    private readonly fetchImpl: FetchLike = (input, init) => fetch(input, init),
    private readonly now: () => Date = () => new Date(),
    private readonly language = "fr",
    private readonly searchLimit = 20,
    private readonly resultLimit = 200,
  ) {}

  async search(query: SearchQuery, options: { signal?: AbortSignal } = {}): Promise<DocumentaryResult[]> {
    const hitIds = await this.searchIds(query, options.signal);
    if (hitIds.length === 0) return [];

    const sparql = buildFilterQuery(hitIds, this.language, this.resultLimit);
    const params = new URLSearchParams({ query: sparql, format: "json" });
    const data = asRecord(await fetchJson(this.fetchImpl, SOURCE_ID, `${SPARQL}?${params}`, options.signal));
    const bindings = asRecord(data?.results)?.bindings;
    const rows = (Array.isArray(bindings) ? bindings : []).flatMap((b) => {
      const row = parseRow(b);
      return row ? [row] : [];
    });

    const retrievedAt = this.now().toISOString();
    const source = getSource(SOURCE_ID);
    return orderRows(dedupe(rows, hitIds)).map((row) => ({
      entityType: row.isSeries ? "series" : "work",
      title: row.label,
      description: row.description,
      series: row.isSeries ? undefined : row.seriesLabel,
      volumeNumber: row.isSeries ? undefined : row.ord,
      firstPublicationYear: row.year,
      provenance: {
        sourceId: SOURCE_ID,
        sourceName: source?.name ?? "Wikidata",
        externalId: row.id,
        externalUrl: `https://www.wikidata.org/wiki/${row.id}`,
        retrievedAt,
        reliability: "medium",
        license: source?.license ?? "CC0 1.0",
      },
    }));
  }

  private async searchIds(query: SearchQuery, signal?: AbortSignal): Promise<string[]> {
    const params = new URLSearchParams({
      action: "wbsearchentities",
      search: query.isbn ?? query.text,
      language: this.language,
      uselang: this.language,
      type: "item",
      limit: String(this.searchLimit),
      format: "json",
      origin: "*",
    });
    const data = asRecord(await fetchJson(this.fetchImpl, SOURCE_ID, `${API}?${params}`, signal));
    const items = Array.isArray(data?.search) ? data.search : [];
    return items.flatMap((raw) => {
      const id = asString(asRecord(raw)?.id);
      return id && /^Q\d+$/.test(id) ? [id] : [];
    });
  }
}

interface Row {
  id: string;
  label: string;
  description?: string;
  seriesId?: string;
  seriesLabel?: string;
  ord?: string;
  year?: number;
  isSeries: boolean;
}

function bindingValue(binding: Record<string, unknown>, key: string): string | undefined {
  return asString(asRecord(binding[key])?.value);
}

function entityId(uri: string | undefined): string | undefined {
  return uri?.startsWith(ENTITY_PREFIX) ? uri.slice(ENTITY_PREFIX.length) : undefined;
}

function parseRow(raw: unknown): Row | undefined {
  const b = asRecord(raw);
  if (!b) return undefined;
  const id = entityId(bindingValue(b, "item"));
  const label = bindingValue(b, "itemLabel");
  // Sans libellé, le service renvoie l'identifiant lui-même : on ne l'affiche pas comme un titre.
  if (!id || !label || label === id) return undefined;
  const seriesId = entityId(bindingValue(b, "series"));
  const seriesLabel = bindingValue(b, "seriesLabel");
  const date = bindingValue(b, "date");
  const year = date ? Number.parseInt(date.slice(0, date.startsWith("-") ? 5 : 4), 10) : undefined;
  return {
    id,
    label,
    description: bindingValue(b, "itemDescription"),
    seriesId,
    seriesLabel: seriesLabel && seriesLabel !== seriesId ? seriesLabel : undefined,
    ord: bindingValue(b, "ord"),
    year: year !== undefined && Number.isFinite(year) ? year : undefined,
    isSeries: bindingValue(b, "isSeries") === "true",
  };
}

/** Une ligne par élément : une série l'emporte, puis une ligne avec numéro de tome. */
function dedupe(rows: Row[], hitIds: readonly string[]): Row[] {
  const best = new Map<string, Row>();
  const score = (r: Row) => (r.isSeries ? 4 : 0) + (r.ord ? 2 : 0) + (r.seriesId && hitIds.includes(r.seriesId) ? 1 : 0);
  for (const row of rows) {
    const current = best.get(row.id);
    if (!current || score(row) > score(current)) best.set(row.id, row);
  }
  return [...best.values()];
}

/** Séries d'abord, puis volumes groupés par série et triés par numéro de tome, puis par année. */
function orderRows(rows: Row[]): Row[] {
  const num = (s?: string) => {
    const n = s ? Number.parseFloat(s) : Number.NaN;
    return Number.isFinite(n) ? n : Number.POSITIVE_INFINITY;
  };
  return [...rows].sort(
    (a, b) =>
      Number(b.isSeries) - Number(a.isSeries) ||
      (a.seriesLabel ?? "￿").localeCompare(b.seriesLabel ?? "￿", "fr") ||
      num(a.ord) - num(b.ord) ||
      (a.year ?? Number.POSITIVE_INFINITY) - (b.year ?? Number.POSITIVE_INFINITY) ||
      a.label.localeCompare(b.label, "fr"),
  );
}
