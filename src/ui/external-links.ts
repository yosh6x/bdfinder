import { externalValuationLinks, type LinkTarget, type Market } from "../core/external-valuation";
import { h } from "./dom";

/**
 * Liens vers les sites de référence. Présentés comme des sources externes :
 * rien de ce qu'ils affichent n'entre dans l'estimation BDFinder.
 */
export function renderExternalLinks(target: LinkTarget, market: Market): HTMLElement {
  const links = externalValuationLinks(target, market);
  return h(
    "div",
    { class: "external-links" },
    h("p", { class: "external-title" }, "Comparer ailleurs ", h("span", { class: "muted" }, "(sites externes, non intégrés à l'estimation)")),
    h(
      "ul",
      {},
      ...links.map((l) =>
        h(
          "li",
          {},
          h(
            "a",
            { href: l.url, target: "_blank", rel: "noopener noreferrer", title: l.site.kind },
            l.site.name,
            h("span", { class: "visually-hidden" }, " (s'ouvre dans un nouvel onglet)"),
          ),
          l.recommended ? h("span", { class: "badge" }, "le plus fiable ici") : null,
          h("span", { class: "muted small" }, ` · ${l.site.kind}`),
        ),
      ),
    ),
  );
}
