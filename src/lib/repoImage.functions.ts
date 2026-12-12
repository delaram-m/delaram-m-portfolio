import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { approvedPortfolioRepository } from "./portfolio-repositories";

type RepoMedia = { url: string; kind: "image" | "pdf" } | null;

const MEDIA_RE = /\.(png|jpe?g|gif|webp|svg|pdf)(\?[^\s)"']*)?$/i;

// Cap the text we scan so a huge or malformed README can't stall the server on regex backtracking.
const MAX_MARKDOWN_SCAN = 100_000;

function extractFirstMedia(markdown: string): string | null {
  const text = markdown.length > MAX_MARKDOWN_SCAN ? markdown.slice(0, MAX_MARKDOWN_SCAN) : markdown;
  // Markdown images, then HTML <img src>, then plain links to media files.
  const patterns = [
    /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?[^)]*\)/g,
    /<img[^>]+src=["']([^"']+)["']/gi,
    /\[[^\]]*\]\(\s*<?([^)\s>]+)>?[^)]*\)/g,
  ];
  for (const re of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      const raw = m[1];
      if (!raw) continue;
      if (raw.startsWith("#")) continue;
      if (re === patterns[2] && !MEDIA_RE.test(raw)) continue;
      return raw;
    }
  }
  return null;
}

export const getRepoReadmeMedia = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({
    repoUrl: z.string().max(200).refine((url) => approvedPortfolioRepository(url) !== null, {
      message: "Only portfolio repositories support previews.",
    }),
  }).parse(data))
  .handler(async ({ data }): Promise<RepoMedia> => {
    const parsed = approvedPortfolioRepository(data.repoUrl);
    if (!parsed) return null;
    const { owner, repo } = parsed;

    const headers: Record<string, string> = {
      Accept: "application/vnd.github.v3.raw",
      "User-Agent": "portfolio-site",
    };
    const token = process.env["GITHUB_API_KEY"];
    if (token && token.startsWith("gh")) headers["Authorization"] = `Bearer ${token}`;

    let markdown: string | null = null;
    try {
      const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, { headers, redirect: "error" });
      if (res.ok) markdown = await res.text();
    } catch {
      markdown = null;
    }

    // Fallback when the API is unavailable or rate-limited: read the raw README directly.
    if (!markdown) {
      const candidates = ["main", "master"].flatMap((branch) =>
        ["README.md", "readme.md", "README.MD"].map(
          (name) => `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${name}`,
        ),
      );
      for (const candidate of candidates) {
        try {
          const raw = await fetch(candidate, { redirect: "error" });
          if (raw.ok) {
            markdown = await raw.text();
            break;
          }
        } catch {
          // try the next candidate
        }
      }
    }

    if (!markdown) return null;

    const found = extractFirstMedia(markdown);
    if (!found) return null;

    // Resolve relative paths against the repo's default branch raw content.
    let url = found;
    if (!/^https?:\/\//i.test(url)) {
      const meta = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
        redirect: "error",
        headers: { Accept: "application/vnd.github+json", "User-Agent": "portfolio-site" },
      });
      const branch = meta.ok ? ((await meta.json()) as { default_branch?: string }).default_branch ?? "main" : "main";
      url = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${url.replace(/^\.?\//, "")}`;
    } else if (url.includes("github.com") && url.includes("/blob/")) {
      url = url.replace("github.com", "raw.githubusercontent.com").replace("/blob/", "/");
    }

    return { url, kind: /\.pdf(\?|$)/i.test(url) ? "pdf" : "image" };
  });
