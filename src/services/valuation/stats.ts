/** Fonctions statistiques pures, testées isolément. */

export function median(values: readonly number[]): number {
  if (values.length === 0) throw new Error("median: liste vide");
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
}

export function mean(values: readonly number[]): number {
  if (values.length === 0) throw new Error("mean: liste vide");
  return values.reduce((s, v) => s + v, 0) / values.length;
}

/** Quantile par interpolation linéaire (méthode R-7), q ∈ [0, 1]. */
export function quantile(values: readonly number[], q: number): number {
  if (values.length === 0) throw new Error("quantile: liste vide");
  const sorted = [...values].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (pos - lo);
}

/**
 * Quantile pondéré : plus petite valeur dont le poids cumulé atteint q du poids total.
 * Avec q = 0,5 on obtient la médiane pondérée.
 */
export function weightedQuantile(items: readonly { value: number; weight: number }[], q: number): number {
  const valid = items.filter((i) => i.weight > 0);
  if (valid.length === 0) throw new Error("weightedQuantile: aucun poids positif");
  const sorted = [...valid].sort((a, b) => a.value - b.value);
  const total = sorted.reduce((s, i) => s + i.weight, 0);
  let cumulative = 0;
  for (const item of sorted) {
    cumulative += item.weight;
    if (cumulative >= q * total - 1e-9) return item.value;
  }
  return sorted[sorted.length - 1]!.value;
}

/**
 * Détecte les valeurs extrêmes par la règle de Tukey (1,5 × écart interquartile).
 * Renvoie un booléen par valeur ; rien n'est supprimé.
 */
export function flagOutliers(values: readonly number[]): boolean[] {
  if (values.length < 4) return values.map(() => false);
  const q1 = quantile(values, 0.25);
  const q3 = quantile(values, 0.75);
  const iqr = q3 - q1;
  const lo = q1 - 1.5 * iqr;
  const hi = q3 + 1.5 * iqr;
  return values.map((v) => v < lo || v > hi);
}
