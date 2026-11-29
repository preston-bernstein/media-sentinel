import path from "node:path";
import { fileURLToPath } from "node:url";
import { scanMediaLibrary } from "../src/scanner/index.js";
import { analyzeScanResult } from "../src/analyzer/index.js";
import type { AnalysisResult, Config, MediaRootConfig } from "../src/types.js";

export const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures");

const noop = (): void => undefined;
export const noopLogger = { debug: noop, info: noop, warn: noop, error: noop };

/** The movies and tv roots of the well-formed `simple-library` fixture. */
export function simpleLibraryRoots(): MediaRootConfig[] {
  const library = path.join(fixturesDir, "simple-library");
  return [
    { name: "movies", path: path.join(library, "movies"), kind: "movies" },
    { name: "tv", path: path.join(library, "tv"), kind: "tv" },
  ];
}

export async function scanAndAnalyze(config: Config): Promise<AnalysisResult> {
  const scan = await scanMediaLibrary(config, { logger: noopLogger });
  return analyzeScanResult(scan, { logger: noopLogger });
}
