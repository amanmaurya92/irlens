#include "InstStatsPass.hpp"

#include "llvm/IR/Instructions.h"
#include "llvm/IR/Module.h"

#include <sstream>

namespace irlens {

std::string InstCategoryCounts::toJson() const {
  std::ostringstream out;
  out << "{"
      << "\"total\":" << total << ","
      << "\"memory\":" << memory << ","
      << "\"branch\":" << branch << ","
      << "\"arithmetic\":" << arithmetic << ","
      << "\"call\":" << call << ","
      << "\"phi\":" << phi << ","
      << "\"other\":" << other
      << "}";
  return out.str();
}

InstCategoryCounts countInstructions(const llvm::Module &M) {
  InstCategoryCounts counts;
  for (const llvm::Function &F : M) {
    if (F.isDeclaration())
      continue;
    for (const llvm::BasicBlock &BB : F) {
      for (const llvm::Instruction &I : BB) {
        ++counts.total;
        if (llvm::isa<llvm::LoadInst>(I) || llvm::isa<llvm::StoreInst>(I) ||
            llvm::isa<llvm::AllocaInst>(I) ||
            llvm::isa<llvm::GetElementPtrInst>(I) ||
            llvm::isa<llvm::AtomicRMWInst>(I) ||
            llvm::isa<llvm::AtomicCmpXchgInst>(I)) {
          ++counts.memory;
        } else if (I.isTerminator()) {
          ++counts.branch;
        } else if (I.isBinaryOp() || I.isUnaryOp() || I.isCast() ||
                   llvm::isa<llvm::CmpInst>(I) ||
                   llvm::isa<llvm::SelectInst>(I)) {
          ++counts.arithmetic;
        } else if (llvm::isa<llvm::CallBase>(I)) {
          ++counts.call;
        } else if (llvm::isa<llvm::PHINode>(I)) {
          ++counts.phi;
        } else {
          ++counts.other;
        }
      }
    }
  }
  return counts;
}

llvm::PreservedAnalyses InstStatsPass::run(llvm::Module &M,
                                           llvm::ModuleAnalysisManager &) {
  const InstCategoryCounts counts = countInstructions(M);
  if (EmitJson_) {
    OS_ << counts.toJson() << "\n";
  } else {
    OS_ << "IRLens InstStats: total=" << counts.total
        << " memory=" << counts.memory << " branch=" << counts.branch
        << " arithmetic=" << counts.arithmetic << " call=" << counts.call
        << " phi=" << counts.phi << " other=" << counts.other << "\n";
  }
  return llvm::PreservedAnalyses::all();
}

} // namespace irlens
