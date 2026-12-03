import { describe, expect, it } from "vitest";
import type { DocumentaryResult } from "../src/connectors/types";
import { groupBySeries, plural } from "../src/ui/render";

const provenance = {
  sourceId: "wikidata",
  sourceName: "Wikidata",
  externalId: "Q1",
  externalUrl: "https://www.wikidata.org/wiki/Q1",
  retrievedAt: "2026-12-03T00:00:00Z",
  reliability: "medium" as const,
  license: "CC0 1.0",
};
const r = (title: string, extra: Partial<DocumentaryResult> = {}): DocumentaryResult => ({
  entityType: "work",
  title,
  provenance: { ...provenance, externalId: title },
  ...extra,
});

describe("groupBySeries", () => {
  it("range les albums sous leur série, dans l'ordre de la source", () => {
    const groups = groupBySeries([
      r("Série A", { entityType: "series" }),
      r("A1", { series: "Série A", volumeNumber: "1" }),
      r("Isolé"),
      r("A2", { series: "Série A", volumeNumber: "2" }),
      r("B1", { series: "Série B" }),
    ]);
    expect(groups.map((g) => [g.series, g.seriesResult?.title, g.items.map((i) => i.title)])).toEqual([
      ["Série A", "Série A", ["A1", "A2"]],
      [undefined, undefined, ["Isolé"]],
      ["Série B", undefined, ["B1"]],
    ]);
  });

  it("garde une série sans album", () => {
    const groups = groupBySeries([r("Série seule", { entityType: "series" })]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.items).toEqual([]);
  });
});

describe("plural", () => {
  it("accorde sans « (s) »", () => {
    expect(plural(1, "résultat")).toBe("1 résultat");
    expect(plural(0, "résultat")).toBe("0 résultat");
    expect(plural(3, "album trouvé", "albums trouvés")).toBe("3 albums trouvés");
  });
});
