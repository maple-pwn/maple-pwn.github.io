"""统一的 eval 内核环境引导脚本。
用法：在 eval(language="py") 的独立 cell 里运行 `%load "code/setup.py"`（从笔记目录运行）。
之后 numpy / torch / gymnasium 均可直接 import，CartPole-v1 已验证可用。
"""
import sys, os

_VENV_SITE = os.path.abspath(f".venv/lib/python{sys.version_info.major}.{sys.version_info.minor}/site-packages")
if os.path.isdir(_VENV_SITE) and _VENV_SITE not in sys.path:
    sys.path.insert(0, _VENV_SITE)

import numpy as np
import torch
import gymnasium as gym

torch.manual_seed(0)
np.random.seed(0)

ENV_ID = "CartPole-v1"

print(f"[setup] numpy={np.__version__} torch={torch.__version__} gymnasium={gym.__version__} env={ENV_ID}")
