/**
 * Liste blanche des types Wikidata retenus par la recherche.
 *
 * Seul le type direct (P31 « nature de l'élément ») est comparé : on ne parcourt
 * pas l'ontologie des sous-classes (P279), qui faisait remonter des intrus
 * (lieux, personnages, jeux vidéo) et alourdissait les requêtes. Un élément dont
 * aucun type n'est dans ces listes n'est jamais affiché.
 */

/** Œuvres imprimées : albums, volumes, livres, éditions. */
export const WORK_TYPES: ReadonlySet<string> = new Set([
  "Q2831984", // album de bande dessinée
  "Q1760610", // comic book
  "Q725377", // roman graphique
  "Q8274", // manga
  "Q571", // livre
  "Q7725634", // œuvre littéraire
  "Q47461344", // œuvre écrite
  "Q3331189", // version, édition ou traduction
]);

/** Séries dont on affiche les volumes (P179 « fait partie de la série »). */
export const SERIES_TYPES: ReadonlySet<string> = new Set([
  "Q14406742", // série de bande dessinée
  "Q21198342", // série de mangas
  "Q277759", // série de livres
  "Q1667921", // suite romanesque
  "Q838795", // bande dessinée en strips
  "Q1004", // bande dessinée
]);

/**
 * Types qui écartent un élément même s'il porte aussi un type retenu
 * (ex. un élément à la fois « œuvre littéraire » et « jeu vidéo »).
 */
export const EXCLUDED_TYPES: ReadonlySet<string> = new Set([
  "Q7889", // jeu vidéo
  "Q11424", // film
  "Q202866", // film d'animation
  "Q5398426", // série télévisée
  "Q581714", // série d'animation
  "Q5", // être humain
  "Q13442814", // article scientifique
]);

export type Kind = "work" | "series" | "other";

/** Classe un élément d'après ses types directs. Sans type connu : « other ». */
export function classify(types: Iterable<string>): Kind {
  const list = [...types];
  if (list.some((t) => EXCLUDED_TYPES.has(t))) return "other";
  if (list.some((t) => SERIES_TYPES.has(t))) return "series";
  if (list.some((t) => WORK_TYPES.has(t))) return "work";
  return "other";
}
