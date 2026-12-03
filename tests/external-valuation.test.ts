import { describe, expect, it } from "vitest";
import { externalValuationLinks, guessMarket, searchText } from "../src/core/external-valuation";

describe("liens d'estimation externes", () => {
  it("devine le marché d'après la langue, sans forcer en cas de doute", () => {
    expect(guessMarket(["fre"])).toBe("franco-belge");
    expect(guessMarket(["eng"])).toBe("comics");
    expect(guessMarket(["fre", "eng"])).toBe("inconnu");
    expect(guessMarket(undefined)).toBe("inconnu");
  });

  it("recommande la Bédéthèque pour le franco-belge et GoCollect pour les comics", () => {
    const fr = externalValuationLinks({ title: "Tintin au Tibet" }, "franco-belge");
    expect(fr[0]?.site.id).toBe("bedetheque");
    expect(fr[0]?.recommended).toBe(true);
    expect(fr.slice(1).every((l) => !l.recommended)).toBe(true);
    expect(externalValuationLinks({ title: "Amazing Spider-Man" }, "comics")[0]?.site.id).toBe("gocollect");
  });

  it("ne recommande aucun site quand le marché est inconnu", () => {
    expect(externalValuationLinks({ title: "X" }, "inconnu").some((l) => l.recommended)).toBe(false);
  });

  it("préremplit la recherche et encode le texte", () => {
    const [bdt, ebay] = externalValuationLinks({ title: "Astérix & Cléopâtre" }, "franco-belge");
    expect(bdt?.url).toBe("https://www.bedetheque.com/search/tout?RechTexte=Ast%C3%A9rix%20%26%20Cl%C3%A9op%C3%A2tre");
    expect(ebay?.url).toContain("LH_Sold=1&LH_Complete=1");
  });

  it("utilise l'ISBN de l'exemplaire là où le site sait le chercher", () => {
    const links = externalValuationLinks({ title: "Tintin au Tibet", isbn: "9782203001015" }, "franco-belge");
    expect(links.find((l) => l.site.id === "ebay-fr-sold")?.url).toContain("_nkw=9782203001015");
    expect(links.find((l) => l.site.id === "bedetheque")?.url).toContain("Tintin");
  });

  it("construit le texte avec série et tome sans répéter la série", () => {
    expect(searchText({ title: "Le Sceptre d'Ottokar", series: "Tintin", volumeNumber: "8" })).toBe("Tintin 8 Le Sceptre d'Ottokar");
    expect(searchText({ title: "Tintin au Tibet", series: "Tintin" })).toBe("Tintin au Tibet");
  });
});
