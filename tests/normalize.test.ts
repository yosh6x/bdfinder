import { describe, expect, it } from "vitest";
import { normalizeText, parseIsbn } from "../src/lib/normalize";

describe("normalizeText", () => {
  it("ignore accents, casse et ponctuation", () => {
    expect(normalizeText("Astérix")).toBe("asterix");
    expect(normalizeText("  SPIDER-MAN ")).toBe("spider man");
    expect(normalizeText("Blake & Mortimer")).toBe(normalizeText("blake et mortimer"));
  });
});

describe("parseIsbn", () => {
  it("reconnaît un ISBN-13 valide avec tirets", () => {
    expect(parseIsbn("978-2-203-00101-5")).toBe("9782203001015");
  });
  it("reconnaît un ISBN-10 avec clé X", () => {
    expect(parseIsbn("0-8044-2957-X")).toBe("080442957X");
  });
  it("refuse une clé de contrôle fausse", () => {
    expect(parseIsbn("9782203001016")).toBeNull();
  });
  it("refuse un texte ordinaire", () => {
    expect(parseIsbn("Tintin au Tibet")).toBeNull();
  });
});
