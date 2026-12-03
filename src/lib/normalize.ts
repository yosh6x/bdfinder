/**
 * Normalisation tolérante pour la recherche : accents, casse, ponctuation.
 * "Blake & Mortimer" et "blake et mortimer" deviennent comparables.
 */
export function normalizeText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/&/g, " et ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** Reconnaît un ISBN-10 ou ISBN-13 (tirets et espaces tolérés) et le renvoie nettoyé. */
export function parseIsbn(input: string): string | null {
  const compact = input.replace(/[\s-]/g, "").toUpperCase();
  if (/^\d{13}$/.test(compact) && isValidIsbn13(compact)) return compact;
  if (/^\d{9}[\dX]$/.test(compact) && isValidIsbn10(compact)) return compact;
  return null;
}

function isValidIsbn13(isbn: string): boolean {
  let sum = 0;
  for (let i = 0; i < 13; i++) sum += Number(isbn[i]) * (i % 2 === 0 ? 1 : 3);
  return sum % 10 === 0;
}

function isValidIsbn10(isbn: string): boolean {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = isbn[i];
    const value = ch === "X" ? 10 : Number(ch);
    sum += value * (10 - i);
  }
  return sum % 11 === 0;
}

/**
 * Convertit un ISBN valide (10 ou 13) en ISBN-13, forme canonique utilisée
 * pour identifier une édition. Renvoie null si l'ISBN est invalide.
 */
export function toIsbn13(input: string): string | null {
  const isbn = parseIsbn(input);
  if (!isbn) return null;
  if (isbn.length === 13) return isbn;
  const body = `978${isbn.slice(0, 9)}`;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(body[i]) * (i % 2 === 0 ? 1 : 3);
  return `${body}${(10 - (sum % 10)) % 10}`;
}
