import { getSource } from "../core/sources";
import type { ItemEstimate, Range, SelectionEstimate } from "../services/valuation/selection";
import { CONDITIONS, type Condition, type ConfidenceLevel } from "../services/valuation/types";
import { toIsbn13 } from "../lib/normalize";
import { h, safeUrl } from "./dom";
import { renderExternalLinks } from "./external-links";
import type { SelectionStore, StoredItem } from "./selection-store";

/**
 * Panneau « Estimation » : une carte par BD sélectionnée, puis le total.
 * Aucune logique de calcul ici : tout vient de estimateSelection().
 */

export const CONDITION_LABELS: Record<Condition, string> = {
  neuf: "Neuf",
  comme_neuf: "Comme neuf",
  tres_bon: "Très bon état",
  bon: "Bon état",
  moyen: "État moyen",
  mauvais: "Mauvais état",
  tres_mauvais: "Très mauvais état",
};

const dateFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short" });

function money(value: number, currency: string): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
}

function confidenceBadge(level: ConfidenceLevel): HTMLElement {
  const css = { "ÉLEVÉ": "high", MOYEN: "medium", FAIBLE: "low", INSUFFISANT: "none" }[level];
  return h("span", { class: `confidence confidence-${css}` }, `Confiance : ${level}`);
}

function rangeView(range: Range, currency: string): HTMLElement {
  return h(
    "dl",
    { class: "range" },
    h("dt", {}, "Basse"),
    h("dd", {}, money(range.low, currency)),
    h("dt", {}, "Centrale"),
    h("dd", { class: "range-mid" }, money(range.mid, currency)),
    h("dt", {}, "Haute"),
    h("dd", {}, money(range.high, currency)),
    h("dt", {}, "Vente rapide"),
    h("dd", {}, money(range.quickSale, currency)),
    h("dt", {}, "Collectionneur"),
    h("dd", {}, money(range.collector, currency)),
  );
}

export function renderEstimation(
  container: HTMLElement,
  store: SelectionStore,
  selection: SelectionEstimate,
): void {
  const intro = h(
    "p",
    { class: "muted" },
    "Seules les ventes réalisées et vérifiées de la même édition sont utilisées. Sous 3 ventes, aucun prix n'est donné. ",
    "Une estimation n'est jamais une garantie de prix de revente.",
  );

  if (selection.counts.selected === 0) {
    container.replaceChildren(
      h("h1", { class: "view-title", tabindex: "-1" }, "Ma sélection"),
      h(
        "p",
        {},
        "Votre sélection est vide. Touchez « Estimer » sur un ou plusieurs résultats de la ",
        h("a", { href: "#/" }, "recherche"),
        " pour les estimer ici, une par une et au total.",
      ),
      intro,
    );
    return;
  }

  const byKey = new Map(store.list().map((i) => [i.key, i]));
  const cards = selection.items.map((r) => renderItem(r, byKey.get(r.item.key), store, selection.currency));

  const clear = h("button", { type: "button", class: "link-button" }, "Vider la sélection");
  clear.addEventListener("click", () => store.clear());

  container.replaceChildren(
    h("div", { class: "estimation-head" }, h("h1", { class: "view-title", tabindex: "-1" }, `Ma sélection · ${selection.counts.selected} BD`), clear),
    intro,
    h("ol", { class: "selection-list" }, ...cards),
    // Le total n'a de sens qu'à partir de deux BD.
    ...(selection.counts.selected > 1 ? [renderTotal(selection)] : []),
  );
}

function renderItem(result: ItemEstimate, stored: StoredItem | undefined, store: SelectionStore, currency: string): HTMLElement {
  const { item } = result;
  const id = item.key.replace(/[^a-zA-Z0-9_-]/g, "_");

  // Choix de l'édition : l'utilisateur saisit ou choisit l'ISBN de son exemplaire.
  const listId = `isbns-${id}`;
  const isbnInput = h("input", {
    id: `isbn-${id}`,
    type: "text",
    inputmode: "numeric",
    autocomplete: "off",
    placeholder: "ISBN de votre exemplaire",
    list: stored?.isbnSuggestions.length ? listId : undefined,
  });
  isbnInput.value = item.isbn ?? "";
  isbnInput.addEventListener("change", () => store.update(item.key, { isbn: isbnInput.value.trim() || undefined }));
  const datalist = stored?.isbnSuggestions.length
    ? h("datalist", { id: listId }, ...stored.isbnSuggestions.map((i) => h("option", { value: i })))
    : null;

  const conditionSelect = h(
    "select",
    { id: `cond-${id}` },
    h("option", { value: "" }, "État non précisé"),
    ...CONDITIONS.map((c) => h("option", { value: c }, CONDITION_LABELS[c])),
  );
  conditionSelect.value = item.condition ?? "";
  conditionSelect.addEventListener("change", () =>
    store.update(item.key, { condition: (conditionSelect.value || undefined) as Condition | undefined }),
  );

  const remove = h("button", { type: "button", class: "link-button", "aria-label": `Retirer ${item.title}` }, "Retirer");
  remove.addEventListener("click", () => store.remove(item.key));

  const link = safeUrl(stored?.externalUrl);
  const suggestionsHint = stored?.isbnSuggestions.length
    ? `${stored.isbnSuggestions.length} ISBN connu(s) de la source pour cette œuvre : choisissez celui de votre exemplaire, il n'est jamais choisi à votre place.`
    : "La source ne donne aucun ISBN : saisissez celui de votre exemplaire (inscrit au dos ou sur la page de copyright).";

  let outcome: HTMLElement;
  if (result.status === "estimated") {
    const v = result.valuation!;
    outcome = h(
      "div",
      { class: "outcome estimated" },
      confidenceBadge(v.confidence),
      rangeView(v.estimate!, currency),
      h(
        "p",
        { class: "muted small" },
        `${v.statistics!.count} vente(s) comparable(s) du ${v.observationPeriod!.from} au ${v.observationPeriod!.to} · sources : ${v.sourceIds.map((s) => getSource(s)?.name ?? s).join(", ")}.`,
      ),
    );
  } else {
    outcome = h(
      "div",
      { class: `outcome ${result.status === "insufficient" ? "insufficient" : "unknown"}` },
      result.status === "insufficient" ? confidenceBadge("INSUFFISANT") : h("span", { class: "confidence confidence-none" }, "Édition non identifiée"),
      h("p", {}, "Pas d'estimation. ", result.reason),
    );
  }

  return h(
    "li",
    { class: "selection-item" },
    h(
      "div",
      { class: "selection-title" },
      h("div", {}, h("strong", {}, item.title), stored?.subtitle ? h("div", { class: "muted small" }, stored.subtitle) : null),
      remove,
    ),
    h(
      "div",
      { class: "selection-fields" },
      h("label", { for: `isbn-${id}` }, "Édition (ISBN)"),
      isbnInput,
      datalist,
      h("label", { for: `cond-${id}` }, "État"),
      conditionSelect,
    ),
    h("p", { class: "muted small" }, suggestionsHint),
    outcome,
    renderExternalLinks(
      { title: item.title, series: stored?.series, volumeNumber: stored?.volumeNumber, isbn: toIsbn13(item.isbn ?? "") ?? undefined },
      stored?.market ?? "inconnu",
    ),
    h(
      "p",
      { class: "provenance" },
      `Fiche documentaire : ${stored?.sourceName ?? ""} · `,
      link ? h("a", { href: link, target: "_blank", rel: "noopener noreferrer" }, "voir la fiche d'origine") : null,
    ),
  );
}

function renderTotal(s: SelectionEstimate): HTMLElement {
  const { counts } = s;
  const notEstimated = counts.selected - counts.estimated;
  const tally = h(
    "p",
    { class: "tally" },
    h("strong", {}, `${counts.estimated} BD estimée(s)`),
    ` sur ${counts.selected}`,
    notEstimated > 0 ? ` · ${notEstimated} non estimée(s)` : "",
    counts.editionUnknown > 0 ? ` (dont ${counts.editionUnknown} sans édition identifiée)` : "",
    ".",
  );

  const body: (HTMLElement | null)[] = [];
  if (s.total) {
    body.push(
      h(
        "p",
        { class: s.complete ? "total-status" : "total-status partial" },
        s.complete ? "Total complet." : `Total partiel : ${notEstimated} BD non comptée(s), ni pour zéro ni pour un prix supposé.`,
      ),
      confidenceBadge(s.totalConfidence),
      rangeView(s.total, s.currency),
    );
  } else {
    body.push(h("p", { class: "total-status partial" }, "Aucun total : aucune BD de la sélection n'a pu être estimée."));
  }

  return h(
    "section",
    { class: "selection-total", "aria-live": "polite" },
    h("h3", {}, "Total de la sélection"),
    tally,
    ...body,
    h(
      "p",
      { class: "muted small" },
      `Calculé le ${dateFmt.format(new Date(s.calculatedAt))} · base : ${s.priceBasis === "hammer" ? "prix adjugé hors frais" : "prix total payé"}, en ${s.currency}. `,
      s.total ? "Le total additionne les valeurs de chaque BD estimée ; sa confiance est celle de la moins fiable." : "",
    ),
  );
}
