import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createIRLensServer } from "../backend/dist/src/app.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const presetsPath = resolve(__dirname, "presets.json");
const resultsPath = resolve(__dirname, "RESULTS.md");

function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Number(sorted[idx].toFixed(2));
}

async function main() {
  const handle = await createIRLensServer({ concurrency: 4, maxQueue: 64, cacheSize: 128 });
  await new Promise((resolveListen) => handle.server.listen(0, "127.0.0.1", resolveListen));
  const addr = handle.server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const presets = JSON.parse(await readFile(presetsPath, "utf8"));
    const coldMs = [];
    const hitMs = [];
    const passRows = [];

    // 1. Cold compile vs LRU cache-hit latency + pass impact
    for (const preset of presets) {
      const payload = {
        source: preset.source,
        language: preset.language,
        optLevel: "-O2",
        target: "x86_64",
        customPasses: ["inst-stats", "simple-opt"],
        includeDebugMap: true,
      };

      const rCold = await fetch(`${baseUrl}/api/compile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const coldBody = await rCold.json();
      coldMs.push(coldBody.durationMs);

      const before = coldBody.passStats.instructionsBefore;
      const after = coldBody.passStats.instructionsAfter;
      const pct = before === 0 ? 0 : (((before - after) / before) * 100).toFixed(1);
      passRows.push({
        id: preset.id,
        title: preset.title,
        before,
        after,
        pct,
        mem: coldBody.passStats.byCategory.memory,
        br: coldBody.passStats.byCategory.branch,
        arith: coldBody.passStats.byCategory.arithmetic,
      });

      for (let i = 0; i < 5; i += 1) {
        const rHit = await fetch(`${baseUrl}/api/compile`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const hitBody = await rHit.json();
        hitMs.push(hitBody.durationMs);
      }
    }

    // 2. Concurrent throughput against cache-warmed bounded worker pool
    const concurrentUsers = 30;
    const requestsPerUser = 5;
    const t0 = performance.now();
    await Promise.all(
      Array.from({ length: concurrentUsers }, async (_, u) => {
        const preset = presets[u % presets.length];
        for (let i = 0; i < requestsPerUser; i += 1) {
          await fetch(`${baseUrl}/api/compile`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              source: preset.source,
              language: preset.language,
              optLevel: "-O2",
              target: "x86_64",
              customPasses: ["inst-stats", "simple-opt"],
              includeDebugMap: true,
            }),
          });
        }
      })
    );
    const totalSec = (performance.now() - t0) / 1000;
    const totalReqs = concurrentUsers * requestsPerUser;
    const rps = (totalReqs / totalSec).toFixed(1);

    const health = await (await fetch(`${baseUrl}/api/health`)).json();

    const md = `# IRLens Benchmark Results

Measured locally on \`${new Date().toISOString()}\` using \`${health.compiler.version}\` and Node.js \`${process.version}\`.

Reproduce:
\`\`\`bash
npm --prefix backend run build
node benchmarks/benchmark.mjs
\`\`\`

## 1. Cold Compile vs. SHA-256 LRU Cache-Hit Latency

| Metric | p50 (ms) | p95 (ms) | Samples |
|---|---:|---:|---:|
| Cold compile (\`-O2\` + \`-O0\` diff + ASM) | ${percentile(coldMs, 50)} | ${percentile(coldMs, 95)} | ${coldMs.length} |
| SHA-256 LRU cache hit | ${percentile(hitMs, 50)} | ${percentile(hitMs, 95)} | ${hitMs.length} |

## 2. Instruction Count Impact (\`-O0\` -> \`-O2 + SimpleOpt\`)

| Microbenchmark | Before (\`-O0\`) | After (\`-O2\`) | Reduction | Memory | Branch | Arith |
|---|---:|---:|---:|---:|---:|---:|
${passRows.map((r) => `| ${r.title} | ${r.before} | ${r.after} | ${r.pct}% | ${r.mem} | ${r.br} | ${r.arith} |`).join("\n")}

## 3. Concurrent Throughput (Warm Cache)

- Concurrent clients: **${concurrentUsers}**
- Total requests: **${totalReqs}**
- Sustained throughput: **${rps} req/s**
- Cache hit rate: **${(health.cache.hitRate * 100).toFixed(1)}%** (${health.cache.hits} hits / ${health.cache.misses} misses)
- Rejected (queue full): **${health.workerPool.rejectedJobs}**
`;

    await writeFile(resultsPath, md, "utf8");
    console.log(md);
    console.log(`Wrote ${resultsPath}`);
  } finally {
    await new Promise((resolveClose) => handle.server.close(resolveClose));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
