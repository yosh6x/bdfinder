import { asRecord, asString } from "../http";

/** Ce que le connecteur lit d'un élément Wikidata (API wbgetentities). */
export interface WikidataEntity {
  id: string;
  label?: string;
  description?: string;
  /** Types directs (P31). */
  types: string[];
  /** Séries (P179), avec le numéro de tome (qualificatif P1545) s'il existe. */
  series: { id: string; ord?: string }[];
  /** Œuvres où apparaît l'élément (P1441), pour remonter d'un personnage à sa série. */
  presentIn: string[];
  /** Année de publication la plus ancienne (P577). */
  year?: number;
}

const QID = /^Q\d+$/;

function claims(entity: Record<string, unknown>, property: string): Record<string, unknown>[] {
  const list = asRecord(entity.claims)?.[property];
  return Array.isArray(list) ? list.flatMap((c) => (asRecord(c) ? [asRecord(c)!] : [])) : [];
}

function mainValue(claim: Record<string, unknown>): unknown {
  return asRecord(asRecord(claim.mainsnak)?.datavalue)?.value;
}

function itemId(value: unknown): string | undefined {
  const id = asString(asRecord(value)?.id);
  return id && QID.test(id) ? id : undefined;
}

function qualifierString(claim: Record<string, unknown>, property: string): string | undefined {
  const list = asRecord(claim.qualifiers)?.[property];
  if (!Array.isArray(list)) return undefined;
  return asString(asRecord(asRecord(list[0])?.datavalue)?.value);
}

/** Année d'une date Wikidata (« +1961-00-00T00:00:00Z », « -0050-… »). */
export function yearOf(time: string | undefined): number | undefined {
  const match = time ? /^([+-]?)0*(\d+)-/.exec(time) : null;
  if (!match) return undefined;
  const year = Number.parseInt(match[2]!, 10) * (match[1] === "-" ? -1 : 1);
  return Number.isFinite(year) ? year : undefined;
}

/** Libellé dans la première langue disponible parmi `languages`. */
function text(entity: Record<string, unknown>, field: "labels" | "descriptions", languages: readonly string[]) {
  const values = asRecord(entity[field]);
  for (const lang of languages) {
    const value = asString(asRecord(values?.[lang])?.value);
    if (value) return value;
  }
  return undefined;
}

/** Lit la réponse de wbgetentities ; un élément manquant ou illisible est ignoré. */
export function parseEntities(data: unknown, languages: readonly string[]): Map<string, WikidataEntity> {
  const result = new Map<string, WikidataEntity>();
  const entities = asRecord(asRecord(data)?.entities);
  for (const raw of Object.values(entities ?? {})) {
    const entity = asRecord(raw);
    const id = asString(entity?.id);
    if (!entity || !id || !QID.test(id) || "missing" in entity) continue;
    const years = claims(entity, "P577")
      .map((c) => yearOf(asString(asRecord(mainValue(c))?.time)))
      .filter((y): y is number => y !== undefined);
    result.set(id, {
      id,
      label: text(entity, "labels", languages),
      description: text(entity, "descriptions", languages),
      types: claims(entity, "P31").flatMap((c) => itemId(mainValue(c)) ?? []),
      series: claims(entity, "P179").flatMap((c) => {
        const sid = itemId(mainValue(c));
        return sid ? [{ id: sid, ord: qualifierString(c, "P1545") }] : [];
      }),
      presentIn: claims(entity, "P1441").flatMap((c) => itemId(mainValue(c)) ?? []),
      year: years.length > 0 ? Math.min(...years) : undefined,
    });
  }
  return result;
}
