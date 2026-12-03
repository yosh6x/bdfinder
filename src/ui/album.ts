import type { DocumentaryResult } from "../connectors/types";
import { guessMarket } from "../core/external-valuation";
import { toIsbn13 } from "../lib/normalize";
import { h, safeUrl } from "./dom";
import { renderExternalLinks } from "./external-links";
import { renderSelectToggle } from "./render";
import { routeHref } from "./router";
import type { SelectionStore, StoredItem } from "./selection-store";

const dateFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" });

/**
 * Fiche d'un résultat documentaire (CLAUDE.md §6.3) : identification, faits
 * connus, manques signalés, provenance et liens de cote externes.
 * Les données viennent d'une seule source : rien n'est complété ni fusionné.
 */
export function renderAlbum(
  container: HTMLElement,
  result: DocumentaryResult | undefined,
  stored: StoredItem | undefined,
  selection: SelectionStore,
  backLabel: string,
  loading = false,
): void {
  const back = h("a", { class: "back-link", href: routeHref({ view: "search" }) }, `← ${backLabel}`);

  if (result) {
    container.replaceChildren(back, renderFromResult(result, selection));
  } else if (stored) {
    container.replaceChildren(back, renderFromStored(stored));
  } else if (loading) {
    container.replaceChildren(back, h("p", { class: "muted" }, "Chargement de la fiche…"));
  } else {
    container.replaceChildren(
      back,
      h(
        "div",
        { class: "panel" },
        h("h1", { class: "album-title" }, "Fiche introuvable"),
        h("p", {}, "Cette fiche n'est plus en mémoire. Relancez la recherche pour la retrouver."),
      ),
    );
  }
  container.querySelector("h1")?.focus({ preventScroll: true });
}

function renderFromResult(result: DocumentaryResult, selection: SelectionStore): HTMLElement {
  const p = result.provenance;
  const cover = safeUrl(result.coverUrl);
  const link = safeUrl(p.externalUrl);

  const facts: [string, string | undefined][] = [
    ["Série", result.series],
    ["Tome", result.volumeNumber],
    ["Auteurs", result.creators?.join(", ")],
    ["Éditeurs", result.publishers?.join(", ")],
    ["Première publication", result.firstPublicationYear?.toString()],
    ["Éditions recensées par la source", result.editionCount?.toString()],
    ["ISBN connus", result.isbns?.slice(0, 6).join(", ")],
    ["Langues", result.languages?.join(", ")],
  ];

  return h(
    "article",
    { class: "panel album" },
    h(
      "div",
      { class: "album-head" },
      cover ? h("img", { class: "album-cover", src: cover, alt: `Couverture : ${result.title}` }) : null,
      h(
        "div",
        { class: "album-intro" },
        h("p", { class: "album-kind" }, result.entityType === "series" ? "Série" : "Album"),
        h("h1", { class: "album-title", tabindex: "-1" }, result.title),
        result.description ? h("p", { class: "description" }, result.description) : null,
        result.entityType === "series" ? null : renderSelectToggle(result, selection, "Ajouter à ma sélection"),
      ),
    ),
    h("h2", {}, "Identification"),
    h("p", { class: "muted small" }, `Informations telles que fournies par ${p.sourceName}. « Non renseigné » : la source ne le précise pas.`),
    h(
      "dl",
      { class: "album-facts" },
      ...facts.flatMap(([label, value]) => [
        h("dt", {}, label),
        // Une information absente est dite absente, jamais devinée.
        h("dd", { class: value ? undefined : "missing" }, value ?? "Non renseigné"),
      ]),
    ),
    h("h2", {}, "Valeur"),
    h(
      "p",
      { class: "muted small" },
      "Pour l'estimer, ajoutez la BD à votre sélection puis précisez son édition (ISBN) et son état. Les cotes externes ci-dessous restent à consulter sur leurs sites.",
    ),
    renderExternalLinks(
      { title: result.title, series: result.series, volumeNumber: result.volumeNumber },
      guessMarket(result.languages),
    ),
    h("h2", {}, "Source"),
    h(
      "p",
      { class: "provenance" },
      `${p.sourceName} · ${p.externalId} · récupéré le ${dateFmt.format(new Date(p.retrievedAt))} · licence : ${p.license} · `,
      link ? h("a", { href: link, target: "_blank", rel: "noopener noreferrer" }, "voir la fiche d'origine") : null,
    ),
  );
}

/** Fiche minimale pour une BD de la sélection dont le résultat complet n'est plus en mémoire. */
function renderFromStored(item: StoredItem): HTMLElement {
  const link = safeUrl(item.externalUrl);
  return h(
    "article",
    { class: "panel album" },
    h("p", { class: "album-kind" }, "Album de ma sélection"),
    h("h1", { class: "album-title", tabindex: "-1" }, item.title),
    item.subtitle ? h("p", { class: "description" }, item.subtitle) : null,
    h("p", {}, h("a", { href: routeHref({ view: "selection" }) }, "Voir son estimation dans ma sélection")),
    renderExternalLinks(
      { title: item.title, series: item.series, volumeNumber: item.volumeNumber, isbn: toIsbn13(item.isbn ?? "") ?? undefined },
      item.market,
    ),
    h(
      "p",
      { class: "provenance" },
      `Source : ${item.sourceName} · `,
      link ? h("a", { href: link, target: "_blank", rel: "noopener noreferrer" }, "voir la fiche d'origine") : null,
    ),
  );
}
