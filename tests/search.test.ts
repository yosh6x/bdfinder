import { describe, expect, it } from "vitest";
import type { DocumentaryConnector } from "../src/connectors/types";
import { buildQuery, searchAll } from "../src/services/search";

const ok: DocumentaryConnector = {
  sourceId: "wikidata",
  search: async () => [],
};
const failing: DocumentaryConnector = {
  sourceId: "openlibrary",
  search: async () => {
    throw new Error("panne");
  },
};
const hanging: DocumentaryConnector = {
  sourceId: "gcd",
  search: (_q, { signal } = {}) =>
    new Promise((_, reject) => signal?.addEventListener("abort", () => reject(signal.reason))),
};

describe("searchAll", () => {
  it("une source en panne n'empêche pas les autres", async () => {
    const res = await searchAll([ok, failing], "tintin");
    expect(res.outcomes.map((o) => o.status)).toEqual(["ok", "error"]);
    expect(res.outcomes[1]).toMatchObject({ sourceId: "openlibrary", message: "panne" });
  });

  it("une source trop lente est interrompue", async () => {
    const res = await searchAll([ok, hanging], "tintin", { timeoutMs: 20 });
    expect(res.outcomes[1]).toMatchObject({ status: "error", message: "Délai dépassé" });
  });

  it("respecte le délai propre à une source", async () => {
    const slowButAllowed: DocumentaryConnector = {
      sourceId: "wikidata",
      timeoutMs: 200,
      search: () => new Promise((resolve) => setTimeout(() => resolve([]), 40)),
    };
    const res = await searchAll([slowButAllowed], "tintin", { timeoutMs: 20 });
    expect(res.outcomes[0]?.status).toBe("ok");
  });
});

describe("buildQuery", () => {
  it("détecte un ISBN", () => {
    expect(buildQuery(" 978-2-203-00101-5 ")).toEqual({ text: "978-2-203-00101-5", isbn: "9782203001015" });
    expect(buildQuery("Tintin")).toEqual({ text: "Tintin" });
  });
});
