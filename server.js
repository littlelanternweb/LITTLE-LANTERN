// Cap thread pools & visible CPU count BEFORE loading Next.js, Prisma, or sharp on high-core shared hosts (CloudLinux NPROC limit)
if (!process.env.TOKIO_WORKER_THREADS) process.env.TOKIO_WORKER_THREADS = "2";
if (!process.env.RAYON_NUM_THREADS) process.env.RAYON_NUM_THREADS = "2";
if (!process.env.UV_THREADPOOL_SIZE) process.env.UV_THREADPOOL_SIZE = "2";

const os = require("os");
const cpus = os.cpus();
if (cpus && cpus.length > 2) {
  const cappedCpus = cpus.slice(0, 2);
  os.cpus = () => cappedCpus;
  if (typeof os.availableParallelism === "function") {
    os.availableParallelism = () => 2;
  }
}

const { createServer } = require("http");
const { parse } = require("url");
const fs = require("fs");
const path = require("path");
const next = require("next");

// Load .env if present (useful under Phusion Passenger / cPanel Node.js App)
try {
  const envPath = path.join(__dirname, ".env");
  if (typeof process.loadEnvFile === "function" && fs.existsSync(envPath)) {
    process.loadEnvFile(envPath);
  }
} catch (err) {
  console.warn("Warning loading .env via loadEnvFile:", err.message);
}

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    createServer(async (req, res) => {
      try {
        const parsedUrl = parse(req.url, true);
        await handle(req, res, parsedUrl);
      } catch (err) {
        console.error("Error occurred handling", req.url, err);
        res.statusCode = 500;
        res.end("Internal server error");
      }
    })
      .once("error", (err) => {
        console.error(err);
        process.exit(1);
      })
      .listen(port, () => {
        console.log(`> Ready on http://${hostname}:${port}`);
      });
  })
  .catch((err) => {
    console.error("Next.js failed to prepare:", err);
    process.exit(1);
  });
