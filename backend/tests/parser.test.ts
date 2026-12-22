import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  analyzeLLVMIR,
  buildLineMap,
  extractCFG,
  runSimpleOptFallback,
} from "../src/parser.js";

const SAMPLE_IR = `; ModuleID = 'test.cpp'
define dso_local i32 @fold_test(i32 %a) !dbg !10 {
entry:
  %c1 = add i32 20, 22, !dbg !11
  %dead = mul i32 %c1, 3
  %cond = icmp sgt i32 %a, 0, !dbg !12
  br i1 %cond, label %then, label %else
then:
  %res = add i32 %a, %c1, !dbg !13
  ret i32 %res, !dbg !13
else:
  ret i32 0, !dbg !14
}
!11 = !DILocation(line: 2, column: 5, scope: !10)
!12 = !DILocation(line: 3, column: 7, scope: !10)
!13 = !DILocation(line: 4, column: 12, scope: !10)
!14 = !DILocation(line: 6, column: 10, scope: !10)
`;

const SAMPLE_ASM = `fold_test:
  .loc 1 3 7
  test edi, edi
  jle .LBB0_2
  .loc 1 4 12
  lea eax, [rdi + 42]
  ret
.LBB0_2:
  .loc 1 6 10
  xor eax, eax
  ret
`;

describe("LLVM IR parser utilities", () => {
  it("categorizes LLVM IR instructions accurately", () => {
    const counts = analyzeLLVMIR(SAMPLE_IR);
    assert.equal(counts.total, 7);
    assert.equal(counts.arithmetic, 4);
    assert.equal(counts.branch, 3);
    assert.equal(counts.memory, 0);
  });

  it("maps source lines to LLVM IR and assembly lines via !dbg and .loc", () => {
    const map = buildLineMap(SAMPLE_IR, SAMPLE_ASM);
    assert.deepEqual(map["2"].irLines, [4]);
    assert.deepEqual(map["3"].irLines, [6]);
    assert.deepEqual(map["3"].asmLines, [3, 4]);
    assert.deepEqual(map["4"].irLines, [9, 10]);
    assert.deepEqual(map["4"].asmLines, [6, 7]);
  });

  it("extracts basic blocks and successor edges for CFG visualization", () => {
    const cfg = extractCFG(SAMPLE_IR);
    assert.equal(cfg.length, 1);
    assert.equal(cfg[0].name, "fold_test");
    assert.equal(cfg[0].blocks.length, 3);
    assert.deepEqual(cfg[0].blocks[0].successors, ["then", "else"]);
  });

  it("folds integer constants and eliminates trivial dead instructions", () => {
    const opt = runSimpleOptFallback(SAMPLE_IR);
    assert.ok(opt.foldedConstants >= 1);
    assert.ok(opt.llvmIr.includes("42"));
    assert.ok(!opt.llvmIr.includes("%dead = mul"));
  });
});
