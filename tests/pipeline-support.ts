import path from "node:path";
import fs from "node:fs/promises";
import os from "node:os";
import { runPipeline } from "../src/run-pipeline.js";
import { fixturesDir } from "./scan-support.js";

type PipelineOptions = Parameters<typeof runPipeline>[0];

export const moviesFixture = path.join(fixturesDir, "simple-library", "movies").replace(/\\/g, "/");

/** Config text with one movies root. */
export function moviesConfig(moviesPath: string = moviesFixture): string {
  return `roots:\n  - name: movies\n    path: ${moviesPath}\n    kind: movies\n`;
}

/** Runs `body` in a new temp directory that holds `config.yaml`, then removes the directory. */
export async function withConfig(
  yaml: string,
  body: (tmp: string, configPath: string) => Promise<void>
): Promise<void> {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "ms-"));
  try {
    const configPath = path.join(tmp, "config.yaml");
    await fs.writeFile(configPath, yaml, "utf8");
    await body(tmp, configPath);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}

/** `runPipeline` with quiet text output and `dryRun: false` unless `options` says otherwise. */
export function runQuiet(
  options: Pick<PipelineOptions, "phases" | "configPath"> & Partial<PipelineOptions>
): Promise<number> {
  return runPipeline({ json: false, dryRun: false, verbose: false, quiet: true, ...options });
}
