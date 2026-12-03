import { describe, expect, it } from "vitest";
import { estimate } from "../src/services/valuation/engine";
import type { Sale } from "../src/services/valuation/types";

// Jeu de données de test synthétique : ces ventes n'existent pas.
const asOf = new Date("2026-12-01T00:00:00Z");
let n = 0;
function sale(overrides: Partial<Sale>): Sale {
  n += 1;
  return {
    id: `test-${n}`,
    editionId: "EO-1",
    sourceId: "test-source",
    sourceUrl: "https://example.org/lot",
    saleDate: "2026-06-01",
    saleType: "auction_realized",
    condition: "tres_bon",
    hammerPrice: 100,
    totalPrice: 125,
    currency: "EUR",
    verificationStatus: "verified",
    ...overrides,
  };
}

describe("moteur d'estimation", () => {
  it("ne produit aucun prix quand les données sont insuffisantes", () => {
    const v = estimate([sale({}), sale({})], { editionId: "EO-1", currency: "EUR", asOf });
    expect(v.confidence).toBe("INSUFFISANT");
    expect(v.estimate).toBeNull();
    expect(v.statistics).toBeNull();
    expect(v.explanation.join(" ")).toContain("aucune estimation fiable");
  });

  it("ne produit aucun prix sans aucune vente", () => {
    const v = estimate([], { editionId: "EO-1", currency: "EUR", asOf });
    expect(v.confidence).toBe("INSUFFISANT");
    expect(v.estimate).toBeNull();
  });

  it("n'utilise jamais une réédition pour estimer l'édition originale", () => {
    const sales = [sale({}), sale({}), sale({ editionId: "REED-1" }), sale({ editionId: "REED-1" })];
    const v = estimate(sales, { editionId: "EO-1", currency: "EUR", asOf });
    expect(v.comparables).toHaveLength(2);
    expect(v.excluded.filter((e) => e.reason === "Édition différente")).toHaveLength(2);
    expect(v.confidence).toBe("INSUFFISANT");
  });

  it("écarte annonces, cotes, ventes non vérifiées et autres devises", () => {
    const sales = [
      sale({ saleType: "listing_active", hammerPrice: 9999 }),
      sale({ saleType: "published_quote" }),
      sale({ saleType: "auctioneer_estimate" }),
      sale({ verificationStatus: "unverified" }),
      sale({ currency: "USD" }),
    ];
    const v = estimate(sales, { editionId: "EO-1", currency: "EUR", asOf });
    expect(v.comparables).toHaveLength(0);
    expect(v.excluded.map((e) => e.reason)).toEqual([
      "Pas une vente réalisée",
      "Pas une vente réalisée",
      "Pas une vente réalisée",
      "Vente non vérifiée",
      "Devise différente (USD)",
    ]);
  });

  it("ne mélange pas prix adjugé et prix total", () => {
    const sales = [sale({ hammerPrice: 100, totalPrice: 130 }), sale({ hammerPrice: 110, totalPrice: 140 }), sale({ hammerPrice: 120, totalPrice: undefined })];
    const hammer = estimate(sales, { editionId: "EO-1", currency: "EUR", asOf, priceBasis: "hammer" });
    const total = estimate(sales, { editionId: "EO-1", currency: "EUR", asOf, priceBasis: "total" });
    expect(hammer.comparables).toHaveLength(3);
    expect(hammer.statistics?.median).toBe(110);
    expect(total.comparables).toHaveLength(2);
    expect(total.excluded[0]?.reason).toBe("Prix total inconnu");
  });

  it("calcule une fourchette et des statistiques", () => {
    const prices = [80, 90, 100, 110, 120];
    const v = estimate(prices.map((p) => sale({ hammerPrice: p })), { editionId: "EO-1", currency: "EUR", asOf });
    expect(v.confidence).toBe("MOYEN");
    expect(v.statistics).toMatchObject({ min: 80, max: 120, median: 100, mean: 100, count: 5 });
    expect(v.estimate).toEqual({ low: 90, mid: 100, high: 110, quickSale: 90, collector: 110 });
    expect(v.sourceIds).toEqual(["test-source"]);
    expect(v.observationPeriod).toEqual({ from: "2026-06-01", to: "2026-06-01" });
  });

  it("donne plus de poids aux ventes récentes", () => {
    const sales = [
      sale({ hammerPrice: 50, saleDate: "2012-01-01" }),
      sale({ hammerPrice: 55, saleDate: "2013-01-01" }),
      sale({ hammerPrice: 200, saleDate: "2026-10-01" }),
      sale({ hammerPrice: 210, saleDate: "2026-11-01" }),
    ];
    const v = estimate(sales, { editionId: "EO-1", currency: "EUR", asOf });
    expect(v.statistics?.median).toBe(127.5);
    expect(v.estimate?.mid).toBe(200);
  });

  it("donne plus de poids à l'état le plus proche", () => {
    const sales = [
      sale({ hammerPrice: 300, condition: "tres_bon" }),
      sale({ hammerPrice: 100, condition: "moyen" }),
      sale({ hammerPrice: 90, condition: "mauvais" }),
    ];
    const v = estimate(sales, { editionId: "EO-1", currency: "EUR", asOf, condition: "tres_bon" });
    expect(v.estimate?.mid).toBe(300);
    expect(v.confidence).toBe("FAIBLE");
  });

  it("signale une vente exceptionnelle sans la supprimer", () => {
    const prices = [100, 102, 98, 101, 99, 2000];
    const v = estimate(prices.map((p) => sale({ hammerPrice: p })), { editionId: "EO-1", currency: "EUR", asOf });
    expect(v.comparables).toHaveLength(6);
    expect(v.comparables.filter((c) => c.outlier).map((c) => c.price)).toEqual([2000]);
    expect(v.statistics?.max).toBe(2000);
  });

  it("atteint la confiance ÉLEVÉ avec de nombreuses ventes récentes comparables", () => {
    const sales = Array.from({ length: 8 }, (_, i) => sale({ hammerPrice: 100 + i, saleDate: `2026-0${i + 1}-15` }));
    const v = estimate(sales, { editionId: "EO-1", currency: "EUR", asOf, condition: "tres_bon" });
    expect(v.confidence).toBe("ÉLEVÉ");
  });

  it("écarte une vente datée dans le futur", () => {
    const v = estimate([sale({ saleDate: "2030-01-01" })], { editionId: "EO-1", currency: "EUR", asOf });
    expect(v.excluded[0]?.reason).toBe("Date de vente dans le futur");
  });
});
