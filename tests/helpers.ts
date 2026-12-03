import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { FetchLike } from "../src/connectors/types";

export function fixture(name: string): unknown {
  return JSON.parse(readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url)), "utf8"));
}

/** Faux fetch : enregistre les URL appelées et renvoie la réponse prévue. */
export function mockFetch(respond: (url: string) => Response | Promise<Response>): FetchLike & { calls: string[] } {
  const calls: string[] = [];
  const fn = async (url: string) => {
    calls.push(url);
    return respond(url);
  };
  return Object.assign(fn, { calls });
}

export const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const FIXED_NOW = () => new Date("2026-12-01T10:00:00Z");
