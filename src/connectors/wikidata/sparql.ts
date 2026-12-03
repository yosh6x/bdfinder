/**
 * Requête SPARQL de filtrage et d'expansion des résultats Wikidata.
 *
 * À partir des éléments trouvés par la recherche texte, elle ne garde que :
 *  - les œuvres imprimées (albums de BD, mangas, livres, éditions) ;
 *  - les séries de BD ou de livres, avec tous leurs volumes (P179 « fait partie
 *    de la série », numéro de tome en qualificatif P1545).
 *
 * Un personnage (ex. « Astérix ») ou une franchise n'est pas affiché : on remonte
 * à la ou aux séries qui le mettent en scène (P674 « personnages », P1441
 * « présent dans l'œuvre », P8345 « franchise »), puis à leurs volumes.
 *
 * Jeux vidéo, films, séries télévisées et personnages sont exclus même
 * s'ils portent aussi une classe « œuvre ».
 */

/** Classes d'œuvres imprimées retenues (P31, plus au plus deux niveaux de P279). */
export const WORK_CLASSES = [
  "Q2831984", // album de bande dessinée
  "Q1760610", // comic book
  "Q725377", // roman graphique
  "Q8274", // manga
  "Q571", // livre
  "Q7725634", // œuvre littéraire
  "Q3331189", // version, édition ou traduction
] as const;

/** Classes de séries dont on remonte les volumes. */
export const SERIES_CLASSES = [
  "Q14406742", // série de bande dessinée
  "Q21198342", // série de mangas
  "Q277759", // série de livres
] as const;

/** Classes jamais affichées, même si l'élément porte aussi une classe retenue. */
export const EXCLUDED_CLASSES = [
  "Q7889", // jeu vidéo
  "Q11424", // film
  "Q5398426", // série télévisée
  "Q95074", // personnage de fiction
  "Q13442814", // article scientifique
] as const;

/**
 * « Est un » limité à deux niveaux de sous-classes : P279* parcourt toute
 * l'ontologie et rend la requête lente au point de faire échouer le service.
 */
const IS_A = "wdt:P31/wdt:P279?/wdt:P279?";

const values = (ids: readonly string[]) => ids.map((id) => `wd:${id}`).join(" ");

const QID = /^Q\d+$/;

/** Construit la requête pour une liste d'identifiants issus de la recherche texte. */
export function buildFilterQuery(hitIds: readonly string[], language: string, limit: number): string {
  const ids = hitIds.filter((id) => QID.test(id));
  if (ids.length === 0) throw new Error("Aucun identifiant Wikidata valide");
  const lang = /^[a-z-]+$/.test(language) ? language : "fr";

  const hits = `VALUES ?hit { ${values(ids)} }`;
  // Série atteinte depuis un résultat : lui-même (chemin de longueur zéro), ou via
  // un personnage (P674 inverse, P1441) ou une franchise (P8345 inverse).
  const toSeries = `?hit (^wdt:P674|wdt:P1441|^wdt:P8345)? ?series .
        ?series ${IS_A} ?seriesClass .
        VALUES ?seriesClass { ${values(SERIES_CLASSES)} }
        FILTER NOT EXISTS { ?series ${IS_A} ?bad0 . VALUES ?bad0 { ${values(EXCLUDED_CLASSES)} } }`;

  // Chaque branche porte son propre VALUES : une variable liée hors d'un groupe
  // n'est pas visible à l'intérieur, et la requête balaierait tout Wikidata.
  return `SELECT ?item ?itemLabel ?itemDescription ?series ?seriesLabel ?ord ?date ?isSeries WHERE {
  {
    SELECT ?item ?series ?ord ?isSeries (MIN(?d) AS ?date) WHERE {
      {
        # Résultat direct : œuvre imprimée qui n'est pas elle-même une série.
        ${hits}
        ?hit ${IS_A} ?workClass .
        VALUES ?workClass { ${values(WORK_CLASSES)} }
        FILTER NOT EXISTS { ?hit ${IS_A} ?sc0 . VALUES ?sc0 { ${values(SERIES_CLASSES)} } }
        OPTIONAL { ?hit p:P179 ?st0 . ?st0 ps:P179 ?series . OPTIONAL { ?st0 pq:P1545 ?ord } }
        BIND(?hit AS ?item)
      } UNION {
        # La série elle-même.
        ${hits}
        ${toSeries}
        BIND(?series AS ?item)
        BIND(true AS ?isSeries)
      } UNION {
        # Les volumes de la série.
        ${hits}
        ${toSeries}
        ?item p:P179 ?st . ?st ps:P179 ?series .
        OPTIONAL { ?st pq:P1545 ?ord }
        ?item ${IS_A} ?volumeClass .
        VALUES ?volumeClass { ${values(WORK_CLASSES)} }
      }
      FILTER NOT EXISTS { ?item ${IS_A} ?bad . VALUES ?bad { ${values(EXCLUDED_CLASSES)} } }
      OPTIONAL { ?item wdt:P577 ?d }
    }
    GROUP BY ?item ?series ?ord ?isSeries
    LIMIT ${Math.max(1, Math.floor(limit))}
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "${lang},en,mul". }
}`;
}
