import { describe, it, expect } from "vitest";
import path from "node:path";
import fs from "node:fs/promises";
import { writeArtifact } from "../src/serialization.js";
import type { ScanResult } from "../src/types.js";
import { fixturesDir } from "./scan-support.js";
import { moviesConfig, moviesFixture, runQuiet, withConfig } from "./pipeline-support.js";

const minimalScan = (roots: { name: string; path: string; kind: string }[]): ScanResult => ({
  kind: "scan",
  version: 1,
  config: { roots },
  roots,
  files: [],
  stats: { numFiles: 0, numDirs: 0, totalBytes: 0, startedAt: "", finishedAt: "", durationMs: 0 },
});

describe("pipeline", () => {
  it("runs scan → analyze → report and returns exit code 0 when no issues", async () => {
    const tvFixture = path.join(fixturesDir, "simple-library", "tv").replace(/\\/g, "/");
    const config = `${moviesConfig()}  - name: tv\n    path: ${tvFixture}\n    kind: tv\n`;
    await withConfig(config, async (_tmp, configPath) => {
      const exitCode = await runQuiet({ phases: ["scan", "analyze", "report"], configPath, dryRun: true });
      expect(exitCode).toBe(0);
    });
  });
});

describe("pipeline (part 2)", () => {
  it("reads input scan artifact and skips scan phase", async () => {
    await withConfig(moviesConfig(), async (tmp, configPath) => {
      const inputPath = path.join(tmp, "scan.json");
      const roots = [{ name: "movies", path: moviesFixture, kind: "movies" as const }];
      await writeArtifact(inputPath, minimalScan(roots));
      const exitCode = await runQuiet({ phases: ["analyze", "report"], configPath, inputPath, dryRun: true });
      expect(exitCode).toBe(0);
    });
  });
});

describe("pipeline (part 3)", () => {
  it("reads input analysis artifact and runs report only", async () => {
    await withConfig(moviesConfig("/m"), async (tmp, configPath) => {
      const inputPath = path.join(tmp, "analysis.json");
      const roots = [{ name: "movies", path: "/m", kind: "movies" as const }];
      await fs.writeFile(
        inputPath,
        JSON.stringify({
          kind: "analysis",
          version: 1,
          sourceScan: { stats: minimalScan(roots).stats, generatedAt: "" },
          issues: [],
          stats: { numIssues: 0, severities: { info: 0, warning: 0, error: 0 } },
        }),
        "utf8"
      );
      const exitCode = await runQuiet({ phases: ["report"], configPath, inputPath, dryRun: true });
      expect(exitCode).toBe(0);
    });
  });
});

const emptyRootConfig = "roots:\n  - name: r\n    path: /r\n    kind: movies\n";

describe("pipeline (part 4)", () => {
  it("throws when analyze requested but no scan result", async () => {
    await withConfig(emptyRootConfig, async (_tmp, configPath) => {
      await expect(runQuiet({ phases: ["analyze"], configPath })).rejects.toThrow("no scan result");
    });
  });

  it("throws when report requested but no analysis result", async () => {
    await withConfig(emptyRootConfig, async (_tmp, configPath) => {
      await expect(runQuiet({ phases: ["report"], configPath })).rejects.toThrow("no analysis result");
    });
  });
});

describe("pipeline (part 5)", () => {
  it("runs apply phase and logs warn", async () => {
    await withConfig(emptyRootConfig, async (_tmp, configPath) => {
      const exitCode = await runQuiet({ phases: ["apply"], configPath });
      expect(exitCode).toBe(0);
    });
  });

  it("writes scan artifact when last phase is scan and outputPath set", async () => {
    await withConfig(moviesConfig(), async (tmp, configPath) => {
      const outputPath = path.join(tmp, "out.json");
      await runQuiet({ phases: ["scan"], configPath, outputPath });
      const content = await fs.readFile(outputPath, "utf8");
      const parsed = JSON.parse(content) as { kind: string };
      expect(parsed.kind).toBe("scan");
    });
  });
});

describe("pipeline (part 6)", () => {
  it("writes analysis artifact when last phase is analyze and outputPath set", async () => {
    await withConfig(moviesConfig(), async (tmp, configPath) => {
      const outputPath = path.join(tmp, "out.json");
      await runQuiet({ phases: ["scan", "analyze"], configPath, outputPath });
      const content = await fs.readFile(outputPath, "utf8");
      const parsed = JSON.parse(content) as { kind: string };
      expect(parsed.kind).toBe("analysis");
    });
  });

  it("returns 1 when issues found", async () => {
    const missing = path.join(fixturesDir, "missing-subs", "movies").replace(/\\/g, "/");
    await withConfig(moviesConfig(missing), async (_tmp, configPath) => {
      const exitCode = await runQuiet({ phases: ["scan", "analyze", "report"], configPath, dryRun: true });
      expect(exitCode).toBe(1);
    });
  });
});
