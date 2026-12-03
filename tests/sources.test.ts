import { describe, expect, it } from "vitest";
import { SOURCES } from "../src/core/sources";

describe("registre des sources", () => {
  it("a des identifiants uniques", () => {
    const ids = SOURCES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("n'active aucune source de valorisation sans étude préalable", () => {
    expect(SOURCES.filter((s) => s.kind === "valuation" && s.status === "AVAILABLE")).toEqual([]);
  });

  it("n'autorise pas La Bédéthèque sans partenariat", () => {
    expect(SOURCES.find((s) => s.id === "bedetheque")?.status).toBe("PARTNERSHIP_REQUIRED");
  });
});
