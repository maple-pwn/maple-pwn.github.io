# RL 笔记索引

## 发展史（概览，不含推导）

- [RL 史 1 — 奠基与经典RL](history-1.md)：1950s–2010s，数学基础、经典算法、游戏里程碑
- [RL 史 2 — 深度RL与RLHF](history-2.md)：2013–2022，深度学习结合RL、PPO、RLHF诞生
- [RL 史 3 — 大模型时代的RL](history-3.md)：2022–2025，DeepSeek-R1与GRPO、RLVR、智能体RL、2026展望

## 算法精读系列（数学推导与代码示例）

示例使用 CartPole-v1 和 FrozenLake-v1。安装 NumPy、PyTorch 和 Gymnasium 后可[下载环境初始化脚本](code/setup.py)，在 Jupyter 中运行 `%run code/setup.py`。

- [RL 1 — MDP 与贝尔曼方程](mdp.md)：MDP定义、回报与折扣、价值函数、贝尔曼期望/最优方程推导、优势函数
- [RL 2 — Q-learning 到 DQN](dqn.md)：TD更新规则、收敛性、经验回放、目标网络（含"去掉目标网络"对照实验）
- RL 3 — 策略梯度 REINFORCE 到 Actor-Critic：策略梯度定理、baseline、GAE —— 待写
- RL 4 — TRPO 与 PPO 完整推导：信任域、重要性采样、裁剪目标 —— 待写
- RL 5 — RLHF 完整流程：SFT + 奖励模型(Bradley-Terry) + PPO 在 LLM 上的具体形式 —— 待写
- RL 6 — GRPO 及 2025 变体：GSPO/DAPO/BAPO/ARPO —— 待写

## 代码

本页提供环境初始化脚本。下列两个实验脚本仅在原笔记中提及，未随笔记收录。

- `code/setup.py`：eval 内核环境引导（numpy/torch/gymnasium）
- `code/rl2_qlearning_frozenlake.py`：表格 Q-learning
- `code/rl2_dqn_cartpole.py`：DQN + 目标网络消融实验
