import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { AddressInfo } from "node:net";
import { createIRLensServer, type ServerHandle } from "../src/app.js";
import type { CompileResponse, HealthResponse } from "../src/types.js";

describe("IRLens HTTP API", () => {
  let handle: ServerHandle;
  let baseUrl = "";

  before(async () => {
    handle = await createIRLensServer({ concurrency: 2, maxQueue: 8, cacheSize: 16 });
    await new Promise<void>((resolve) => {
      handle.server.listen(0, "127.0.0.1", () => resolve());
    });
    const addr = handle.server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve) => handle.server.close(() => resolve()));
  });

  it("reports health status and worker pool stats", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as HealthResponse;
    assert.equal(body.status, "ok");
    assert.equal(body.workerPool.concurrency, 2);
    assert.equal(body.cache.maxSize, 16);
  });

  it("rejects invalid payloads with 400", async () => {
    const res = await fetch(`${baseUrl}/api/compile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source: "int f(){return 1;}", optLevel: "-O99" }),
    });
    assert.equal(res.status, 400);
  });

  it("compiles C++ code and serves repeat request from SHA-256 cache", async (t) => {
    if (!handle.capabilities.available) {
      t.skip("clang++ is not installed in this environment");
      return;
    }

    const payload = {
      source: "int add(int a, int b) { return a + b; }",
      language: "cpp",
      optLevel: "-O2",
      target: "x86_64",
      customPasses: ["inst-stats", "simple-opt"],
      includeDebugMap: true,
    };

    const r1 = await fetch(`${baseUrl}/api/compile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    assert.equal(r1.status, 200);
    const b1 = (await r1.json()) as CompileResponse;
    assert.equal(b1.cacheHit, false);
    assert.ok(b1.outputs.llvmIr.includes("define "));
    assert.ok(b1.outputs.assembly.includes("ret"));

    const r2 = await fetch(`${baseUrl}/api/compile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    assert.equal(r2.status, 200);
    const b2 = (await r2.json()) as CompileResponse;
    assert.equal(b2.cacheHit, true);
    assert.equal(b2.cacheKey, b1.cacheKey);
  });
});
