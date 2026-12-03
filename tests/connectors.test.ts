import { describe, expect, it } from "vitest";
import { OpenLibraryConnector } from "../src/connectors/openlibrary";
import { ConnectorError } from "../src/connectors/types";
import { WikidataConnector } from "../src/connectors/wikidata";
import { FIXED_NOW, fixture, jsonResponse, mockFetch } from "./helpers";

describe("OpenLibraryConnector", () => {
  it("normalise les résultats et conserve la provenance", async () => {
    const fetch = mockFetch(() => jsonResponse(fixture("openlibrary-search.json")));
    const results = await new OpenLibraryConnector(fetch, FIXED_NOW).search({ text: "album" });

    expect(fetch.calls[0]).toContain("https://openlibrary.org/search.json?");
    expect(fetch.calls[0]).toContain("q=album");
    expect(results).toHaveLength(2);
    const [first, second] = results;
    expect(first).toMatchObject({
      entityType: "work",
      title: "Album de test",
      creators: ["Auteur Fictif"],
      firstPublicationYear: 1950,
      editionCount: 4,
      coverUrl: "https://covers.openlibrary.org/b/id/123-M.jpg",
      provenance: {
        sourceId: "openlibrary",
        externalId: "/works/OL_FIXTURE_1W",
        externalUrl: "https://openlibrary.org/works/OL_FIXTURE_1W",
        retrievedAt: "2026-12-01T10:00:00.000Z",
      },
    });
    // Les champs absents restent absents : rien n'est inventé.
    expect(second?.creators).toBeUndefined();
    expect(second?.firstPublicationYear).toBeUndefined();
    expect(second?.coverUrl).toBeUndefined();
  });

  it("interroge par ISBN quand la requête en contient un", async () => {
    const fetch = mockFetch(() => jsonResponse({ docs: [] }));
    await new OpenLibraryConnector(fetch, FIXED_NOW).search({ text: "978-2-203-00101-5", isbn: "9782203001015" });
    expect(fetch.calls[0]).toContain("isbn=9782203001015");
    expect(fetch.calls[0]).not.toContain("q=");
  });

  it("signale un quota dépassé par une ConnectorError", async () => {
    const fetch = mockFetch(() => jsonResponse({}, 429));
    await expect(new OpenLibraryConnector(fetch).search({ text: "x" })).rejects.toThrow(ConnectorError);
  });

  it("tolère une réponse sans liste de documents", async () => {
    const fetch = mockFetch(() => jsonResponse({ unexpected: true }));
    expect(await new OpenLibraryConnector(fetch).search({ text: "x" })).toEqual([]);
  });
});

describe("WikidataConnector", () => {
  it("normalise les résultats sans deviner le type d'entité", async () => {
    const fetch = mockFetch(() => jsonResponse(fixture("wikidata-search.json")));
    const results = await new WikidataConnector(fetch, FIXED_NOW).search({ text: "test" });

    expect(fetch.calls[0]).toContain("origin=*");
    expect(results).toHaveLength(2);
    expect(results[0]).toMatchObject({
      entityType: "unknown",
      title: "Personnage de test",
      description: "personnage de bande dessinée",
      provenance: { sourceId: "wikidata", externalId: "Q_FIXTURE_1", license: "CC0 1.0" },
    });
    expect(results[1]?.description).toBeUndefined();
    expect(results[1]?.provenance.externalUrl).toBe("https://www.wikidata.org/wiki/Q_FIXTURE_2");
  });

  it("transforme une erreur réseau en ConnectorError", async () => {
    const fetch = mockFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    await expect(new WikidataConnector(fetch).search({ text: "x" })).rejects.toThrow("Source injoignable");
  });
});
