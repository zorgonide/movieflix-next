import assert from "node:assert/strict";
import { after, test } from "node:test";
import { fdelete, fget, fpatch, fpost } from "../src/lib/api.ts";

const originalFetch = globalThis.fetch;
const originalTmdbBaseUrl = process.env.NEXT_PUBLIC_TMDB_BASE_URL;
const originalBaseUrl = process.env.NEXT_PUBLIC_BASE_URL;
const originalNodeEnv = process.env.NODE_ENV;

after(() => {
  globalThis.fetch = originalFetch;
  if (originalTmdbBaseUrl === undefined) delete process.env.NEXT_PUBLIC_TMDB_BASE_URL;
  else process.env.NEXT_PUBLIC_TMDB_BASE_URL = originalTmdbBaseUrl;
  if (originalBaseUrl === undefined) delete process.env.NEXT_PUBLIC_BASE_URL;
  else process.env.NEXT_PUBLIC_BASE_URL = originalBaseUrl;
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
});

test("application requests stay on the current origin; TMDB uses its own base URL", async () => {
  process.env.NODE_ENV = "production";
  process.env.NEXT_PUBLIC_BASE_URL = "https://other-deployment.example";
  process.env.NEXT_PUBLIC_TMDB_BASE_URL = "https://tmdb.example/3";
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url, method: options.method });
    return new Response("{}");
  };

  await fpost({ url: "/api/auth/login", data: {} });
  await fget({ url: "/api/auth/me", useCache: false });
  await fpatch({ url: "/api/auth/user/genres", data: {} });
  await fdelete({ url: "/api/watchlist" });
  await fget({ url: "/genre/movie/list", tmdb: true, useCache: false });

  assert.deepEqual(requests, [
    { url: "/api/auth/login", method: "POST" },
    { url: "/api/auth/me", method: "GET" },
    { url: "/api/auth/user/genres", method: "PATCH" },
    { url: "/api/watchlist", method: "DELETE" },
    { url: "https://tmdb.example/3/genre/movie/list", method: "GET" },
  ]);
});
