import type { DocumentaryResult } from "../connectors/types";
import { getSource, SOURCES, type SourceStatus } from "../core/sources";
import type { SearchResponse, SourceOutcome } from "../services/search";
import { h, safeUrl } from "./dom";
import { guessMarket } from "../core/external-valuation";
import { renderExternalLinks } from "./external-links";
import { resultKey, type SelectionStore } from "./selection-store";

const dateFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" });

const STATUS_LABELS: Record<SourceStatus, string> = {
  AVAILABLE: "Disponible",
  LIMITED: "Limitée",
  PARTNERSHIP_REQUIRED: "Partenariat requis",
  MANUAL_ONLY: "Consultation manuelle",
  DISABLED: "Désactivée",
};

export function renderLoading(container: HTMLElement, sourceIds: readonly string[]): void {
  container.replaceChildren(
    h("p", { class: "muted" }, `Recherche en cours dans ${sourceIds.map((id) => getSource(id)?.name ?? id).join(", ")}…`),
  );
}

export function renderResults(container: HTMLElement, response: SearchResponse, selection: SelectionStore): void {
  const total = response.outcomes.reduce((n, o) => n + (o.status === "ok" ? o.results.length : 0), 0);
  const header = h(
    "p",
    { class: "summary" },
    `${total} résultat(s) pour « ${response.query.text} »`,
    response.query.isbn ? ` (ISBN ${response.query.isbn})` : "",
    ". Les résultats de chaque source sont présentés séparément et ne sont pas fusionnés.",
  );
  container.replaceChildren(header, ...response.outcomes.map((o) => renderOutcome(o, selection)));
}

function renderOutcome(outcome: SourceOutcome, selection: SelectionStore): HTMLElement {
  const source = getSource(outcome.sourceId);
  const title = h("h2", {}, source?.name ?? outcome.sourceId);

  if (outcome.status === "error") {
    return h(
      "section",
      { class: "source-block error" },
      title,
      h("p", {}, `Source indisponible : ${outcome.message}. Les autres sources restent affichées.`),
    );
  }
  if (outcome.results.length === 0) {
    return h("section", { class: "source-block" }, title, h("p", { class: "muted" }, "Aucun résultat."));
  }
  return h(
    "section",
    { class: "source-block" },
    title,
    h("ul", { class: "result-list" }, ...outcome.results.map((r) => renderResult(r, selection))),
  );
}

function renderResult(result: DocumentaryResult, selection: SelectionStore): HTMLElement {
  const p = result.provenance;
  const cover = safeUrl(result.coverUrl);
  const link = safeUrl(p.externalUrl);
  const facts: [string, string | undefined][] = [
    // Série et tome ne sont affichés que lorsque la source les fournit.
    ...([["Série", result.series], ["Tome", result.volumeNumber]] as [string, string | undefined][]).filter(([, v]) => v),
    ["Auteurs", result.creators?.join(", ")],
    ["Éditeurs", result.publishers?.join(", ")],
    ["Première publication", result.firstPublicationYear?.toString()],
    ["Éditions recensées par la source", result.editionCount?.toString()],
    ["ISBN", result.isbns?.slice(0, 3).join(", ")],
    ["Langues", result.languages?.join(", ")],
  ];

  return h(
    "li",
    { class: "result" },
    cover
      ? h("img", { class: "cover", src: cover, alt: `Couverture : ${result.title}`, loading: "lazy" })
      : h("div", { class: "cover placeholder", "aria-hidden": "true" }, "?"),
    h(
      "div",
      { class: "result-body" },
      h("h3", {}, result.entityType === "series" ? `Série : ${result.title}` : result.title),
      result.description ? h("p", { class: "description" }, result.description) : null,
      h(
        "dl",
        {},
        ...facts.flatMap(([label, value]) => [
          h("dt", {}, label),
          h("dd", { class: value ? undefined : "missing" }, value ?? "Non renseigné"),
        ]),
      ),
      h(
        "p",
        { class: "provenance" },
        `Source : ${p.sourceName} · ${p.externalId} · récupéré le ${dateFmt.format(new Date(p.retrievedAt))} · licence : ${p.license} · `,
        link ? h("a", { href: link, target: "_blank", rel: "noopener noreferrer" }, "voir la fiche d'origine") : null,
      ),
      renderExternalLinks(
        { title: result.title, series: result.series, volumeNumber: result.volumeNumber },
        guessMarket(result.languages),
      ),
      // Une série regroupe plusieurs albums : on estime un album, pas une série.
      result.entityType === "series" ? null : renderSelectToggle(result, selection),
    ),
  );
}

function renderSelectToggle(result: DocumentaryResult, selection: SelectionStore): HTMLElement {
  const key = resultKey(result);
  const checkbox = h("input", { type: "checkbox", "data-select-key": key });
  checkbox.checked = selection.has(key);
  checkbox.addEventListener("change", () => {
    if (checkbox.checked) selection.add(result);
    else selection.remove(key);
  });
  return h("label", { class: "select-toggle" }, checkbox, "Estimer cette BD");
}

/** Remet les cases à cocher des résultats en accord avec la sélection. */
export function syncSelectToggles(container: HTMLElement, selection: SelectionStore): void {
  for (const box of container.querySelectorAll<HTMLInputElement>("input[data-select-key]")) {
    box.checked = selection.has(box.dataset.selectKey ?? "");
  }
}

export function renderSourcesTable(container: HTMLElement): void {
  // data-label sert à afficher l'intitulé de chaque cellule quand le tableau passe en cartes sur mobile.
  const rows = SOURCES.map((s) =>
    h(
      "tr",
      {},
      h("td", { class: "cell-name" }, h("a", { href: s.website, target: "_blank", rel: "noopener noreferrer" }, s.name)),
      h("td", { "data-label": "Type" }, s.kind === "documentary" ? "Documentaire" : "Valorisation"),
      h("td", { "data-label": "Priorité" }, s.priority),
      h("td", { "data-label": "Statut" }, h("span", { class: `status status-${s.status.toLowerCase()}` }, STATUS_LABELS[s.status])),
      h("td", { class: "muted cell-note" }, s.note),
    ),
  );
  container.replaceChildren(
    h(
      "div",
      { class: "table-scroll" },
      h(
        "table",
        { class: "sources-table" },
        h("thead", {}, h("tr", {}, ...["Source", "Type", "Priorité", "Statut", "Remarque"].map((t) => h("th", {}, t)))),
        h("tbody", {}, ...rows),
      ),
    ),
  );
}
