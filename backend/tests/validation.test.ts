import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_SOURCE_BYTES, validateCompileRequest, ValidationError } from "../src/validation.js";

describe("validateCompileRequest", () => {
  it("accepts a valid request and applies defaults", () => {
    const res = validateCompileRequest({ source: "int main() { return 0; }" });
    assert.equal(res.language, "cpp");
    assert.equal(res.optLevel, "-O2");
    assert.equal(res.target, "x86_64");
    assert.deepEqual(res.customPasses, ["inst-stats"]);
    assert.equal(res.includeDebugMap, true);
  });

  it("rejects disallowed compiler flags", () => {
    assert.throws(
      () =>
        validateCompileRequest({
          source: "int x;",
          optLevel: "-O2; rm -rf /",
        }),
      ValidationError
    );
  });

  it("rejects oversized source inputs (> 64 KB)", () => {
    const big = "a".repeat(MAX_SOURCE_BYTES + 10);
    assert.throws(() => validateCompileRequest({ source: big }), ValidationError);
  });

  it("deduplicates and rejects unknown passes", () => {
    const ok = validateCompileRequest({
      source: "int x;",
      customPasses: ["inst-stats", "inst-stats", "simple-opt"],
    });
    assert.deepEqual(ok.customPasses, ["inst-stats", "simple-opt"]);

    assert.throws(
      () =>
        validateCompileRequest({
          source: "int x;",
          customPasses: ["shell-exec"],
        }),
      ValidationError
    );
  });
});
