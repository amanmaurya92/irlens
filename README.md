# IRLens — Interactive Compiler & IR Playground

A browser-based compiler explorer and optimization workbench where you can inspect C/C++ across **Source → ClangIR (CIR) → LLVM IR → x86-64 / AArch64 Assembly**, toggle a custom LLVM optimization pass (`SimpleOptPass`), diff before/after IR, visualize Control Flow Graphs (CFGs), and hover any line to highlight mapped IR and assembly instructions.

**Live Demo (GitHub Pages):** [https://amanmaurya92.github.io/irlens/](https://amanmaurya92.github.io/irlens/)

> On GitHub Pages (static hosting), IRLens runs in **Clang 19 Snapshot Mode** backed by 96 real pre-compiled outputs (`clang 19.1.4`) across 6 microbenchmarks, 2 targets (`x86_64`, `aarch64`), 4 optimization levels (`-O0`–`-O3`), and both custom-pass states, with a real browser SHA-256 LRU cache. Run `docker compose up` locally for live arbitrary C/C++ compilation against the sandboxed Node.js/TypeScript API + C++20/LLVM engine.

---

## Architecture

```mermaid
flowchart LR
  subgraph UI["Frontend (React + TypeScript + Monaco)"]
    Editor["Source / IR / ASM Editors"]
    Diff["Before/After IR Diff"]
    CFG["Interactive CFG DAG"]
    Stats["Pass Stats & Latency Panel"]
  end

  subgraph API["API Gateway (Node.js / TypeScript)"]
    Val["Validation & Flag Allowlist"]
    Cache["SHA-256 LRU Cache"]
    Pool["Bounded Worker Pool & Queue"]
  end

  subgraph Worker["Sandboxed Compile Worker"]
    Clang["clang / clang++ (execFile, no shell)"]
    Driver["C++20 irlens-driver + New Pass Manager Plugin"]
    Parser["!dbg / .loc Line Map & CFG Extractor"]
  end

  UI -->|HTTP / JSON| Val
  Val --> Cache
  Cache -->|Miss| Pool
  Pool --> Clang
  Clang --> Driver
  Driver --> Parser
  Parser --> Cache
  Cache -->|Hit / Result| UI
```

## Features

- **Multi-Stage Compilation Output:** Switch between `-O0`, `-O1`, `-O2`, `-O3` and target `x86-64` (Intel syntax) or `AArch64` (ARM64).
- **Custom LLVM New Pass Manager Plugins (`engine/`):**
  - `InstStatsPass`: Classifies instructions by category (`memory`, `branch`, `arithmetic`, `call`, `phi`, `other`).
  - `SimpleOptPass`: Local constant folding, constant-condition branch simplification, and trivial dead-code elimination.
- **Bidirectional Line Mapping:** Parses `!dbg` / `!DILocation` metadata in LLVM IR and `.loc` directives in assembly so hovering source, IR, or assembly lines highlights corresponding instructions across panes.
- **Before / After IR Diff View:** Side-by-side Monaco `DiffEditor` comparing `-O0` baseline against selected optimization flags and custom passes.
- **ClangIR (CIR) Stage Viewer:** Showcases `Source → ClangIR → LLVM IR → Assembly` (automatically invokes native `clang -fclangir` when the worker binary supports it; shows illustrative CIR dialect otherwise).
- **Interactive CFG Visualizer:** Extracts basic blocks and successor edges directly from LLVM IR and renders an SVG DAG with highlighted loop back-edges.
- **SHA-256 LRU Caching & Bounded Worker Pool:** Caches `(source, language, optLevel, target, customPasses, includeDebugMap)` with deterministic ordering and exposes live metrics via `GET /api/health`.
- **Shareable Permalinks:** Encodes snippets, flags, and active tab in the URL hash with zero database required.

## Repository Layout

```text
irlens/
├── engine/                 # C++20 / LLVM New Pass Manager plugins, driver & lit/CTest tests
├── backend/                # Node.js / TypeScript API gateway, LRU cache, worker pool & tests
├── frontend/               # React + TypeScript + Vite + Tailwind CSS + Monaco Editor
├── benchmarks/             # Real clang++ preset generator, load/latency benchmark & RESULTS.md
├── docker-compose.yml      # One-command local full-stack run (sandboxed API + Vite UI)
└── .github/workflows/      # CI (backend, frontend, engine) + GitHub Pages deployment
```

## Benchmarks

Measured locally using `clang version 19.1.4` and Node.js `v24.18.0` (see [benchmarks/RESULTS.md](benchmarks/RESULTS.md)):

### Cold Compile vs. SHA-256 LRU Cache Hit

| Metric | p50 (ms) | p95 (ms) |
|---|---:|---:|
| Cold compile (`-O2` + `-O0` diff + ASM) | 317.21 | 486.87 |
| SHA-256 LRU cache hit | 0.24 | 0.47 |

### Instruction Count Impact (`-O0` → `-O2 + SimpleOpt`)

| Microbenchmark | Before (`-O0`) | After (`-O2`) | Reduction |
|---|---:|---:|---:|
| Constant Folding & Dead Branch | 10 | 2 | **80.0%** |
| Add & LEA Strength Reduction | 14 | 5 | **64.3%** |
| Bit Twiddling (Kernighan Popcount) | 22 | 13 | **40.9%** |
| Branchless Clamp (Select / CMOV) | 31 | 4 | **87.1%** |
| Array Sum & Auto-Vectorization | 32 | 43 | -34.4% *(SIMD + epilogue)* |
| Matrix Row Dot Product | 40 | 52 | -30.0% *(SIMD + epilogue)* |

> **Concurrent Warm-Cache Throughput:** **282.3 req/s** across 30 concurrent clients (150 requests, 96.8% hit rate, 0 queue rejections).

Reproduce locally:
```bash
npm --prefix backend run build
node benchmarks/benchmark.mjs
```

## Design Trade-offs

- **Direct `execFile` over shell strings:** Eliminates command injection; user flags are validated against strict allowlists (`-O0`..`-O3`, `x86_64`/`aarch64`, known custom passes) and source is capped at 64 KB.
- **Deterministic SHA-256 cache keys:** Pass lists are sorted before hashing so `["simple-opt","inst-stats"]` and `["inst-stats","simple-opt"]` share the same LRU entry.
- **Graceful `!dbg` handling:** Unoptimized/optimized passes may drop or merge debug locations; lines without metadata remain safely unhighlighted rather than fabricating mappings.
- **Static snapshot fallback for GitHub Pages:** Visitors can explore real `clang 19.1.4` outputs immediately with zero server costs, while local/self-hosted deployments seamlessly connect to `/api/compile`.

## Quick Start

### Option 1: One-command Docker Compose
```bash
docker compose up --build
```
- Frontend: `http://localhost:5173`
- API Health: `http://localhost:8080/api/health`

### Option 2: Run locally with Node.js + clang++
```bash
# Terminal 1 — Backend API
cd backend
npm install
npm run build
npm test
npm start

# Terminal 2 — Frontend
cd frontend
npm install
VITE_BASE=/ npm run dev
```

### Build the C++20 / LLVM Engine
```bash
cd engine
cmake -G Ninja -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build
ctest --test-dir build --output-on-failure
```

## Security Checklist

- Source payload limit: **64 KB** (HTTP body cap **128 KB**)
- Strict allowlists for language, optimization level, target architecture, and custom passes
- `execFile` argument arrays only (no `sh -c`)
- Strict compile timeout (**5 s**) and output buffer cap (**2 MB**)
- Temp directories always removed in `finally`
- Docker container runs as non-root `irlens` user with `--read-only`, `tmpfs /tmp`, `cap_drop: ALL`, `no-new-privileges`, CPU/memory caps
