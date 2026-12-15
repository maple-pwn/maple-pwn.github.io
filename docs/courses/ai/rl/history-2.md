# 第二部分：PPO 与 RLHF 的诞生（2017–2022）

## 1. PPO：成为事实标准算法（2017）

OpenAI 提出 **Proximal Policy Optimization（PPO）**：在策略梯度基础上，通过"裁剪"（clipping）目标函数限制每次更新时新旧策略的偏离幅度，避免 TRPO 那种计算代价高的信任域约束，同时保持训练稳定。PPO 实现简单、调参相对友好、适用于大动作空间，迅速成为工业界默认的 RL 算法——包括后来几乎所有 RLHF 流水线的核心优化器。

> Schulman, J. et al. (2017). Proximal Policy Optimization Algorithms. *arXiv:1707.06347*.

## 2. RLHF 的工程化：InstructGPT（2022）

**OpenAI 的 InstructGPT** 把 RL 第一次系统性地用于对齐语言模型，确立了后来被称为 **RLHF（Reinforcement Learning from Human Feedback）** 的三阶段流水线，至今仍是行业范式：

1. **监督微调（SFT）**：用人工撰写的高质量问答示例微调预训练模型，给出一个"像样"的起点。
2. **奖励模型训练（Reward Model）**：让人类标注员对同一提示下的多个模型回答两两比较打偏好，训练一个奖励模型去预测"人更喜欢哪个回答"。
3. **强化学习优化**：用 PPO 让语言模型针对奖励模型打分做优化，同时加一个 **KL 惩罚项**，约束新策略不要离 SFT 模型太远——防止训练不稳定，也防止模型"钻营"奖励模型漏洞而丢失原有知识（reward hacking 的早期对策）。

RLHF 解决的核心问题：语言生成质量这种"好不好"的标准是不可微的、主观的，无法直接写成监督学习的损失函数，但可以通过人类的两两偏好比较来逼近。这一步让语言模型从"补全文本"变成"听指令、给有用回答"。

> Ouyang, L. et al. (2022). Training language models to follow instructions with human feedback. *NeurIPS*.

## 3. ChatGPT 与 RLHF 的大规模验证（2022 年底起）

ChatGPT 公开发布，证明 RLHF 训练出的模型在真实世界大规模产品中可用、可控、受欢迎。此后 Claude、Gemini 等主流对话模型都采用 RLHF（或其变体）作为对齐阶段的核心方法。RL 第一次不再局限于游戏/仿真 demo，而是直接服务于每天被数以亿计用户使用的产品。

## 这一阶段的意义

- **PPO** 把"策略梯度稳定训练"这个工程问题基本解决，成为后续十年 RL 应用的默认引擎。
- **RLHF** 把 RL 的应用场景从"有明确数值奖励的游戏"扩展到"奖励本身需要从人类偏好里学出来"的开放任务——这是质的跃迁：RL 开始处理没有客观对错、只有"更好/更差"的主观目标。
- 局限也在这里埋下：奖励模型是对人类偏好的近似，训练目标单一（标量奖励），容易被"钻营"（reward hacking），且人工标注昂贵、慢、规模受限——这些问题催生了后续的 RLAIF、DPO、RLVR 等方向（见 `03-大模型时代的RL.md`）。

下一阶段：RLHF 规模化、RL 被用来直接提升"推理"能力（而非仅仅对齐风格），以及 DeepSeek-R1/GRPO 引发的 2025 年 RL 热潮。
