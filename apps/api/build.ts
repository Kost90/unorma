// Bundles the API into one Lambda (`dist/handler.mjs`, handler `handler.handler`) that is as small
// as possible: a smaller main chunk means a faster cold start.
import { rm } from "node:fs/promises";
import { analyzeMetafile, build } from "esbuild";

/**
 * Fail the build when the code loaded at cold start (the entry plus every chunk it imports
 * statically) grows past this, so bundle bloat is seen in review.
 */
const MAX_ENTRY_BYTES = 100 * 1024;
const ENTRY = "handler.ts";
const OUT_DIR = "dist";

const root = import.meta.dirname;
await rm(`${root}/${OUT_DIR}`, { recursive: true, force: true });

const result = await build({
  absWorkingDir: root,
  entryPoints: [ENTRY],
  outdir: OUT_DIR,
  outExtension: { ".js": ".mjs" },
  chunkNames: "chunks/[name]-[hash]",
  bundle: true,
  // Code behind `await import()` goes to its own chunk and is loaded only when a route needs it.
  splitting: true,
  platform: "node",
  target: "node24",
  format: "esm",
  // Prefer the ESM builds of dependencies: they tree-shake, CJS builds do not.
  mainFields: ["module", "main"],
  minify: true,
  treeShaking: true,
  legalComments: "none",
  drop: ["debugger"],
  define: { "process.env.NODE_ENV": '"production"' },
  // CommonJS dependencies (pg, many AI SDKs) call require(), which an ESM bundle lacks.
  // With splitting, the banner goes into every chunk.
  banner: {
    js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);',
  },
  // The nodejs24.x runtime ships AWS SDK v3.
  external: ["@aws-sdk/*"],
  // Kept next to the bundle for debugging, not deployed. Do not enable --enable-source-maps
  // in the Lambda: it slows down the cold start.
  sourcemap: "external",
  metafile: true,
  logLevel: "warning",
});

console.log(await analyzeMetafile(result.metafile));

const { outputs } = result.metafile;
const entryPath = Object.keys(outputs).find((path) => outputs[path]?.entryPoint === ENTRY);
if (entryPath === undefined) {
  throw new Error(`No output found for ${ENTRY}`);
}

/** Output files loaded at cold start: the entry and, transitively, its static imports. */
const coldStart = new Set<string>();
const visit = (path: string) => {
  if (coldStart.has(path)) return;
  coldStart.add(path);
  for (const dependency of outputs[path]?.imports ?? []) {
    if (dependency.kind === "import-statement" && !dependency.external) visit(dependency.path);
  }
};
visit(entryPath);

const sizeOf = (path: string) => outputs[path]?.bytes ?? 0;
const coldStartBytes = [...coldStart].reduce((sum, path) => sum + sizeOf(path), 0);
const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;
console.log(
  `Entry: ${kb(sizeOf(entryPath))}. Cold start (entry + static chunks): ${kb(coldStartBytes)}` +
    ` (budget ${kb(MAX_ENTRY_BYTES)})`,
);
if (coldStartBytes > MAX_ENTRY_BYTES) {
  console.error("Cold-start code is over budget: move heavy dependencies behind await import().");
  // Terraform deploys whatever is in dist, so a rejected bundle must not stay there.
  await rm(`${root}/${OUT_DIR}`, { recursive: true, force: true });
  process.exit(1);
}
