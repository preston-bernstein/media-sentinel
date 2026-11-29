import { describe, it, expect } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scanAndAnalyze, simpleLibraryRoots } from "./scan-support.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const missingSubs = path.join(__dirname, "fixtures", "missing-subs");

describe("analyzer", () => {
  it("builds logical index and finds missing-companion when movie has no subtitle", async () => {
    const analysis = await scanAndAnalyze({
      roots: [{ name: "movies", path: path.join(missingSubs, "movies"), kind: "movies" }],
    });

    expect(analysis.kind).toBe("analysis");
    const missing = analysis.issues.filter((i) => i.kind === "missing-companion");
    expect(missing.length).toBeGreaterThanOrEqual(1);
    expect(analysis.stats.numIssues).toBeGreaterThanOrEqual(1);
  });

  it("finds no issues in a well-formed simple library", async () => {
    const analysis = await scanAndAnalyze({ roots: simpleLibraryRoots() });

    expect(analysis.issues.length).toBe(0);
    expect(analysis.stats.numIssues).toBe(0);
  });

});

describe("analyzer (part 2)", () => {
  it("finds orphaned-file issues for unclassified videos and subtitles", async () => {
    const orphansPath = path.join(__dirname, "fixtures", "orphans", "tv");
    const analysis = await scanAndAnalyze({ roots: [{ name: "tv", path: orphansPath, kind: "tv" }] });
    const orphaned = analysis.issues.filter((i) => i.kind === "orphaned-file");
    expect(orphaned.length).toBeGreaterThanOrEqual(2);
  });

  it("finds orphaned video in movies root when file does not match Title (Year)", async () => {
    const orphansMovies = path.join(__dirname, "fixtures", "orphans", "movies");
    const analysis = await scanAndAnalyze({ roots: [{ name: "movies", path: orphansMovies, kind: "movies" }] });
    const orphaned = analysis.issues.filter((i) => i.kind === "orphaned-file");
    expect(orphaned.length).toBeGreaterThanOrEqual(1);
  });
});
