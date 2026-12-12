import { test, expect, mock } from "bun:test";
import { portfolioRepositories } from "./portfolio-repositories.ts";

mock.module("@tanstack/react-start", () => ({
  createServerFn: () => ({
    inputValidator: (validate) => ({
      handler: (handler) => async (input) => handler({ data: validate(input.data) }),
    }),
  }),
}));
const { getRepoReadmeMedia } = await import("./repoImage.functions.ts");

test("README and repository-details requests target only approved repositories", async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith("/readme")) return new Response("![Preview](images/report.png)");
    return Response.json({ default_branch: "main" });
  };
  try {
    for (const repoUrl of Object.values(portfolioRepositories)) {
      calls.length = 0;
      const path = new URL(repoUrl).pathname;
      const result = await getRepoReadmeMedia({ data: { repoUrl } });
      expect(calls.map(({ url }) => url)).toEqual([
        `https://api.github.com/repos${path}/readme`,
        `https://api.github.com/repos${path}`,
      ]);
      expect(result).toEqual({
        url: `https://raw.githubusercontent.com${path}/main/images/report.png`,
        kind: "image",
      });
      expect(calls.every(({ options }) => options.redirect === "error")).toBe(true);
    }
  } finally { globalThis.fetch = original; }
});

test("unapproved repositories never cause outbound requests", async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url) => { calls.push(url); return new Response("", { status: 404 }); };
  try {
    for (const repoUrl of [
      "https://github.com/stranger/chosen-repository",
      "https://evilgithub.com/Delaram-M/library-database",
      "http://github.com/Delaram-M/library-database",
      "https://github.com/Delaram-M/library-database/../../other/repo",
      null,
    ]) {
      await expect(getRepoReadmeMedia({ data: { repoUrl } })).rejects.toThrow();
    }
    expect(calls).toHaveLength(0);
  } finally { globalThis.fetch = original; }
});

test("all existing portfolio repositories retain their raw README fallback", async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (url.startsWith("https://api.github.com/")) return new Response("", { status: 404 });
    return new Response("![Preview](https://example.org/preview.png)");
  };
  try {
    for (const repoUrl of Object.values(portfolioRepositories)) {
      const result = await getRepoReadmeMedia({ data: { repoUrl } });
      expect(result).toEqual({ url: "https://example.org/preview.png", kind: "image" });
      const path = new URL(repoUrl).pathname;
      expect(calls.at(-1).url).toBe(`https://raw.githubusercontent.com${path}/main/README.md`);
    }
    expect(calls).toHaveLength(8);
    expect(calls.every(({ options }) => options.redirect === "error")).toBe(true);
  } finally { globalThis.fetch = original; }
});