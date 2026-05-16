#!/usr/bin/env node
/**
 * Dev server: regenerates config from .env on each request to /config.js
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");
const BASE_PORT = Number(process.env.PORT) || 3080;
const MAX_TRIES = 10;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

function regenerateConfig() {
  spawnSync(process.execPath, [path.join(__dirname, "generate-config.js")], {
    cwd: ROOT,
    stdio: "inherit",
  });
}

function send(res, status, body, type) {
  res.writeHead(status, { "Content-Type": type });
  res.end(body);
}

function createServer(port) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    let pathname = decodeURIComponent(url.pathname);

    if (pathname === "/config.js") {
      regenerateConfig();
    }

    if (pathname === "/") pathname = "/index.html";

    const filePath = path.join(PUBLIC, pathname);

    if (!filePath.startsWith(PUBLIC)) {
      return send(res, 403, "Forbidden", "text/plain");
    }

    fs.readFile(filePath, (err, data) => {
      if (err) {
        return send(res, 404, "Not found", "text/plain");
      }
      const ext = path.extname(filePath);
      send(res, 200, data, MIME[ext] || "application/octet-stream");
    });
  });

  return server;
}

function listen(port) {
  return new Promise((resolve, reject) => {
    const server = createServer(port);

    server.on("error", (err) => {
      server.close();
      reject(err);
    });

    server.listen(port, () => {
      server.removeAllListeners("error");
      resolve({ server, port });
    });
  });
}

async function start() {
  regenerateConfig();

  for (let i = 0; i < MAX_TRIES; i++) {
    const port = BASE_PORT + i;
    try {
      const { port: boundPort } = await listen(port);
      if (boundPort !== BASE_PORT) {
        console.warn(
          `Port ${BASE_PORT} is in use — started on http://localhost:${boundPort} instead`
        );
      } else {
        console.log(`HimoSoft status page → http://localhost:${boundPort}`);
      }
      return;
    } catch (err) {
      if (err.code !== "EADDRINUSE" || i === MAX_TRIES - 1) {
        if (err.code === "EADDRINUSE") {
          console.error(
            `Ports ${BASE_PORT}–${BASE_PORT + MAX_TRIES - 1} are all in use.\n` +
              `Stop the other process: kill $(lsof -t -i:${BASE_PORT})\n` +
              `Or pick a port: PORT=3090 npm start`
          );
          process.exit(1);
        }
        throw err;
      }
    }
  }
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
