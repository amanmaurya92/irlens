#pragma once

#include "llvm/IR/PassManager.h"
#include "llvm/Support/raw_ostream.h"

#include <cstdint>
#include <string>

namespace irlens {

struct InstCategoryCounts {
  std::uint64_t total = 0;
  std::uint64_t memory = 0;
  std::uint64_t branch = 0;
  std::uint64_t arithmetic = 0;
  std::uint64_t call = 0;
  std::uint64_t phi = 0;
  std::uint64_t other = 0;

  std::string toJson() const;
};

InstCategoryCounts countInstructions(const llvm::Module &M);

/// New Pass Manager analysis/printer pass that classifies LLVM IR instructions
/// into memory, branch, arithmetic, call, phi, and other categories.
class InstStatsPass : public llvm::PassInfoMixin<InstStatsPass> {
public:
  explicit InstStatsPass(llvm::raw_ostream &OS = llvm::errs(),
                         bool EmitJson = false)
      : OS_(OS), EmitJson_(EmitJson) {}

  llvm::PreservedAnalyses run(llvm::Module &M,
                              llvm::ModuleAnalysisManager &AM);

private:
  llvm::raw_ostream &OS_;
  bool EmitJson_;
};

} // namespace irlens
