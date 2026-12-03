import { ConnectorError, type FetchLike } from "./types";

/** Récupère du JSON et convertit toute défaillance en ConnectorError. */
export async function fetchJson(
  fetchImpl: FetchLike,
  sourceId: string,
  url: string,
  signal?: AbortSignal,
  init: { method?: "GET" | "POST"; body?: URLSearchParams; accept?: string } = {},
): Promise<unknown> {
  let response: Response;
  try {
    // Seuls des en-têtes « simples » sont envoyés, pour éviter une requête CORS préalable.
    response = await fetchImpl(url, {
      signal,
      method: init.method ?? "GET",
      body: init.body,
      headers: { Accept: init.accept ?? "application/json" },
    });
  } catch (err) {
    if (isAbort(err)) throw err;
    throw new ConnectorError(sourceId, "Source injoignable (réseau, CORS ou service surchargé)", err, true);
  }
  if (response.status === 429) {
    throw new ConnectorError(
      sourceId,
      "Quota de requêtes atteint, réessayez plus tard",
      undefined,
      true,
      parseRetryAfter(response.headers.get("Retry-After")),
    );
  }
  if (!response.ok) {
    throw new ConnectorError(sourceId, `Réponse HTTP ${response.status}`, undefined, response.status >= 500);
  }
  try {
    return await response.json();
  } catch (err) {
    throw new ConnectorError(sourceId, "Réponse illisible (JSON invalide)", err);
  }
}

export function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

export function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}

export function asStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value.filter((v): v is string => typeof v === "string" && v.trim() !== "");
  return items.length > 0 ? items : undefined;
}

export function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function isAbort(err: unknown): boolean {
  return err instanceof DOMException && (err.name === "AbortError" || err.name === "TimeoutError");
}

/** Convertit un en-tête Retry-After (secondes ou date HTTP) en millisecondes. */
export function parseRetryAfter(value: string | null, now = Date.now()): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const date = Date.parse(value);
  return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}

/** Attend `ms` millisecondes, en s'interrompant si le signal est annulé. */
export function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
