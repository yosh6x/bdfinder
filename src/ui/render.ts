import type { DocumentaryResult } from "../connectors/types";
import { getSource, SOURCES, type SourceStatus } from "../core/sources";
import type { SearchResponse, SourceOutcome } from "../services/search";
import { h, safeUrl } from "./dom";
import { resultKey, type SelectionStore } from "./selection-store";
import { routeHref } from "./router";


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

/** « 1 résultat », « 3 résultats » : évite les « (s) ». */
export function plural(n: number, singular: string, pluralForm = `${singular}s`): string {
  return `${n} ${n > 1 ? pluralForm : singular}`;
}

export function renderResults(container: HTMLElement, response: SearchResponse, selection: SelectionStore): void {
  const total = response.outcomes.reduce((n, o) => n + (o.status === "ok" ? o.results.length : 0), 0);
  const header = h(
    "div",
    { class: "summary" },
    h(
      "p",
      { class: "summary-count" },
      `${plural(total, "résultat")} pour « ${response.query.text} »`,
      response.query.isbn ? ` (ISBN ${response.query.isbn})` : "",
    ),
    h("p", { class: "muted small" }, "Chaque source est affichée séparément, sans fusion des résultats."),
  );
  container.replaceChildren(header, ...response.outcomes.map((o) => renderOutcome(o, selection)));
}

function renderOutcome(outcome: SourceOutcome, selection: SelectionStore): HTMLElement {
  const source = getSource(outcome.sourceId);
  const name = source?.name ?? outcome.sourceId;

  if (outcome.status === "error") {
    return h(
      "section",
      { class: "source-block error" },
      h("h2", {}, name),
      h("p", {}, `Source indisponible : ${outcome.message}. Les autres sources restent affichées.`),
    );
  }
  if (outcome.results.length === 0) {
    return h("section", { class: "source-block" }, h("h2", {}, name), h("p", { class: "muted" }, "Aucun résultat."));
  }
  return h(
    "section",
    { class: "source-block" },
    h("h2", {}, name, h("span", { class: "source-count" }, plural(outcome.results.length, "résultat"))),
    ...groupBySeries(outcome.results).map((g) => renderGroup(g, selection)),
  );
}

interface ResultGroup {
  /** Nom de la série telle que donnée par la source ; absent pour les résultats isolés. */
  series?: string;
  /** Fiche de la série elle-même, si la source l'a renvoyée. */
  seriesResult?: DocumentaryResult;
  items: DocumentaryResult[];
}

/**
 * Regroupe les albums sous leur série, dans l'ordre d'arrivée de la source.
 * Le regroupement se fait sur le nom de série donné par la même source :
 * rien n'est déduit ni fusionné entre sources.
 */
export function groupBySeries(results: readonly DocumentaryResult[]): ResultGroup[] {
  const groups: ResultGroup[] = [];
  const bySeries = new Map<string, ResultGroup>();
  const groupFor = (series: string): ResultGroup => {
    let g = bySeries.get(series);
    if (!g) {
      g = { series, items: [] };
      bySeries.set(series, g);
      groups.push(g);
    }
    return g;
  };
  for (const r of results) {
    if (r.entityType === "series") groupFor(r.title).seriesResult = r;
    else if (r.series) groupFor(r.series).items.push(r);
    else groups.push({ items: [r] });
  }
  return groups;
}

function renderGroup(group: ResultGroup, selection: SelectionStore): HTMLElement {
  const list = h("ul", { class: "result-list" }, ...group.items.map((r) => renderResult(r, selection, group.series !== undefined)));
  if (group.series === undefined) return list;

  const s = group.seriesResult;
  const link = safeUrl(s?.provenance.externalUrl);
  return h(
    "div",
    { class: "series-group" },
    h(
      "div",
      { class: "series-head" },
      h("h3", {}, h("span", { class: "series-kicker" }, "Série"), group.series),
      s?.description ? h("p", { class: "description" }, s.description) : null,
      h(
        "p",
        { class: "muted small" },
        group.items.length ? plural(group.items.length, "album trouvé", "albums trouvés") : "Aucun album de la série dans ces résultats",
        link ? " · " : "",
        link ? h("a", { href: link, target: "_blank", rel: "noopener noreferrer" }, "fiche de la série") : null,
      ),
    ),
    group.items.length ? list : null,
  );
}

function renderResult(result: DocumentaryResult, selection: SelectionStore, inSeries: boolean): HTMLElement {
  const cover = safeUrl(result.coverUrl);
  const href = routeHref({ view: "album", key: resultKey(result) });

  // Ligne de résumé : uniquement les informations connues. Le détail (et les manques) est dans la fiche.
  const meta = [
    inSeries ? undefined : result.series,
    // Dans une série, le numéro de tome est déjà dans la vignette.
    !inSeries && result.volumeNumber ? `Tome ${result.volumeNumber}` : undefined,
    result.firstPublicationYear?.toString(),
    result.creators?.slice(0, 2).join(", "),
    result.publishers?.[0],
  ].filter(Boolean);

  const visual = cover
    ? h("img", { class: "cover", src: cover, alt: "", loading: "lazy" })
    : inSeries && result.volumeNumber
      ? h("div", { class: "cover tome", "aria-hidden": "true" }, h("small", {}, "T."), result.volumeNumber)
      : h("div", { class: "cover placeholder", "aria-hidden": "true" }, "?");

  return h(
    "li",
    { class: "result" },
    h(
      "a",
      { class: "result-link", href },
      visual,
      h(
        "span",
        { class: "result-title" },
        h("h3", {}, result.title),
        meta.length ? h("span", { class: "result-meta" }, meta.join(" · ")) : null,
      ),
    ),
    // Une série regroupe plusieurs albums : on estime un album, pas une série.
    result.entityType === "series" ? null : renderSelectToggle(result, selection),
  );
}

export function renderSelectToggle(result: DocumentaryResult, selection: SelectionStore, label = "Estimer"): HTMLElement {
  const key = resultKey(result);
  const checkbox = h("input", { type: "checkbox", "data-select-key": key, "aria-label": `Estimer « ${result.title} »` });
  checkbox.checked = selection.has(key);
  checkbox.addEventListener("change", () => {
    if (checkbox.checked) selection.add(result);
    else selection.remove(key);
  });
  return h("label", { class: "select-toggle" }, checkbox, h("span", { "aria-hidden": "true" }, label));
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
