import { createHash } from "node:crypto";
import type { CompileRequest, CompileResponse } from "./types.js";

export function computeCacheKey(req: CompileRequest): string {
  const normalized = JSON.stringify({
    source: req.source,
    language: req.language,
    optLevel: req.optLevel,
    target: req.target,
    customPasses: [...req.customPasses].sort(),
    includeDebugMap: req.includeDebugMap,
  });
  return createHash("sha256").update(normalized).digest("hex");
}

export class LRUCache<V> {
  private readonly store = new Map<string, V>();
  private hitsCount = 0;
  private missesCount = 0;

  constructor(private readonly maxSize: number) {
    if (maxSize < 1) {
      throw new Error("LRU cache maxSize must be >= 1");
    }
  }

  get(key: string): V | undefined {
    const value = this.store.get(key);
    if (value === undefined) {
      this.missesCount += 1;
      return undefined;
    }
    // Refresh recency by moving to end of Map iteration order.
    this.store.delete(key);
    this.store.set(key, value);
    this.hitsCount += 1;
    return value;
  }

  set(key: string, value: V): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxSize) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, value);
  }

  stats() {
    const total = this.hitsCount + this.missesCount;
    return {
      size: this.store.size,
      maxSize: this.maxSize,
      hits: this.hitsCount,
      misses: this.missesCount,
      hitRate: total === 0 ? 0 : Number((this.hitsCount / total).toFixed(4)),
    };
  }
}

export type CompileCache = LRUCache<CompileResponse>;
