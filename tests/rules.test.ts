import { describe, it, expect } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scanAndAnalyze } from "./scan-support.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe("rules", () => {
  it("duplicates: flags multiple videos for same movie", async () => {
    const moviesPath = path.join(__dirname, "fixtures", "duplicates-movie");
    const analysis = await scanAndAnalyze({ roots: [{ name: "movies", path: moviesPath, kind: "movies" }] });
    const dup = analysis.issues.filter((i) => i.kind === "duplicate-file");
    expect(dup.length).toBeGreaterThanOrEqual(1);
  });

  it("suspicious-structure: flags episode not under Season folder", async () => {
    const tvPath = path.join(__dirname, "fixtures", "bad-structure");
    const analysis = await scanAndAnalyze({ roots: [{ name: "tv", path: tvPath, kind: "tv" }] });
    const structure = analysis.issues.filter((i) => i.kind === "suspicious-structure");
    expect(structure.length).toBeGreaterThanOrEqual(1);
  });

});

describe("rules (part 2)", () => {
  it("respects rules.enabled false", async () => {
    const missingPath = path.join(__dirname, "fixtures", "missing-subs", "movies");
    const analysis = await scanAndAnalyze(
      {
        roots: [{ name: "movies", path: missingPath, kind: "movies" }],
        rules: { "missing-companions": { enabled: false } },
      }
    );
    const missing = analysis.issues.filter((i) => i.kind === "missing-companion");
    expect(missing.length).toBe(0);
  });

  it("respects rules severity override", async () => {
    const missingPath = path.join(__dirname, "fixtures", "missing-subs", "movies");
    const analysis = await scanAndAnalyze(
      {
        roots: [{ name: "movies", path: missingPath, kind: "movies" }],
        rules: { "missing-companions": { severity: "error" } },
      }
    );
    const missing = analysis.issues.find((i) => i.kind === "missing-companion");
    expect(missing?.severity).toBe("error");
  });

});

describe("rules (part 3)", () => {
  it("missing-companions: subtitle with no video (movie)", async () => {
    const subOnly = path.join(__dirname, "fixtures", "sub-only-movie");
    const analysis = await scanAndAnalyze({ roots: [{ name: "movies", path: subOnly, kind: "movies" }] });
    const subNoVideo = analysis.issues.filter(
      (i) => i.kind === "missing-companion" && i.message.includes("Subtitle with no video")
    );
    expect(subNoVideo.length).toBeGreaterThanOrEqual(1);
  });

  it("missing-companions: subtitle with no video (episode)", async () => {
    const subOnlyEp = path.join(__dirname, "fixtures", "sub-only-ep");
    const analysis = await scanAndAnalyze({ roots: [{ name: "tv", path: subOnlyEp, kind: "tv" }] });
    const subNoVideo = analysis.issues.filter(
      (i) => i.kind === "missing-companion" && i.message.includes("Subtitle with no video in same episode")
    );
    expect(subNoVideo.length).toBeGreaterThanOrEqual(1);
  });

  it("duplicates: multiple videos for same episode", async () => {
    const dupEp = path.join(__dirname, "fixtures", "duplicates-ep");
    const analysis = await scanAndAnalyze({ roots: [{ name: "tv", path: dupEp, kind: "tv" }] });
    const dup = analysis.issues.filter(
      (i) => i.kind === "duplicate-file" && i.details?.episodeKey
    );
    expect(dup.length).toBeGreaterThanOrEqual(1);
  });
});
