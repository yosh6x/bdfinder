import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { FetchLike } from "../src/connectors/types";

export function fixture(name: string): unknown {
  return JSON.parse(readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url)), "utf8"));
}

/** Faux fetch : enregistre les URL appelées et renvoie la réponse prévue. */
export function mockFetch(
  respond: (url: string, init?: RequestInit) => Response | Promise<Response>,
): FetchLike & { calls: string[]; inits: (RequestInit | undefined)[] } {
  const calls: string[] = [];
  const inits: (RequestInit | undefined)[] = [];
  const fn = async (url: string, init?: RequestInit) => {
    calls.push(url);
    inits.push(init);
    return respond(url, init);
  };
  return Object.assign(fn, { calls, inits });
}

export const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const FIXED_NOW = () => new Date("2026-12-01T10:00:00Z");
