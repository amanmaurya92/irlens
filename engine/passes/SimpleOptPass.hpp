#pragma once

#include "llvm/IR/PassManager.h"

#include <cstdint>

namespace irlens {

struct SimpleOptStats {
  std::uint64_t foldedConstants = 0;
  std::uint64_t simplifiedBranches = 0;
  std::uint64_t removedDeadInsts = 0;
};

/// Lightweight New Pass Manager transformation pass performing:
/// 1. Local constant folding on binary/comparison instructions.
/// 2. Redundant conditional branch folding when the condition is constant.
/// 3. Trivial dead code elimination for side-effect-free unused instructions.
class SimpleOptPass : public llvm::PassInfoMixin<SimpleOptPass> {
public:
  llvm::PreservedAnalyses run(llvm::Function &F,
                              llvm::FunctionAnalysisManager &AM);

  const SimpleOptStats &lastStats() const { return LastStats_; }

private:
  SimpleOptStats LastStats_;
};

} // namespace irlens
