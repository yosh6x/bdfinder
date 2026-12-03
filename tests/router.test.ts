import { describe, expect, it } from "vitest";
import { parseRoute, routeHref } from "../src/ui/router";

describe("parseRoute", () => {
  it("renvoie la recherche par défaut", () => {
    expect(parseRoute("")).toEqual({ view: "search" });
    expect(parseRoute("#/")).toEqual({ view: "search" });
    expect(parseRoute("#recherche")).toEqual({ view: "search" });
    expect(parseRoute("#/inconnu")).toEqual({ view: "search" });
  });

  it("comprend les vues et les anciennes ancres", () => {
    expect(parseRoute("#/selection")).toEqual({ view: "selection" });
    expect(parseRoute("#estimation")).toEqual({ view: "selection" });
    expect(parseRoute("#/sources")).toEqual({ view: "sources" });
    expect(parseRoute("#sources")).toEqual({ view: "sources" });
  });

  it("aller-retour d'une fiche album, y compris avec des caractères spéciaux", () => {
    const key = "openlibrary:/works/OL1W";
    expect(parseRoute(routeHref({ view: "album", key }))).toEqual({ view: "album", key });
  });

  it("ignore un fragment d'album mal encodé", () => {
    expect(parseRoute("#/album/%E0%A4%A")).toEqual({ view: "search" });
    expect(parseRoute("#/album/")).toEqual({ view: "search" });
  });
});
