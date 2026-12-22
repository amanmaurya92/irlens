#include "SimpleOptPass.hpp"

#include "llvm/Analysis/ConstantFolding.h"
#include "llvm/IR/BasicBlock.h"
#include "llvm/IR/Constants.h"
#include "llvm/IR/Function.h"
#include "llvm/IR/IRBuilder.h"
#include "llvm/IR/Instructions.h"
#include "llvm/Transforms/Utils/Local.h"

#include <vector>

namespace irlens {

llvm::PreservedAnalyses SimpleOptPass::run(llvm::Function &F,
                                           llvm::FunctionAnalysisManager &) {
  LastStats_ = {};
  bool changed = false;

  const auto &DL = F.getParent()->getDataLayout();

  // Pass 1: Constant fold eligible instructions.
  std::vector<llvm::Instruction *> toErase;
  for (llvm::BasicBlock &BB : F) {
    for (llvm::Instruction &I : BB) {
      if (llvm::Constant *C = llvm::ConstantFoldInstruction(&I, DL)) {
        I.replaceAllUsesWith(C);
        toErase.push_back(&I);
        ++LastStats_.foldedConstants;
        changed = true;
      }
    }
  }
  for (llvm::Instruction *I : toErase) {
    I->eraseFromParent();
  }

  // Pass 2: Fold conditional branches with constant i1 conditions.
  for (llvm::BasicBlock &BB : F) {
    auto *BI = llvm::dyn_cast<llvm::BranchInst>(BB.getTerminator());
    if (!BI || !BI->isConditional())
      continue;
    auto *Cond = llvm::dyn_cast<llvm::ConstantInt>(BI->getCondition());
    if (!Cond)
      continue;

    llvm::BasicBlock *Taken =
        Cond->isOne() ? BI->getSuccessor(0) : BI->getSuccessor(1);
    llvm::BasicBlock *NotTaken =
        Cond->isOne() ? BI->getSuccessor(1) : BI->getSuccessor(0);

    NotTaken->removePredecessor(&BB);
    llvm::IRBuilder<> Builder(BI);
    Builder.CreateBr(Taken);
    BI->eraseFromParent();
    ++LastStats_.simplifiedBranches;
    changed = true;
  }

  // Pass 3: Iterative trivial dead-code elimination.
  bool localChanged = true;
  while (localChanged) {
    localChanged = false;
    std::vector<llvm::Instruction *> deadInsts;
    for (llvm::BasicBlock &BB : F) {
      for (llvm::Instruction &I : BB) {
        if (llvm::isInstructionTriviallyDead(&I)) {
          deadInsts.push_back(&I);
        }
      }
    }
    for (llvm::Instruction *I : deadInsts) {
      I->eraseFromParent();
      ++LastStats_.removedDeadInsts;
      localChanged = true;
      changed = true;
    }
  }

  return changed ? llvm::PreservedAnalyses::none()
                 : llvm::PreservedAnalyses::all();
}

} // namespace irlens
