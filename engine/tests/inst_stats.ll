; RUN: opt -load-pass-plugin=%irlens_plugin -passes=irlens-inst-stats -disable-output %s 2>&1 | FileCheck %s

define i32 @sum_branch(i32 %a, i32 %b) {
entry:
  %cond = icmp sgt i32 %a, %b
  br i1 %cond, label %then, label %else
then:
  %s = add i32 %a, %b
  ret i32 %s
else:
  ret i32 %b
}

; CHECK: IRLens InstStats: total=5 memory=0 branch=3 arithmetic=2 call=0 phi=0 other=0
