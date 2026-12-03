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

/** Classes d'œuvres imprimées retenues (recherchées via P31/P279*). */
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

const values = (ids: readonly string[]) => ids.map((id) => `wd:${id}`).join(" ");

const QID = /^Q\d+$/;

/** Construit la requête pour une liste d'identifiants issus de la recherche texte. */
export function buildFilterQuery(hitIds: readonly string[], language: string, limit: number): string {
  const ids = hitIds.filter((id) => QID.test(id));
  if (ids.length === 0) throw new Error("Aucun identifiant Wikidata valide");
  const lang = /^[a-z-]+$/.test(language) ? language : "fr";

  return `SELECT ?item ?itemLabel ?itemDescription ?series ?seriesLabel ?ord ?date ?isSeries WHERE {
  {
    SELECT ?item ?series ?ord ?isSeries (MIN(?d) AS ?date) WHERE {
      VALUES ?hit { ${values(ids)} }
      {
        # Résultat direct : œuvre imprimée qui n'est pas elle-même une série.
        ?hit wdt:P31/wdt:P279* ?workClass .
        VALUES ?workClass { ${values(WORK_CLASSES)} }
        FILTER NOT EXISTS { ?hit wdt:P31/wdt:P279* ?sc0 . VALUES ?sc0 { ${values(SERIES_CLASSES)} } }
        BIND(?hit AS ?item)
        OPTIONAL { ?hit p:P179 ?st0 . ?st0 ps:P179 ?series . OPTIONAL { ?st0 pq:P1545 ?ord } }
      } UNION {
        # Série atteinte depuis le résultat : elle-même, ou via un personnage ou une franchise.
        { BIND(?hit AS ?series) }
        UNION { ?series wdt:P674 ?hit . }
        UNION { ?hit wdt:P1441 ?series . }
        UNION { ?series wdt:P8345 ?hit . }
        ?series wdt:P31/wdt:P279* ?seriesClass .
        VALUES ?seriesClass { ${values(SERIES_CLASSES)} }
        FILTER NOT EXISTS { ?series wdt:P31/wdt:P279* ?bad0 . VALUES ?bad0 { ${values(EXCLUDED_CLASSES)} } }
        {
          BIND(?series AS ?item)
          BIND(true AS ?isSeries)
        } UNION {
          ?item p:P179 ?st . ?st ps:P179 ?series .
          OPTIONAL { ?st pq:P1545 ?ord }
          ?item wdt:P31/wdt:P279* ?volumeClass .
          VALUES ?volumeClass { ${values(WORK_CLASSES)} }
        }
      }
      FILTER NOT EXISTS { ?item wdt:P31/wdt:P279* ?bad . VALUES ?bad { ${values(EXCLUDED_CLASSES)} } }
      OPTIONAL { ?item wdt:P577 ?d }
    }
    GROUP BY ?item ?series ?ord ?isSeries
    LIMIT ${Math.max(1, Math.floor(limit))}
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "${lang},en,mul". }
}`;
}
