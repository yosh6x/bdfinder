import type { DocumentaryResult } from "../connectors/types";
import { parseIsbn } from "../lib/normalize";
import type { SelectedItem } from "../services/valuation/selection";
import { CONDITIONS, type Condition } from "../services/valuation/types";

/**
 * Sélection de BD à estimer, conservée d'une recherche à l'autre.
 * Mémorisée dans le navigateur quand c'est possible (simple confort :
 * la page fonctionne sans).
 */
export interface StoredItem extends SelectedItem {
  sourceName: string;
  externalUrl?: string;
  /** Détails affichés sous le titre (série, auteurs…). */
  subtitle?: string;
  /** ISBN connus de la source, proposés pour choisir l'édition. Jamais choisis automatiquement. */
  isbnSuggestions: string[];
}

const STORAGE_KEY = "bdfinder.selection.v1";

export function resultKey(result: DocumentaryResult): string {
  return `${result.provenance.sourceId}:${result.provenance.externalId}`;
}

export class SelectionStore {
  private items = new Map<string, StoredItem>();
  private listeners = new Set<() => void>();

  constructor(private readonly storage: Storage | null = safeLocalStorage()) {
    this.load();
  }

  list(): StoredItem[] {
    return [...this.items.values()];
  }

  has(key: string): boolean {
    return this.items.has(key);
  }

  get size(): number {
    return this.items.size;
  }

  add(result: DocumentaryResult): void {
    const key = resultKey(result);
    if (this.items.has(key)) return;
    const subtitle = [
      result.series ? `${result.series}${result.volumeNumber ? `, tome ${result.volumeNumber}` : ""}` : undefined,
      result.creators?.slice(0, 3).join(", "),
      result.firstPublicationYear?.toString(),
    ]
      .filter(Boolean)
      .join(" · ");
    this.items.set(key, {
      key,
      title: result.title,
      sourceName: result.provenance.sourceName,
      externalUrl: result.provenance.externalUrl,
      subtitle: subtitle || undefined,
      isbnSuggestions: [...new Set((result.isbns ?? []).map((i) => parseIsbn(i)).filter((i): i is string => i !== null))],
    });
    this.commit();
  }

  update(key: string, patch: Partial<Pick<StoredItem, "isbn" | "condition">>): void {
    const item = this.items.get(key);
    if (!item) return;
    this.items.set(key, { ...item, ...patch });
    this.commit();
  }

  remove(key: string): void {
    if (this.items.delete(key)) this.commit();
  }

  clear(): void {
    this.items.clear();
    this.commit();
  }

  subscribe(listener: () => void): void {
    this.listeners.add(listener);
  }

  private commit(): void {
    try {
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.list()));
    } catch {
      // Stockage indisponible (navigation privée, quota) : la sélection reste en mémoire.
    }
    for (const listener of this.listeners) listener();
  }

  private load(): void {
    try {
      const raw = this.storage?.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return;
      for (const entry of parsed) {
        if (entry && typeof entry.key === "string" && typeof entry.title === "string") {
          this.items.set(entry.key, {
            key: entry.key,
            title: entry.title,
            sourceName: typeof entry.sourceName === "string" ? entry.sourceName : "",
            externalUrl: typeof entry.externalUrl === "string" ? entry.externalUrl : undefined,
            subtitle: typeof entry.subtitle === "string" ? entry.subtitle : undefined,
            isbn: typeof entry.isbn === "string" ? entry.isbn : undefined,
            condition: CONDITIONS.includes(entry.condition) ? (entry.condition as Condition) : undefined,
            isbnSuggestions: Array.isArray(entry.isbnSuggestions)
              ? entry.isbnSuggestions.filter((i: unknown): i is string => typeof i === "string")
              : [],
          });
        }
      }
    } catch {
      // Données illisibles : on repart d'une sélection vide.
    }
  }
}

function safeLocalStorage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}
