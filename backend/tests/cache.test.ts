import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeCacheKey, LRUCache } from "../src/cache.js";

describe("LRUCache", () => {
  it("evicts the least recently used entry when capacity is exceeded", () => {
    const cache = new LRUCache<string>(2);
    cache.set("a", "1");
    cache.set("b", "2");
    assert.equal(cache.get("a"), "1"); // refresh 'a'
    cache.set("c", "3"); // should evict 'b'

    assert.equal(cache.get("b"), undefined);
    assert.equal(cache.get("a"), "1");
    assert.equal(cache.get("c"), "3");

    const stats = cache.stats();
    assert.equal(stats.size, 2);
    assert.equal(stats.hits, 3);
    assert.equal(stats.misses, 1);
    assert.equal(stats.hitRate, 0.75);
  });

  it("produces deterministic SHA-256 keys independent of pass ordering", () => {
    const k1 = computeCacheKey({
      source: "int f() { return 1; }",
      language: "cpp",
      optLevel: "-O2",
      target: "x86_64",
      customPasses: ["simple-opt", "inst-stats"],
      includeDebugMap: true,
    });
    const k2 = computeCacheKey({
      source: "int f() { return 1; }",
      language: "cpp",
      optLevel: "-O2",
      target: "x86_64",
      customPasses: ["inst-stats", "simple-opt"],
      includeDebugMap: true,
    });
    assert.equal(k1, k2);
    assert.equal(k1.length, 64);
  });
});
