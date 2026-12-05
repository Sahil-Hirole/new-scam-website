import "dotenv/config";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import geminiProxyHandler from "./api/gemini-proxy.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;
const ipHits = new Map<string, number[]>();

function rateLimitApi(req: Request, res: Response, next: NextFunction) {
  const now = Date.now();
  const forwarded = req.headers["x-forwarded-for"];
  const rawIp =
    (typeof forwarded === "string" ? forwarded.split(",")[0].trim() : "") ||
    req.ip ||
    "unknown";

  const recent = (ipHits.get(rawIp) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipHits.set(rawIp, recent);
    res.status(429).json({
      error: "Too many requests right now. Please pause for 1 minute and try again.",
    });
    return;
  }

  recent.push(now);
  ipHits.set(rawIp, recent);
  if (ipHits.size > 5000) {
    // Prevent unbounded memory growth across long Cloud Run uptime
    for (const [key, list] of ipHits.entries()) {
      const kept = list.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (kept.length === 0) ipHits.delete(key);
      else ipHits.set(key, kept);
    }
  }
  next();
}

function securityHeaders(req: Request, res: Response, next: NextFunction) {
  const isProd = process.env.NODE_ENV === "production";
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").toLowerCase();
  const isLocalOrAiStudio =
    !isProd ||
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1") ||
    /^ais-(dev|pre)-/i.test(host);

  const frameAncestors =
    process.env.STRICT_FRAME_ANCESTORS === "true" || !isLocalOrAiStudio
      ? "frame-ancestors 'none'"
      : "frame-ancestors 'self' https://aistudio.google.com https://ai.studio https://*.googleusercontent.com https://*.usercontent.goog";

  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob:",
      "connect-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      frameAncestors,
    ].join("; ")
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
}

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === "production";
  const defaultPort = isProd ? 8080 : 3000;
  const port = Number(process.env.PORT) || defaultPort;

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(securityHeaders);
  app.use(express.json({ limit: "6mb" }));

  // Handle oversized JSON payloads cleanly
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === "object" && "type" in err && (err as { type?: string }).type === "entity.too.large") {
      console.warn(`[api] ${req.method} ${req.path} -> 413 (payload too large)`);
      res.status(413).json({ error: "Uploaded content is too large. Please keep screenshots under 4 MB." });
      return;
    }
    next(err);
  });

  // Safe route-and-status logging only for /api/* (never logs message, image, or audio content)
  app.use("/api", (req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    res.on("finish", () => {
      console.log(`[api] ${req.method} ${req.path} -> ${res.statusCode} (${Date.now() - start}ms)`);
    });
    next();
  });

  app.get("/healthz", (_req: Request, res: Response) => {
    res.status(200).json({ ok: true });
  });

  app.all("/api/gemini-proxy", rateLimitApi, (req: Request, res: Response) => {
    void geminiProxyHandler(req, res);
  });

  const httpServer = http.createServer(app);

  if (isProd) {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (req: Request, res: Response) => {
      const cleanReq = req.path.replace(/^\/+/, "") || "index.html";
      const resolved = path.resolve(distDir, cleanReq);
      if (
        (resolved === distDir || resolved.startsWith(distDir + path.sep)) &&
        fs.existsSync(resolved) &&
        fs.statSync(resolved).isFile()
      ) {
        res.sendFile(resolved);
        return;
      }
      const indexPath = path.join(distDir, "index.html");
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Build files not found.");
      }
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: "mpa",
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(port, "0.0.0.0", () => {
    console.log(`Ruko server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
