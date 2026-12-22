cmake_minimum_required(VERSION 3.20)
project(irlens-engine VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

find_package(LLVM REQUIRED CONFIG)

message(STATUS "Found LLVM ${LLVM_PACKAGE_VERSION}")
message(STATUS "Using LLVMConfig.cmake in: ${LLVM_DIR}")

separate_arguments(LLVM_DEFINITIONS_LIST NATIVE_COMMAND ${LLVM_DEFINITIONS})
add_definitions(${LLVM_DEFINITIONS_LIST})
include_directories(${LLVM_INCLUDE_DIRS} ${CMAKE_CURRENT_SOURCE_DIR}/passes)

# Shared LLVM New Pass Manager plugin (.so / .dylib)
add_library(IRLensPasses SHARED
  passes/InstStatsPass.cpp
  passes/SimpleOptPass.cpp
  passes/PassPlugin.cpp
)
target_compile_features(IRLensPasses PRIVATE cxx_std_20)
set_target_properties(IRLensPasses PROPERTIES PREFIX "")

if(NOT LLVM_ENABLE_RTTI)
  target_compile_options(IRLensPasses PRIVATE -fno-rtti)
endif()

if(APPLE)
  target_link_options(IRLensPasses PRIVATE -undefined dynamic_lookup)
endif()

# Standalone driver executable
add_executable(irlens-driver
  src/driver.cpp
  passes/InstStatsPass.cpp
  passes/SimpleOptPass.cpp
)
target_compile_features(irlens-driver PRIVATE cxx_std_20)

if(NOT LLVM_ENABLE_RTTI)
  target_compile_options(irlens-driver PRIVATE -fno-rtti)
endif()

llvm_map_components_to_libnames(LLVM_LIBS
  core
  irreader
  passes
  support
  analysis
  transformutils
  scalaropts
  instcombine
  target
)
target_link_libraries(irlens-driver PRIVATE ${LLVM_LIBS})

enable_testing()
add_subdirectory(tests)
