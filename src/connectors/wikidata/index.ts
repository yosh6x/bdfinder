import { getSource } from "../../core/sources";
import { asRecord, asString, delay, fetchJson } from "../http";
import { ConnectorError, type DocumentaryConnector, type DocumentaryResult, type FetchLike, type SearchQuery } from "../types";
import { buildFilterQuery } from "./sparql";

const SOURCE_ID = "wikidata";
const API = "https://www.wikidata.org/w/api.php";
const SPARQL = "https://query.wikidata.org/sparql";
const ENTITY_PREFIX = "http://www.wikidata.org/entity/";

/** Durée de conservation d'une recherche déjà faite. */
const CACHE_TTL_MS = 15 * 60 * 1000;
const CACHE_MAX_ENTRIES = 50;
/** Attente avant l'unique nouvel essai, si la source n'en impose pas. */
const RETRY_DELAY_MS = 2000;
/** Au-delà, on ne patiente pas : l'erreur est affichée. */
const MAX_RETRY_DELAY_MS = 8000;

export interface WikidataOptions {
  language?: string;
  /** Nombre d'éléments demandés à la recherche texte (moins = requête SPARQL plus légère). */
  searchLimit?: number;
  resultLimit?: number;
  retryDelayMs?: number;
}

/**
 * Connecteur Wikidata, en deux temps :
 *  1. `wbsearchentities` trouve les éléments dont le libellé correspond à la saisie ;
 *  2. une requête SPARQL établit leur type (P31/P279*) et ne garde que les bandes
 *     dessinées et les livres. Un personnage ou une série est remplacé par les
 *     volumes de la série correspondante (voir ./sparql.ts).
 *
 * Le type d'entité vient des propriétés Wikidata, jamais de la description.
 *
 * Pour ménager les services Wikidata (CLAUDE.md §16, « respecter les quotas ») :
 *  - les réponses sont gardées en mémoire 15 minutes, et une recherche identique
 *    déjà en cours est partagée au lieu d'être relancée ;
 *  - une seule requête SPARQL à la fois, envoyée en POST (pas de limite de longueur d'URL) ;
 *  - une erreur passagère (réseau, 429, 5xx) est réessayée une seule fois, en
 *    respectant l'en-tête Retry-After.
 */
export class WikidataConnector implements DocumentaryConnector {
  readonly sourceId = SOURCE_ID;
  /** Deux appels successifs et un éventuel nouvel essai : plus que le délai par défaut. */
  readonly timeoutMs = 25_000;

  private readonly language: string;
  private readonly searchLimit: number;
  private readonly resultLimit: number;
  private readonly retryDelayMs: number;
  private readonly cache = new Map<string, { at: number; results: DocumentaryResult[] }>();
  private readonly inFlight = new Map<string, Promise<DocumentaryResult[]>>();
  /** File d'attente : une seule requête SPARQL à la fois. */
  private sparqlQueue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly fetchImpl: FetchLike = (input, init) => fetch(input, init),
    private readonly now: () => Date = () => new Date(),
    options: WikidataOptions = {},
  ) {
    this.language = options.language ?? "fr";
    this.searchLimit = options.searchLimit ?? 12;
    this.resultLimit = options.resultLimit ?? 200;
    this.retryDelayMs = options.retryDelayMs ?? RETRY_DELAY_MS;
  }

  async search(query: SearchQuery, options: { signal?: AbortSignal } = {}): Promise<DocumentaryResult[]> {
    const key = `${this.language}|${(query.isbn ?? query.text).trim().toLocaleLowerCase("fr")}`;
    const cached = this.cache.get(key);
    if (cached && this.now().getTime() - cached.at < CACHE_TTL_MS) return cached.results;

    // Une recherche identique déjà en cours est réutilisée ; l'annulation de
    // l'appelant n'interrompt que son attente, pas la requête partagée.
    let pending = this.inFlight.get(key);
    if (!pending) {
      pending = this.fetchResults(query).finally(() => this.inFlight.delete(key));
      this.inFlight.set(key, pending);
    }
    const results = await abortable(pending, options.signal);
    this.remember(key, results);
    return results;
  }

  private remember(key: string, results: DocumentaryResult[]): void {
    this.cache.delete(key);
    this.cache.set(key, { at: this.now().getTime(), results });
    while (this.cache.size > CACHE_MAX_ENTRIES) {
      const oldest = this.cache.keys().next().value;
      if (oldest === undefined) break;
      this.cache.delete(oldest);
    }
  }

  private async fetchResults(query: SearchQuery): Promise<DocumentaryResult[]> {
    // La requête partagée a son propre délai maximal, indépendant des appelants.
    const signal = AbortSignal.timeout(this.timeoutMs);
    const hitIds = await this.withRetry(() => this.searchIds(query, signal), signal);
    if (hitIds.length === 0) return [];

    const sparql = buildFilterQuery(hitIds, this.language, this.resultLimit);
    const body = new URLSearchParams({ query: sparql, format: "json" });
    const data = asRecord(
      await this.serialized(() =>
        this.withRetry(
          () =>
            fetchJson(this.fetchImpl, SOURCE_ID, SPARQL, signal, {
              method: "POST",
              body,
              accept: "application/sparql-results+json",
            }),
          signal,
        ),
      ),
    );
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

  /** Un seul nouvel essai, et seulement pour une erreur passagère. */
  private async withRetry<T>(call: () => Promise<T>, signal: AbortSignal): Promise<T> {
    try {
      return await call();
    } catch (err) {
      if (!(err instanceof ConnectorError) || !err.retryable) throw err;
      const wait = err.retryAfterMs ?? this.retryDelayMs;
      if (wait > MAX_RETRY_DELAY_MS) throw err;
      await delay(wait, signal);
      return call();
    }
  }

  private serialized<T>(call: () => Promise<T>): Promise<T> {
    const run = this.sparqlQueue.then(call, call);
    this.sparqlQueue = run.catch(() => undefined);
    return run;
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

/** Attend une promesse partagée, en rendant la main dès que le signal est annulé. */
function abortable<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      (err: unknown) => {
        signal.removeEventListener("abort", onAbort);
        reject(err);
      },
    );
  });
}
