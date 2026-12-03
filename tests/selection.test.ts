import { describe, expect, it } from "vitest";
import { toIsbn13 } from "../src/lib/normalize";
import { editionIdFromIsbn, estimateSelection } from "../src/services/valuation/selection";
import type { Sale } from "../src/services/valuation/types";
import { VERIFIED_SALES } from "../src/data/sales";

// Jeu de données de test synthétique : ces ventes n'existent pas.
const asOf = new Date("2026-12-01T00:00:00Z");
const ISBN_A = "9782203001015"; // ISBN-13 valide
const ISBN_B_10 = "080442957X"; // ISBN-10 valide → 9780804429573
const ISBN_C = "9782070612758";
let n = 0;
function sale(editionId: string, hammerPrice: number, overrides: Partial<Sale> = {}): Sale {
  n += 1;
  return {
    id: `sel-${n}`,
    editionId,
    sourceId: "test-source",
    sourceUrl: "https://example.org/lot",
    saleDate: "2026-06-01",
    saleType: "auction_realized",
    condition: "tres_bon",
    hammerPrice,
    currency: "EUR",
    verificationStatus: "verified",
    ...overrides,
  };
}

const salesA = [80, 90, 100, 110, 120].map((p) => sale(`isbn:${ISBN_A}`, p));
const salesB = [10, 20, 30].map((p) => sale("isbn:9780804429573", p));

describe("identifiant d'édition", () => {
  it("convertit un ISBN-10 en ISBN-13", () => {
    expect(toIsbn13(ISBN_B_10)).toBe("9780804429573");
    expect(toIsbn13("978-2-203-00101-5")).toBe(ISBN_A);
    expect(toIsbn13("1234")).toBeNull();
  });

  it("donne le même identifiant à un ISBN-10 et à son ISBN-13", () => {
    expect(editionIdFromIsbn(ISBN_B_10)).toBe(editionIdFromIsbn("978-0-8044-2957-3"));
    expect(editionIdFromIsbn(undefined)).toBeNull();
  });
});

describe("estimation d'une sélection", () => {
  it("n'estime pas une BD dont l'édition n'est pas précisée", () => {
    const s = estimateSelection([{ key: "w:1", title: "Sans ISBN" }], salesA, { currency: "EUR", asOf });
    expect(s.items[0]?.status).toBe("edition_unknown");
    expect(s.items[0]?.valuation).toBeUndefined();
    expect(s.total).toBeNull();
    expect(s.totalConfidence).toBe("INSUFFISANT");
  });

  it("signale un ISBN invalide", () => {
    const s = estimateSelection([{ key: "w:1", title: "X", isbn: "9782203001016" }], salesA, { currency: "EUR", asOf });
    expect(s.items[0]?.status).toBe("edition_unknown");
    expect(s.items[0]?.reason).toContain("ISBN invalide");
  });

  it("ne produit aucun prix sous 3 ventes, même pour une seule BD", () => {
    const s = estimateSelection([{ key: "w:1", title: "X", isbn: ISBN_C }], [sale(`isbn:${ISBN_C}`, 50)], { currency: "EUR", asOf });
    expect(s.items[0]?.status).toBe("insufficient");
    expect(s.items[0]?.valuation?.estimate).toBeNull();
    expect(s.total).toBeNull();
  });

  it("estime une BD seule", () => {
    const s = estimateSelection([{ key: "w:1", title: "A", isbn: ISBN_A }], salesA, { currency: "EUR", asOf });
    expect(s.items[0]?.status).toBe("estimated");
    expect(s.total).toEqual({ low: 90, mid: 100, high: 110, quickSale: 90, collector: 110 });
    expect(s.complete).toBe(true);
    expect(s.totalConfidence).toBe("MOYEN");
  });

  it("additionne uniquement les BD estimées et prend la confiance la plus faible", () => {
    const items = [
      { key: "w:1", title: "A", isbn: ISBN_A },
      { key: "w:2", title: "B", isbn: ISBN_B_10 },
    ];
    const s = estimateSelection(items, [...salesA, ...salesB], { currency: "EUR", asOf });
    expect(s.counts).toEqual({ selected: 2, estimated: 2, insufficient: 0, editionUnknown: 0 });
    expect(s.total?.mid).toBe(100 + 20);
    expect(s.totalConfidence).toBe("FAIBLE");
    expect(s.complete).toBe(true);
  });

  it("produit un total partiel sans compter les BD non estimées", () => {
    const items = [
      { key: "w:1", title: "A", isbn: ISBN_A },
      { key: "w:2", title: "Sans ISBN" },
      { key: "w:3", title: "Trop peu de ventes", isbn: ISBN_C },
    ];
    const s = estimateSelection(items, [...salesA, sale(`isbn:${ISBN_C}`, 9999)], { currency: "EUR", asOf });
    expect(s.counts).toEqual({ selected: 3, estimated: 1, insufficient: 1, editionUnknown: 1 });
    expect(s.total?.mid).toBe(100);
    expect(s.complete).toBe(false);
    expect(s.explanation.join(" ")).toContain("Total partiel");
  });

  it("ne confond pas réédition et originale (ISBN différents)", () => {
    const s = estimateSelection([{ key: "w:1", title: "Réédition", isbn: ISBN_C }], salesA, { currency: "EUR", asOf });
    expect(s.items[0]?.status).toBe("insufficient");
    expect(s.items[0]?.valuation?.excluded.every((e) => e.reason === "Édition différente")).toBe(true);
  });

  it("transmet l'état de l'exemplaire au moteur", () => {
    const sales = [sale(`isbn:${ISBN_A}`, 300), sale(`isbn:${ISBN_A}`, 100, { condition: "moyen" }), sale(`isbn:${ISBN_A}`, 90, { condition: "mauvais" })];
    const s = estimateSelection([{ key: "w:1", title: "A", isbn: ISBN_A, condition: "tres_bon" }], sales, { currency: "EUR", asOf });
    expect(s.items[0]?.valuation?.condition).toBe("tres_bon");
    expect(s.total?.mid).toBe(300);
  });

  it("sélection vide : ni total ni estimation", () => {
    const s = estimateSelection([], salesA, { currency: "EUR", asOf });
    expect(s.total).toBeNull();
    expect(s.complete).toBe(false);
  });
});

describe("données de production", () => {
  it("ne contient aucune vente fictive tant qu'aucune source de prix n'est intégrée", () => {
    for (const s of VERIFIED_SALES) {
      expect(s.sourceUrl).toMatch(/^https:\/\//);
      expect(s.sourceUrl).not.toContain("example.");
      expect(s.verificationStatus).toBe("verified");
    }
  });
});
