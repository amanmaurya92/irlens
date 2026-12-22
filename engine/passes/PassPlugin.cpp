#include "InstStatsPass.hpp"
#include "SimpleOptPass.hpp"

#include "llvm/Passes/PassBuilder.h"
#include "llvm/Passes/PassPlugin.h"
#include "llvm/Support/raw_ostream.h"

extern "C" LLVM_ATTRIBUTE_WEAK ::llvm::PassPluginLibraryInfo
llvmGetPassPluginInfo() {
  return {
      LLVM_PLUGIN_API_VERSION,
      "IRLensPasses",
      LLVM_VERSION_STRING,
      [](llvm::PassBuilder &PB) {
        PB.registerPipelineParsingCallback(
            [](llvm::StringRef Name, llvm::ModulePassManager &MPM,
               llvm::ArrayRef<llvm::PassBuilder::PipelineElement>) {
              if (Name == "irlens-inst-stats") {
                MPM.addPass(irlens::InstStatsPass(llvm::errs(), false));
                return true;
              }
              if (Name == "irlens-inst-stats-json") {
                MPM.addPass(irlens::InstStatsPass(llvm::errs(), true));
                return true;
              }
              return false;
            });

        PB.registerPipelineParsingCallback(
            [](llvm::StringRef Name, llvm::FunctionPassManager &FPM,
               llvm::ArrayRef<llvm::PassBuilder::PipelineElement>) {
              if (Name == "irlens-simple-opt") {
                FPM.addPass(irlens::SimpleOptPass());
                return true;
              }
              return false;
            });
      }};
}
