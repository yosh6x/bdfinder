import { ConnectorError, type FetchLike } from "./types";

/** Récupère du JSON et convertit toute défaillance en ConnectorError. */
export async function fetchJson(
  fetchImpl: FetchLike,
  sourceId: string,
  url: string,
  signal?: AbortSignal,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchImpl(url, { signal, headers: { Accept: "application/json" } });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ConnectorError(sourceId, "Source injoignable (réseau ou CORS)", err);
  }
  if (response.status === 429) {
    throw new ConnectorError(sourceId, "Quota de requêtes atteint, réessayez plus tard");
  }
  if (!response.ok) {
    throw new ConnectorError(sourceId, `Réponse HTTP ${response.status}`);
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
