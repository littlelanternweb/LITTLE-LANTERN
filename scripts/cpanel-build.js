const { execFileSync } = require("child_process");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const nextBin = path.join(rootDir, "node_modules", "next", "dist", "bin", "next");

const existingNodeOptions = process.env.NODE_OPTIONS ? `${process.env.NODE_OPTIONS} ` : "";
const wasmFlag = existingNodeOptions.includes("--no-wasm-trap-handler") ? "" : "--no-wasm-trap-handler ";

const env = {
  ...process.env,
  NEXT_TELEMETRY_DISABLED: "1",
  RAYON_NUM_THREADS: "1",
  TOKIO_WORKER_THREADS: "1",
  UV_THREADPOOL_SIZE: "2",
  NODE_OPTIONS: `${existingNodeOptions}${wasmFlag}--require ./scripts/limit-cpus.js`.trim(),
};

console.log("Running Next.js production webpack build (single-worker cPanel mode)...");
execFileSync(process.execPath, [nextBin, "build", "--webpack"], {
  cwd: rootDir,
  env,
  stdio: "inherit",
});
