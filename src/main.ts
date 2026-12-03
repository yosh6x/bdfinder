import "./styles.css";
import { OpenLibraryConnector } from "./connectors/openlibrary";
import type { DocumentaryConnector } from "./connectors/types";
import { WikidataConnector } from "./connectors/wikidata";
import { getSource } from "./core/sources";
import { searchAll } from "./services/search";
import { h } from "./ui/dom";
import { renderLoading, renderResults, renderSourcesTable } from "./ui/render";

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
  renderResults(results, response);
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
