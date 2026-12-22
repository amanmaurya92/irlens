import os
import lit.formats

config.name = "IRLens"
config.test_format = lit.formats.ShTest(True)
config.suffixes = [".ll"]
config.test_source_root = os.path.dirname(__file__)
config.substitutions.append(("%irlens_plugin", os.environ.get("IRLENS_PLUGIN", "IRLensPasses.so")))
