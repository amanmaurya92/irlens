; RUN: opt -load-pass-plugin=%irlens_plugin -passes=irlens-simple-opt -S %s | FileCheck %s

define i32 @fold_and_dce() {
entry:
  %c1 = add i32 20, 22
  %dead = mul i32 %c1, 3
  %cond = icmp eq i32 %c1, 42
  br i1 %cond, label %taken, label %dead_bb

taken:
  ret i32 %c1

dead_bb:
  ret i32 0
}

; CHECK-LABEL: define i32 @fold_and_dce()
; CHECK-NOT: %dead =
; CHECK: br label %taken
; CHECK: ret i32 42
