/** Only owner-selected portfolio repositories may trigger preview requests. */
export const portfolioRepositories = {
  libraryDatabase: "https://github.com/Delaram-M/library-database",
  digitalMediaStore: "https://github.com/Delaram-M/digital-media-store-analysis",
  coffeeVendingMachine: "https://github.com/Delaram-M/coffee-vending-machine-sales-report",
  videoGameSales: "https://github.com/Delaram-M/video-game-sales-analysis",
} as const;

export function approvedPortfolioRepository(repoUrl: unknown) {
  if (typeof repoUrl !== "string") return null;
  const approved = Object.values(portfolioRepositories).find((url) => url === repoUrl);
  if (!approved) return null;
  const [owner, repo] = new URL(approved).pathname.slice(1).split("/");
  if (!owner || !repo) return null;
  return { owner, repo };
}