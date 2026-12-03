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
  const respond = (url: string) =>
    url.startsWith("https://query.wikidata.org/")
      ? jsonResponse(fixture("wikidata-sparql.json"))
      : jsonResponse(fixture("wikidata-search.json"));

  it("filtre par type via SPARQL en partant des identifiants trouvés", async () => {
    const fetch = mockFetch(respond);
    await new WikidataConnector(fetch, FIXED_NOW).search({ text: "test" });

    expect(fetch.calls).toHaveLength(2);
    expect(fetch.calls[0]).toContain("action=wbsearchentities");
    expect(fetch.calls[0]).toContain("origin=*");
    const sparql = new URL(fetch.calls[1]!).searchParams.get("query") ?? "";
    expect(sparql).toContain("VALUES ?hit { wd:Q90100 wd:Q90000 }");
    expect(sparql).not.toContain("Q_INVALIDE");
    // Volumes de série, personnages → séries, et exclusion des jeux vidéo et films.
    expect(sparql).toContain("ps:P179");
    expect(sparql).toContain("wdt:P674");
    expect(sparql).toContain("wd:Q7889");
    expect(sparql).toContain("wd:Q11424");
  });

  it("renvoie la série puis ses volumes dans l'ordre des tomes, sans doublon", async () => {
    const results = await new WikidataConnector(mockFetch(respond), FIXED_NOW).search({ text: "test" });

    expect(results.map((r) => r.provenance.externalId)).toEqual(["Q90000", "Q90001", "Q90002", "Q90010"]);
    expect(results[0]).toMatchObject({ entityType: "series", title: "Série de test", series: undefined });
    expect(results[1]).toMatchObject({
      entityType: "work",
      title: "Tome un",
      description: "album de bande dessinée",
      series: "Série de test",
      volumeNumber: "1",
      firstPublicationYear: 1961,
      provenance: {
        sourceId: "wikidata",
        externalUrl: "https://www.wikidata.org/wiki/Q90001",
        retrievedAt: "2026-12-01T10:00:00.000Z",
        license: "CC0 1.0",
      },
    });
    // Les champs absents restent absents.
    expect(results[3]?.firstPublicationYear).toBeUndefined();
    expect(results[3]?.description).toBeUndefined();
  });

  it("n'appelle pas SPARQL quand la recherche texte ne trouve rien", async () => {
    const fetch = mockFetch(() => jsonResponse({ search: [] }));
    expect(await new WikidataConnector(fetch).search({ text: "x" })).toEqual([]);
    expect(fetch.calls).toHaveLength(1);
  });

  it("transforme une erreur réseau en ConnectorError", async () => {
    const fetch = mockFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    await expect(new WikidataConnector(fetch).search({ text: "x" })).rejects.toThrow("Source injoignable");
  });

  it("signale une erreur du service SPARQL sans inventer de résultat", async () => {
    const fetch = mockFetch((url) =>
      url.startsWith("https://query.wikidata.org/") ? jsonResponse({}, 500) : jsonResponse(fixture("wikidata-search.json")),
    );
    await expect(new WikidataConnector(fetch).search({ text: "x" })).rejects.toThrow(ConnectorError);
  });
});
