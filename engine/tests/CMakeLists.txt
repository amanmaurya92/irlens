add_test(
  NAME irlens_driver_smoke
  COMMAND irlens-driver --simple-opt ${CMAKE_CURRENT_SOURCE_DIR}/simple_opt.ll
)

add_test(
  NAME irlens_inst_stats_smoke
  COMMAND irlens-driver ${CMAKE_CURRENT_SOURCE_DIR}/inst_stats.ll
)
