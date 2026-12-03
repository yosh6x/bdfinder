/**
 * Navigation par vues (Recherche, Ma sélection, Sources, fiche album) via le
 * fragment de l'URL. Le site reste statique : pas de serveur à configurer
 * sur GitHub Pages, et le bouton « retour » du téléphone fonctionne.
 */
export type Route =
  | { view: "search" }
  | { view: "selection" }
  | { view: "sources" }
  | { view: "album"; key: string };

export type ViewName = Route["view"];

/** Lit un fragment d'URL (« #/selection », « #/album/… »). Les anciennes ancres restent comprises. */
export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, "");
  if (path === "selection" || path === "estimation") return { view: "selection" };
  if (path === "sources") return { view: "sources" };
  if (path.startsWith("album/")) {
    const raw = path.slice("album/".length);
    try {
      const key = decodeURIComponent(raw);
      if (key) return { view: "album", key };
    } catch {
      // Fragment mal formé : on retombe sur la recherche.
    }
  }
  return { view: "search" };
}

export function routeHref(route: Route): string {
  switch (route.view) {
    case "search":
      return "#/";
    case "selection":
      return "#/selection";
    case "sources":
      return "#/sources";
    case "album":
      return `#/album/${encodeURIComponent(route.key)}`;
  }
}
