# IRLens Benchmark Results

Measured locally on `2026-12-22T18:20:49.271Z` using `clang version 19.1.4` and Node.js `v24.18.0`.

Reproduce:
```bash
npm --prefix backend run build
node benchmarks/benchmark.mjs
```

## 1. Cold Compile vs. SHA-256 LRU Cache-Hit Latency

| Metric | p50 (ms) | p95 (ms) | Samples |
|---|---:|---:|---:|
| Cold compile (`-O2` + `-O0` diff + ASM) | 317.21 | 486.87 | 6 |
| SHA-256 LRU cache hit | 0.24 | 0.47 | 30 |

## 2. Instruction Count Impact (`-O0` -> `-O2 + SimpleOpt`)

| Microbenchmark | Before (`-O0`) | After (`-O2`) | Reduction | Memory | Branch | Arith |
|---|---:|---:|---:|---:|---:|---:|
| Constant Folding & Dead Branch | 10 | 2 | 80.0% | 0 | 1 | 1 |
| Add & LEA Strength Reduction | 14 | 5 | 64.3% | 0 | 2 | 3 |
| Array Sum & Auto-Vectorization | 32 | 43 | -34.4% | 6 | 8 | 13 |
| Bit Twiddling (Kernighan Popcount) | 22 | 13 | 40.9% | 0 | 3 | 5 |
| Branchless Clamp (Select / CMOV) | 31 | 4 | 87.1% | 0 | 1 | 2 |
| Matrix Row Dot Product | 40 | 52 | -30.0% | 12 | 8 | 16 |

## 3. Concurrent Throughput (Warm Cache)

- Concurrent clients: **30**
- Total requests: **150**
- Sustained throughput: **282.3 req/s**
- Cache hit rate: **96.8%** (180 hits / 6 misses)
- Rejected (queue full): **0**
