/**
 * Requête SPARQL des volumes d'une ou plusieurs séries.
 *
 * Volontairement simple : aucun chemin de propriété (P279*, ?…), seulement
 * les volumes rattachés par P179 et leurs types directs. Le tri des types se
 * fait ensuite dans le code avec la liste blanche de ./classes.ts.
 */

const QID = /^Q\d+$/;

export function buildVolumesQuery(seriesIds: readonly string[], language: string, limit: number): string {
  const ids = seriesIds.filter((id) => QID.test(id));
  if (ids.length === 0) throw new Error("Aucun identifiant de série valide");
  const lang = /^[a-z-]+$/.test(language) ? language : "fr";
  return `SELECT ?item ?itemLabel ?itemDescription ?series ?ord ?date ?type WHERE {
  VALUES ?series { ${ids.map((id) => `wd:${id}`).join(" ")} }
  ?item p:P179 ?st .
  ?st ps:P179 ?series .
  OPTIONAL { ?st pq:P1545 ?ord }
  ?item wdt:P31 ?type .
  OPTIONAL { ?item wdt:P577 ?date }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "${lang},en,mul". }
}
LIMIT ${Math.max(1, Math.floor(limit))}`;
}
