import "./styles.css";
import { OpenLibraryConnector } from "./connectors/openlibrary";
import type { DocumentaryConnector, DocumentaryResult } from "./connectors/types";
import { WikidataConnector } from "./connectors/wikidata";
import { getSource } from "./core/sources";
import { VERIFIED_SALES } from "./data/sales";
import { searchAll } from "./services/search";
import { estimateSelection } from "./services/valuation/selection";
import { renderAlbum } from "./ui/album";
import { h } from "./ui/dom";
import { renderEstimation } from "./ui/estimation";
import { renderLoading, renderResults, renderSourcesTable, syncSelectToggles } from "./ui/render";
import { parseRoute, type Route } from "./ui/router";
import { resultKey, SelectionStore } from "./ui/selection-store";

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
const album = document.querySelector<HTMLElement>("#album")!;
const selectionCount = document.querySelector<HTMLElement>("#selection-count")!;
const views = [...document.querySelectorAll<HTMLElement>("[data-view]")];
const tabs = [...document.querySelectorAll<HTMLAnchorElement>("[data-tab]")];

const selection = new SelectionStore();

/** Résultats de la dernière recherche, pour ouvrir leur fiche sans nouvel appel aux sources. */
const lastResults = new Map<string, DocumentaryResult>();
let lastQuery = "";

function refreshEstimation(): void {
  const result = estimateSelection(selection.list(), VERIFIED_SALES, { currency: "EUR" });
  renderEstimation(estimation, selection, result);
  syncSelectToggles(results, selection);
  syncSelectToggles(album, selection);
  const n = selection.size;
  selectionCount.hidden = n === 0;
  selectionCount.textContent = String(n);
  selectionCount.setAttribute("aria-label", `${n} BD`);
}
selection.subscribe(refreshEstimation);
refreshEstimation();

// ---- Vues ----

let currentRoute: Route | null = null;
/** Recherche en cours, le cas échéant. */
let current: AbortController | null = null;

function showRoute(route: Route): void {
  const previous = currentRoute;
  currentRoute = route;
  for (const view of views) view.hidden = view.dataset.view !== route.view;
  // La fiche album dépend de l'onglet Recherche.
  const activeTab = route.view === "album" ? "search" : route.view;
  for (const tab of tabs) {
    if (tab.dataset.tab === activeTab) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }

  if (route.view === "album") {
    renderAlbum(
      album,
      lastResults.get(route.key),
      selection.get(route.key),
      selection,
      lastQuery ? `Résultats pour « ${lastQuery} »` : "Recherche",
      current !== null,
    );
  }

  // Changement de vue : on repart du haut, sauf en revenant d'une fiche vers les résultats.
  if (!(previous?.view === "album" && route.view === "search")) window.scrollTo(0, 0);
  else window.scrollTo(0, searchScroll);
  if (route.view === "selection" || route.view === "sources") {
    document.querySelector<HTMLElement>(`[data-view="${route.view}"] .view-title`)?.focus({ preventScroll: true });
  }
}

// Position dans les résultats, rétablie au retour d'une fiche.
let searchScroll = 0;
window.addEventListener("hashchange", () => showRoute(parseRoute(location.hash)));
results.addEventListener("click", (event) => {
  if ((event.target as Element).closest(".result-link")) searchScroll = window.scrollY;
});


async function runSearch(text: string): Promise<void> {
  const trimmed = text.trim();
  if (trimmed.length < 2) return;
  current?.abort();
  current = new AbortController();
  const controller = current;

  const url = new URL(window.location.href);
  url.searchParams.set("q", trimmed);
  // Une nouvelle recherche ramène toujours à l'onglet Recherche.
  url.hash = currentRoute?.view === "album" ? location.hash : "";
  history.replaceState(null, "", url);
  if (currentRoute?.view !== "search" && currentRoute?.view !== "album") showRoute({ view: "search" });

  // Une fois la recherche lancée, le grand titre et les suggestions laissent la place aux résultats.
  document.body.classList.add("has-query");
  renderLoading(results, connectors.map((c) => c.sourceId));
  const response = await searchAll(connectors, trimmed, { signal: controller.signal });
  if (controller.signal.aborted) return;
  current = null;

  lastQuery = trimmed;
  lastResults.clear();
  for (const o of response.outcomes) {
    if (o.status === "ok") for (const r of o.results) lastResults.set(resultKey(r), r);
  }
  renderResults(results, response, selection);
  // Fiche ouverte directement par un lien : on l'affiche maintenant que ses données sont là.
  if (currentRoute?.view === "album") showRoute(currentRoute);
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

// La recherche initiale démarre avant le premier affichage, pour qu'une fiche
// ouverte par lien affiche « Chargement… » plutôt que « introuvable ».
const initialRoute = parseRoute(location.hash);
currentRoute = initialRoute;
const initial = new URLSearchParams(window.location.search).get("q");
if (initial) {
  input.value = initial;
  void runSearch(initial);
}
showRoute(initialRoute);

// Enregistre le service worker (site installable comme une application).
// Uniquement sur la version construite : en développement, il gênerait le rechargement.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((error: unknown) => {
      console.warn("Service worker non enregistré :", error);
    });
  });
}
