import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { computeCacheKey, LRUCache, type CompileCache } from "./cache.js";
import { compileWithClang, detectCapabilities, type CompilerCapabilities } from "./compiler.js";
import type { CompileResponse, DiagnosticItem, HealthResponse } from "./types.js";
import { validateCompileRequest, ValidationError } from "./validation.js";
import { BoundedWorkerPool, QueueFullError } from "./workerPool.js";

const MAX_BODY_BYTES = 128 * 1024;

export interface AppConfig {
  concurrency?: number;
  maxQueue?: number;
  cacheSize?: number;
  allowedOrigin?: string;
}

function sendJson(res: ServerResponse, status: number, payload: unknown, origin: string): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body, "utf8"),
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(body);
}

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;

    req.on("data", (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new ValidationError("Request body exceeds 128 KB limit."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw.trim()) {
        reject(new ValidationError("Request body is empty."));
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new ValidationError("Invalid JSON payload."));
      }
    });

    req.on("error", reject);
  });
}

export interface ServerHandle {
  server: ReturnType<typeof createServer>;
  pool: BoundedWorkerPool;
  cache: CompileCache;
  capabilities: CompilerCapabilities;
}

export async function createIRLensServer(config: AppConfig = {}): Promise<ServerHandle> {
  const startedAt = Date.now();
  const allowedOrigin = config.allowedOrigin ?? process.env.IRLENS_CORS_ORIGIN ?? "*";
  const pool = new BoundedWorkerPool(
    config.concurrency ?? Number(process.env.IRLENS_CONCURRENCY ?? 4),
    config.maxQueue ?? Number(process.env.IRLENS_MAX_QUEUE ?? 32)
  );
  const cache: CompileCache = new LRUCache<CompileResponse>(
    config.cacheSize ?? Number(process.env.IRLENS_CACHE_SIZE ?? 256)
  );
  const capabilities = await detectCapabilities();

  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);

    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": allowedOrigin,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      });
      res.end();
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/health") {
      const payload: HealthResponse = {
        status: "ok",
        uptimeSec: Number(((Date.now() - startedAt) / 1000).toFixed(1)),
        compiler: {
          available: capabilities.available,
          binary: capabilities.binary,
          version: capabilities.version,
          clangIrSupported: capabilities.clangIrSupported,
          driverAvailable: capabilities.driverAvailable,
        },
        workerPool: pool.stats(),
        cache: cache.stats(),
      };
      sendJson(res, 200, payload, allowedOrigin);
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/compile") {
      const reqStart = performance.now();
      try {
        const rawBody = await readJsonBody(req);
        const compileReq = validateCompileRequest(rawBody);
        const cacheKey = computeCacheKey(compileReq);

        const cached = cache.get(cacheKey);
        if (cached) {
          sendJson(
            res,
            200,
            {
              ...cached,
              cacheHit: true,
              durationMs: Number((performance.now() - reqStart).toFixed(2)),
            },
            allowedOrigin
          );
          return;
        }

        if (!capabilities.available) {
          sendJson(
            res,
            503,
            { error: "No clang/clang++ binary available on compile worker." },
            allowedOrigin
          );
          return;
        }

        const result = await pool.submit(() =>
          compileWithClang(compileReq, cacheKey, capabilities)
        );
        cache.set(cacheKey, result);
        sendJson(res, 200, result, allowedOrigin);
      } catch (err: unknown) {
        if (err instanceof ValidationError) {
          sendJson(res, 400, { error: err.message }, allowedOrigin);
          return;
        }
        if (err instanceof QueueFullError) {
          sendJson(res, 429, { error: err.message }, allowedOrigin);
          return;
        }
        const compileErr = err as Error & {
          isCompileError?: boolean;
          diagnostics?: DiagnosticItem[];
        };
        if (compileErr.isCompileError) {
          sendJson(
            res,
            422,
            {
              error: compileErr.message,
              diagnostics: compileErr.diagnostics ?? [],
            },
            allowedOrigin
          );
          return;
        }
        sendJson(
          res,
          500,
          { error: err instanceof Error ? err.message : "Internal server error." },
          allowedOrigin
        );
      }
      return;
    }

    sendJson(res, 404, { error: "Not found" }, allowedOrigin);
  });

  return { server, pool, cache, capabilities };
}
