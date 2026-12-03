import { describe, expect, it } from "vitest";
import { flagOutliers, mean, median, quantile, weightedQuantile } from "../src/services/valuation/stats";

describe("statistiques", () => {
  it("médiane paire et impaire", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });
  it("moyenne", () => {
    expect(mean([10, 20, 30])).toBe(20);
  });
  it("quantiles", () => {
    expect(quantile([1, 2, 3, 4, 5], 0.25)).toBe(2);
    expect(quantile([1, 2, 3, 4, 5], 0.5)).toBe(3);
  });
  it("médiane pondérée favorise les poids forts", () => {
    expect(weightedQuantile([{ value: 100, weight: 1 }, { value: 200, weight: 1 }, { value: 300, weight: 5 }], 0.5)).toBe(300);
    expect(weightedQuantile([{ value: 100, weight: 1 }, { value: 200, weight: 1 }, { value: 300, weight: 1 }], 0.5)).toBe(200);
  });
  it("signale les valeurs extrêmes sans les supprimer", () => {
    const flags = flagOutliers([100, 105, 110, 95, 102, 1000]);
    expect(flags).toEqual([false, false, false, false, false, true]);
  });
  it("ne signale rien sous quatre valeurs", () => {
    expect(flagOutliers([1, 1000, 5])).toEqual([false, false, false]);
  });
  it("refuse une liste vide", () => {
    expect(() => median([])).toThrow();
  });
});
