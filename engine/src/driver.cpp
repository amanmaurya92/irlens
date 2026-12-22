#include "InstStatsPass.hpp"
#include "SimpleOptPass.hpp"

#include "llvm/IR/LLVMContext.h"
#include "llvm/IR/Module.h"
#include "llvm/IR/PassManager.h"
#include "llvm/IRReader/IRReader.h"
#include "llvm/Passes/PassBuilder.h"
#include "llvm/Support/CommandLine.h"
#include "llvm/Support/SourceMgr.h"
#include "llvm/Support/raw_ostream.h"

#include <chrono>
#include <iostream>
#include <sstream>
#include <string>

namespace {

llvm::cl::opt<std::string> InputFilename(llvm::cl::Positional,
                                         llvm::cl::desc("<input .ll file>"),
                                         llvm::cl::Required);

llvm::cl::opt<bool> RunSimpleOpt(
    "simple-opt",
    llvm::cl::desc("Run IRLens SimpleOptPass (const fold + branch fold + DCE)"),
    llvm::cl::init(false));

llvm::cl::opt<bool> EmitJson("json",
                             llvm::cl::desc("Emit structured JSON output"),
                             llvm::cl::init(true));

std::string jsonEscape(llvm::StringRef input) {
  std::ostringstream out;
  for (unsigned char c : input) {
    switch (c) {
    case '\"':
      out << "\\\"";
      break;
    case '\\':
      out << "\\\\";
      break;
    case '\b':
      out << "\\b";
      break;
    case '\f':
      out << "\\f";
      break;
    case '\n':
      out << "\\n";
      break;
    case '\r':
      out << "\\r";
      break;
    case '\t':
      out << "\\t";
      break;
    default:
      if (c < 0x20) {
        out << "\\u00";
        const char hex[] = "0123456789abcdef";
        out << hex[(c >> 4) & 0xf] << hex[c & 0xf];
      } else {
        out << static_cast<char>(c);
      }
    }
  }
  return out.str();
}

} // namespace

int main(int argc, char **argv) {
  llvm::cl::ParseCommandLineOptions(
      argc, argv, "IRLens LLVM IR pass runner & JSON telemetry driver\n");

  llvm::LLVMContext Context;
  llvm::SMDiagnostic Err;
  std::unique_ptr<llvm::Module> M =
      llvm::parseIRFile(InputFilename, Err, Context);
  if (!M) {
    Err.print(argv[0], llvm::errs());
    return 1;
  }

  const irlens::InstCategoryCounts before = irlens::countInstructions(*M);
  irlens::SimpleOptStats optStats;

  const auto t0 = std::chrono::steady_clock::now();
  if (RunSimpleOpt) {
    llvm::LoopAnalysisManager LAM;
    llvm::FunctionAnalysisManager FAM;
    llvm::CGSCCAnalysisManager CGAM;
    llvm::ModuleAnalysisManager MAM;

    llvm::PassBuilder PB;
    PB.registerModuleAnalyses(MAM);
    PB.registerCGSCCAnalyses(CGAM);
    PB.registerFunctionAnalyses(FAM);
    PB.registerLoopAnalyses(LAM);
    PB.crossRegisterProxies(LAM, FAM, CGAM, MAM);

    irlens::SimpleOptPass pass;
    for (llvm::Function &F : *M) {
      if (F.isDeclaration())
        continue;
      pass.run(F, FAM);
      optStats.foldedConstants += pass.lastStats().foldedConstants;
      optStats.simplifiedBranches += pass.lastStats().simplifiedBranches;
      optStats.removedDeadInsts += pass.lastStats().removedDeadInsts;
    }
  }
  const auto t1 = std::chrono::steady_clock::now();
  const double passMs =
      std::chrono::duration<double, std::milli>(t1 - t0).count();

  const irlens::InstCategoryCounts after = irlens::countInstructions(*M);

  std::string irOut;
  llvm::raw_string_ostream irStream(irOut);
  M->print(irStream, nullptr);
  irStream.flush();

  if (!EmitJson) {
    llvm::outs() << irOut;
    return 0;
  }

  std::cout << "{"
            << "\"instructionsBefore\":" << before.total << ","
            << "\"instructionsAfter\":" << after.total << ","
            << "\"byCategory\":" << after.toJson() << ","
            << "\"byCategoryBefore\":" << before.toJson() << ","
            << "\"passTimeMs\":" << passMs << ","
            << "\"transformations\":{"
            << "\"foldedConstants\":" << optStats.foldedConstants << ","
            << "\"simplifiedBranches\":" << optStats.simplifiedBranches << ","
            << "\"removedDeadInsts\":" << optStats.removedDeadInsts << "},"
            << "\"llvmIr\":\"" << jsonEscape(irOut) << "\""
            << "}\n";
  return 0;
}
