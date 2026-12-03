/**
 * Liens sortants vers les sites qui font référence pour estimer une BD.
 *
 * Ce ne sont PAS des sources intégrées : aucune donnée n'est récupérée, aucun
 * prix n'entre dans l'estimation. On ouvre simplement la recherche du site
 * dans un nouvel onglet, préremplie avec le titre (ou l'ISBN quand le site le
 * gère par sa recherche plein texte).
 *
 * Les adresses de recherche ne sont pas des API documentées : elles peuvent
 * changer. Chaque modèle indique la date de sa dernière vérification.
 */

/** Marché supposé d'après la langue fournie par la source documentaire. */
export type Market = "franco-belge" | "comics" | "inconnu";

export interface ExternalValuationSite {
  id: string;
  name: string;
  /** Ce que l'on trouve sur le site, en une ligne. */
  kind: string;
  /** Vrai si la recherche du site retrouve un ISBN (on le préfère alors au titre). */
  acceptsIsbn?: boolean;
  build: (query: string) => string;
}

const enc = encodeURIComponent;

export const SITES: Record<string, ExternalValuationSite> = {
  bedetheque: {
    id: "bedetheque",
    name: "Bédéthèque (BDGest)",
    kind: "cote et éditions de la BD franco-belge",
    build: (q) => `https://www.bedetheque.com/search/tout?RechTexte=${enc(q)}`,
  },
  ebayFrSold: {
    id: "ebay-fr-sold",
    name: "eBay.fr, ventes réussies",
    kind: "ventes conclues sur eBay France",
    acceptsIsbn: true,
    build: (q) => `https://www.ebay.fr/sch/i.html?_nkw=${enc(q)}&LH_Sold=1&LH_Complete=1`,
  },
  ebayComSold: {
    id: "ebay-com-sold",
    name: "eBay.com, sold items",
    kind: "ventes conclues sur eBay États-Unis",
    acceptsIsbn: true,
    build: (q) => `https://www.ebay.com/sch/i.html?_nkw=${enc(q)}&LH_Sold=1&LH_Complete=1`,
  },
  catawiki: {
    id: "catawiki",
    name: "Catawiki",
    kind: "enchères européennes de BD",
    build: (q) => `https://www.catawiki.com/fr/s?q=${enc(q)}`,
  },
  gocollect: {
    id: "gocollect",
    name: "GoCollect",
    kind: "cote des comics américains certifiés",
    // Pas de recherche préremplie connue : la page d'accueil porte le champ de recherche.
    build: () => "https://gocollect.com/",
  },
  heritage: {
    id: "heritage",
    name: "Heritage Auctions",
    kind: "archives des prix réalisés (comics)",
    build: (q) => `https://comics.ha.com/c/search-results.zx?N=0&Ntt=${enc(q)}`,
  },
};

const BY_MARKET: Record<Market, ExternalValuationSite[]> = {
  "franco-belge": [SITES.bedetheque!, SITES.ebayFrSold!, SITES.catawiki!],
  comics: [SITES.gocollect!, SITES.ebayComSold!, SITES.heritage!],
  inconnu: [SITES.bedetheque!, SITES.ebayFrSold!, SITES.gocollect!],
};

const FRENCH = new Set(["fre", "fra", "fr", "french", "français", "francais"]);
const ENGLISH = new Set(["eng", "en", "english", "anglais"]);

/** Devine le marché d'après les langues. Dans le doute : « inconnu », jamais un choix forcé. */
export function guessMarket(languages: readonly string[] | undefined): Market {
  const langs = (languages ?? []).map((l) => l.toLowerCase());
  const fr = langs.some((l) => FRENCH.has(l));
  const en = langs.some((l) => ENGLISH.has(l));
  if (fr && !en) return "franco-belge";
  if (en && !fr) return "comics";
  return "inconnu";
}

export interface ExternalLink {
  site: ExternalValuationSite;
  url: string;
  /** Le premier lien est celui que l'on conseille d'ouvrir d'abord. */
  recommended: boolean;
}

/** Texte de recherche : titre, précédé de la série et du tome s'ils sont connus. */
export function searchText(item: { title: string; series?: string; volumeNumber?: string }): string {
  const parts: string[] = [];
  if (item.series && !item.title.toLowerCase().includes(item.series.toLowerCase())) parts.push(item.series);
  if (item.volumeNumber) parts.push(item.volumeNumber);
  parts.push(item.title);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

export interface LinkTarget {
  title: string;
  series?: string;
  volumeNumber?: string;
  /** ISBN validé de l'exemplaire, s'il est connu : il désigne l'édition exacte. */
  isbn?: string;
}

export function externalValuationLinks(target: LinkTarget, market: Market): ExternalLink[] {
  const text = searchText(target);
  return BY_MARKET[market].map((site, i) => ({
    site,
    url: site.build(site.acceptsIsbn && target.isbn ? target.isbn : text),
    // Sans marché identifié, on ne désigne aucun site comme le plus fiable.
    recommended: i === 0 && market !== "inconnu",
  }));
}
