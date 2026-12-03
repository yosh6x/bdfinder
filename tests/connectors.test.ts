import { describe, expect, it } from "vitest";
import { OpenLibraryConnector } from "../src/connectors/openlibrary";
import { parseRetryAfter } from "../src/connectors/http";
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
    expect(fetch.calls[1]).toBe("https://query.wikidata.org/sparql");
    expect(fetch.inits[1]?.method).toBe("POST");
    const sparql = (fetch.inits[1]?.body as URLSearchParams).get("query") ?? "";
    expect(sparql).toContain("VALUES ?hit { wd:Q90100 wd:Q90000 }");
    // Pas de P279* : il parcourt toute l'ontologie et fait échouer le service.
    expect(sparql).not.toContain("P279*");
    expect(sparql).not.toContain("Q_INVALIDE");
    // Volumes de série, personnages → séries, et exclusion des jeux vidéo et films.
    expect(sparql).toContain("ps:P179");
    expect(sparql).toContain("^wdt:P674");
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

  const fast = { retryDelayMs: 0 };

  it("transforme une erreur réseau persistante en ConnectorError après un seul nouvel essai", async () => {
    const fetch = mockFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    await expect(new WikidataConnector(fetch, FIXED_NOW, fast).search({ text: "x" })).rejects.toThrow("Source injoignable");
    expect(fetch.calls).toHaveLength(2);
  });

  it("signale une erreur du service SPARQL sans inventer de résultat", async () => {
    const fetch = mockFetch((url) =>
      url.startsWith("https://query.wikidata.org/") ? jsonResponse({}, 500) : jsonResponse(fixture("wikidata-search.json")),
    );
    await expect(new WikidataConnector(fetch, FIXED_NOW, fast).search({ text: "x" })).rejects.toThrow(ConnectorError);
    // 1 recherche texte + 2 essais SPARQL.
    expect(fetch.calls).toHaveLength(3);
  });

  it("réessaie une fois après un 429 puis réussit", async () => {
    let sparqlCalls = 0;
    const fetch = mockFetch((url) => {
      if (!url.startsWith("https://query.wikidata.org/")) return jsonResponse(fixture("wikidata-search.json"));
      sparqlCalls += 1;
      return sparqlCalls === 1
        ? new Response("", { status: 429, headers: { "Retry-After": "0" } })
        : jsonResponse(fixture("wikidata-sparql.json"));
    });
    const results = await new WikidataConnector(fetch, FIXED_NOW, fast).search({ text: "test" });
    expect(results).toHaveLength(4);
    expect(sparqlCalls).toBe(2);
  });

  it("ne réessaie pas une erreur définitive (4xx)", async () => {
    const fetch = mockFetch(() => jsonResponse({}, 400));
    await expect(new WikidataConnector(fetch, FIXED_NOW, fast).search({ text: "x" })).rejects.toThrow("HTTP 400");
    expect(fetch.calls).toHaveLength(1);
  });

  it("n'attend pas un Retry-After trop long", async () => {
    const fetch = mockFetch(() => new Response("", { status: 429, headers: { "Retry-After": "120" } }));
    await expect(new WikidataConnector(fetch, FIXED_NOW, fast).search({ text: "x" })).rejects.toThrow("Quota");
    expect(fetch.calls).toHaveLength(1);
  });

  it("met en cache une recherche réussie, sans tenir compte de la casse", async () => {
    const fetch = mockFetch(respond);
    const connector = new WikidataConnector(fetch, FIXED_NOW, fast);
    const first = await connector.search({ text: "Astérix" });
    const second = await connector.search({ text: " astérix " });
    expect(second).toEqual(first);
    expect(fetch.calls).toHaveLength(2);
  });

  it("ne met pas en cache un échec", async () => {
    let fail = true;
    const fetch = mockFetch((url) => (fail ? jsonResponse({}, 400) : respond(url)));
    const connector = new WikidataConnector(fetch, FIXED_NOW, fast);
    await expect(connector.search({ text: "test" })).rejects.toThrow();
    fail = false;
    expect(await connector.search({ text: "test" })).toHaveLength(4);
  });

  it("partage une recherche identique déjà en cours", async () => {
    const fetch = mockFetch(respond);
    const connector = new WikidataConnector(fetch, FIXED_NOW, fast);
    const [a, b] = await Promise.all([connector.search({ text: "test" }), connector.search({ text: "test" })]);
    expect(a).toEqual(b);
    expect(fetch.calls).toHaveLength(2);
  });
});

describe("parseRetryAfter", () => {
  it("lit les secondes et les dates HTTP", () => {
    expect(parseRetryAfter("3")).toBe(3000);
    expect(parseRetryAfter("Thu, 03 Dec 2026 22:00:10 GMT", Date.parse("2026-12-03T22:00:00Z"))).toBe(10_000);
    expect(parseRetryAfter(null)).toBeUndefined();
    expect(parseRetryAfter("bientôt")).toBeUndefined();
  });
});
