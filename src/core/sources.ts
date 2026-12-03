/**
 * Registre des sources (CLAUDE.md §5).
 *
 * Les statuts reflètent ce qui est réellement possible depuis un site statique
 * GitHub Pages, sans backend ni clé secrète. Une source qui n'est pas encore
 * étudiée ou autorisée n'est jamais marquée AVAILABLE.
 */

export type SourceStatus =
  | "AVAILABLE"
  | "LIMITED"
  | "PARTNERSHIP_REQUIRED"
  | "MANUAL_ONLY"
  | "DISABLED";

/** Les sources documentaires et de valorisation restent séparées (CLAUDE.md §2). */
export type SourceKind = "documentary" | "valuation";

export type Priority = "TRÈS HAUTE" | "HAUTE" | "MOYENNE" | "COMPLÉMENTAIRE";

export interface SourceDefinition {
  id: string;
  name: string;
  kind: SourceKind;
  website: string;
  apiUrl?: string;
  priority: Priority;
  status: SourceStatus;
  /** Licence ou conditions connues ; "À vérifier" tant que l'étude n'est pas faite. */
  license: string;
  termsUrl?: string;
  /** Pourquoi ce statut, en particulier pour le site statique. */
  note: string;
}

export const SOURCES: readonly SourceDefinition[] = [
  // --- Sources documentaires -------------------------------------------------
  {
    id: "wikidata",
    name: "Wikidata",
    kind: "documentary",
    website: "https://www.wikidata.org/",
    apiUrl: "https://www.wikidata.org/w/api.php",
    priority: "HAUTE",
    status: "AVAILABLE",
    license: "CC0 1.0",
    termsUrl: "https://www.wikidata.org/wiki/Wikidata:Licensing",
    note: "API publique appelable depuis le navigateur (paramètre origin=*).",
  },
  {
    id: "openlibrary",
    name: "Open Library",
    kind: "documentary",
    website: "https://openlibrary.org/",
    apiUrl: "https://openlibrary.org/search.json",
    priority: "MOYENNE",
    status: "LIMITED",
    license: "Métadonnées CC0 ; couvertures : droits variables",
    termsUrl: "https://openlibrary.org/developers/api",
    note: "API publique appelable depuis le navigateur ; usage modéré demandé, pas de volume massif.",
  },
  {
    id: "gcd",
    name: "Grand Comics Database",
    kind: "documentary",
    website: "https://www.comics.org/",
    priority: "TRÈS HAUTE",
    status: "LIMITED",
    license: "CC BY-SA 4.0 (à confirmer par source de données)",
    termsUrl: "https://www.comics.org/",
    note: "API et exports à étudier ; appel direct depuis le navigateur non vérifié (CORS).",
  },
  {
    id: "metron",
    name: "Metron",
    kind: "documentary",
    website: "https://metron.cloud/",
    priority: "HAUTE",
    status: "LIMITED",
    license: "À vérifier",
    note: "API authentifiée : impossible sans backend (la clé serait publique sur GitHub Pages).",
  },
  {
    id: "comicvine",
    name: "Comic Vine",
    kind: "documentary",
    website: "https://comicvine.gamespot.com/",
    priority: "HAUTE",
    status: "LIMITED",
    license: "À vérifier",
    note: "Clé API requise : impossible sans backend.",
  },
  {
    id: "bnf",
    name: "BnF / Gallica",
    kind: "documentary",
    website: "https://gallica.bnf.fr/",
    apiUrl: "https://api.bnf.fr/",
    priority: "HAUTE",
    status: "LIMITED",
    license: "Variable selon le jeu de données (souvent Licence Ouverte)",
    note: "API SRU à étudier ; accès depuis le navigateur non vérifié (CORS).",
  },
  {
    id: "bedetheque",
    name: "BDGest / La Bédéthèque",
    kind: "documentary",
    website: "https://www.bedetheque.com/",
    priority: "TRÈS HAUTE",
    status: "PARTNERSHIP_REQUIRED",
    license: "Non réutilisable sans autorisation",
    note: "Pas d'API publique connue ; aucun scraping. Partenariat à solliciter.",
  },
  {
    id: "mangadex",
    name: "MangaDex",
    kind: "documentary",
    website: "https://mangadex.org/",
    priority: "COMPLÉMENTAIRE",
    status: "DISABLED",
    license: "À vérifier",
    note: "À étudier (phase 6).",
  },
  {
    id: "mangaupdates",
    name: "MangaUpdates",
    kind: "documentary",
    website: "https://www.mangaupdates.com/",
    priority: "COMPLÉMENTAIRE",
    status: "DISABLED",
    license: "À vérifier",
    note: "À étudier (phase 6).",
  },

  // --- Sources de valorisation ----------------------------------------------
  ...(
    [
      ["neo-encheres", "NEO Enchères", "https://neo-encheres.com/", "TRÈS HAUTE"],
      ["drouot", "Drouot", "https://drouot.com/fr/c/27/bandes-dessinees", "TRÈS HAUTE"],
      ["gazette-drouot", "Gazette Drouot", "https://www.gazette-drouot.com/", "COMPLÉMENTAIRE"],
      ["interencheres", "Interencheres", "https://www.interencheres.com/art-decoration/bd-manga-et-comics/", "HAUTE"],
      ["encherespro", "EncheresPro", "https://encherespro.fr/", "COMPLÉMENTAIRE"],
      ["heritage", "Heritage Auctions", "https://comics.ha.com/", "TRÈS HAUTE"],
      ["comiclink", "ComicLink", "https://www.comiclink.com/", "HAUTE"],
      ["comicconnect", "ComicConnect", "https://www.comicconnect.com/", "HAUTE"],
      ["catawiki", "Catawiki", "https://www.catawiki.com/", "MOYENNE"],
      ["mandarake", "Mandarake", "https://www.mandarake.co.jp/", "MOYENNE"],
      ["auctionet", "Auctionet", "https://auctionet.com/", "COMPLÉMENTAIRE"],
      ["comicarttracker", "ComicArtTracker", "https://comicarttracker.com/encheres/resultats", "COMPLÉMENTAIRE"],
    ] as const
  ).map(
    ([id, name, website, priority]): SourceDefinition => ({
      id,
      name,
      kind: "valuation",
      website,
      priority,
      status: "MANUAL_ONLY",
      license: "À vérifier",
      note: "Résultats consultables manuellement ; intégration soumise à étude des conditions ou partenariat. Aucun scraping.",
    }),
  ),
  {
    id: "ebay",
    name: "eBay",
    kind: "valuation",
    website: "https://www.ebay.fr/",
    apiUrl: "https://developer.ebay.com/",
    priority: "HAUTE",
    status: "LIMITED",
    license: "Conditions développeur eBay",
    note: "Clé API requise (backend). Annonces actives ≠ ventes réalisées ; historique soumis à autorisation.",
  },
  ...(
    [
      ["gocollect", "GoCollect", "https://www.gocollect.com/"],
      ["covrprice", "CovrPrice", "https://www.covrprice.com/"],
      ["comicspriceguide", "Comics Price Guide", "https://www.comicspriceguide.com/"],
      ["overstreet", "Overstreet", "https://www.overstreetaccess.com/"],
      ["pricecharting", "PriceCharting", "https://www.pricecharting.com/"],
    ] as const
  ).map(
    ([id, name, website]): SourceDefinition => ({
      id,
      name,
      kind: "valuation",
      website,
      priority: "COMPLÉMENTAIRE",
      status: "MANUAL_ONLY",
      license: "Service payant ou sous abonnement",
      note: "Cote indicative, jamais assimilée à un prix de vente réel.",
    }),
  ),
];

export function getSource(id: string): SourceDefinition | undefined {
  return SOURCES.find((s) => s.id === id);
}
