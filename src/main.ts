import "./styles.css";
import { OpenLibraryConnector } from "./connectors/openlibrary";
import type { DocumentaryConnector } from "./connectors/types";
import { WikidataConnector } from "./connectors/wikidata";
import { getSource } from "./core/sources";
import { VERIFIED_SALES } from "./data/sales";
import { searchAll } from "./services/search";
import { estimateSelection } from "./services/valuation/selection";
import { h } from "./ui/dom";
import { renderEstimation } from "./ui/estimation";
import { renderLoading, renderResults, renderSourcesTable, syncSelectToggles } from "./ui/render";
import { SelectionStore } from "./ui/selection-store";

const SUGGESTIONS = ["Tintin", "Astérix", "Blake et Mortimer", "Spider-Man", "Batman", "Dragon Ball"];

// Seules les sources AVAILABLE ou LIMITED appelables depuis le navigateur sont branchées.
const connectors: DocumentaryConnector[] = [new WikidataConnector(), new OpenLibraryConnector()].filter((c) => {
  const status = getSource(c.sourceId)?.status;
  return status === "AVAILABLE" || status === "LIMITED";
});

const form = document.querySelector<HTMLFormElement>("#search-form")!;
const input = document.querySelector<HTMLInputElement>("#q")!;
const results = document.querySelector<HTMLElement>("#results")!;
const suggestions = document.querySelector<HTMLElement>("#suggestions")!;
const estimation = document.querySelector<HTMLElement>("#estimation")!;
const selectionBar = document.querySelector<HTMLElement>("#selection-bar")!;

const selection = new SelectionStore();

function refreshEstimation(): void {
  const result = estimateSelection(selection.list(), VERIFIED_SALES, { currency: "EUR" });
  renderEstimation(estimation, selection, result);
  syncSelectToggles(results, selection);
  const n = selection.size;
  selectionBar.hidden = n === 0;
  selectionBar.replaceChildren(
    h("span", {}, `${n} BD sélectionnée(s) · ${result.counts.estimated} estimée(s)`),
    h("a", { href: "#estimation", class: "bar-link" }, "Voir l'estimation"),
  );
}
selection.subscribe(refreshEstimation);
refreshEstimation();

let current: AbortController | null = null;

async function runSearch(text: string): Promise<void> {
  const trimmed = text.trim();
  if (trimmed.length < 2) return;
  current?.abort();
  current = new AbortController();
  const controller = current;

  const url = new URL(window.location.href);
  url.searchParams.set("q", trimmed);
  history.replaceState(null, "", url);

  renderLoading(results, connectors.map((c) => c.sourceId));
  const response = await searchAll(connectors, trimmed, { signal: controller.signal });
  if (controller.signal.aborted) return;
  renderResults(results, response, selection);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  // Ferme le clavier virtuel sur téléphone pour laisser voir les résultats.
  input.blur();
  void runSearch(input.value);
});

suggestions.append(
  h("span", { class: "suggestions-label" }, "Suggestions :"),
  h(
    "div",
    { class: "chips" },
    ...SUGGESTIONS.map((label) => {
      const button = h("button", { type: "button", class: "chip" }, label);
      button.addEventListener("click", () => {
        input.value = label;
        void runSearch(label);
      });
      return button;
    }),
  ),
);

renderSourcesTable(document.querySelector<HTMLElement>("#sources-table")!);

const initial = new URLSearchParams(window.location.search).get("q");
if (initial) {
  input.value = initial;
  void runSearch(initial);
}
