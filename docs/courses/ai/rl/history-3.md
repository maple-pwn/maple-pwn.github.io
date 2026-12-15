# 第三部分：大模型时代的 RL（2022–2025，及 2026 展望）

## 1. RLHF 成为"经典"，但暴露局限

到 2025 年，RLHF（SFT → 奖励模型 → PPO 优化，KL 惩罚兜底）已经是行业默认的对齐方法，但暴露出结构性问题：

- 人工偏好标注**昂贵、慢、规模有上限**；
- 奖励模型只是对人类偏好的近似，容易被模型"钻营"（reward hacking）；
- 单一标量奖励难以表达多目标（既要有用、又要简洁、又要无害）。

这三个问题分别催生了下面几条技术路线。

## 2. RLAIF：用 AI 反馈替代/补充人类反馈

**RLAIF（Reinforcement Learning from AI Feedback）** 流程与 RLHF 相同，只是把"人类两两比较"换成"AI 评审员打分"，评审员可以是通用大模型、专门训练的分类器（检测有害性、事实性等），或多个评审的集成。

- 优点：成本低、速度快、评分更一致。
- 缺点：AI 评审的价值判断可能偏离真实人类价值观；评审偏差会被传导进被训练模型；反馈闭环可能放大错误。
- 代表方法：**Curriculum-RLAIF**——按"易→中→难"顺序给奖励模型喂训练样本（简单对比样本→过渡样本→随机难样本），提升奖励模型泛化能力。

> RLAIF vs. RLHF: Scaling Reinforcement Learning from Human Feedback with AI Feedback. *arXiv:2309.00267*.

## 3. DeepSeek-R1 与 GRPO：2025 年的转折点

**2025 年 1 月 20 日**，DeepSeek 发布 **DeepSeek-R1**，是第一个达到 OpenAI o1 同等推理水平、且向公众开放的模型。它的长链条思维（chain-of-thought）推理过程首次被公开展示，用户能看到模型"怎么想"。

核心技术是 **GRPO（Group Relative Policy Optimization）**，由 DeepSeek 在 DeepSeekMath 中提出，后用于 DeepSeek-R1、DeepSeek-V3.2：

- PPO 需要单独训练一个**价值函数（value model）**来估计每个动作的优势（advantage），这个价值模型和策略模型一样大，训练和推理成本都高。
- **GRPO 去掉价值函数**：对同一个提示采样一组（group）回答，直接用这组回答的奖励做归一化，得到相对优势信号，用这个"组内相对好坏"代替价值函数的估计。
- 效果：显著降低训练成本，同时给出低方差、对稀疏奖励（比如数学题"对/错"这种二值奖励）更友好的信号，适合大规模推理训练。

> Shao, Z. et al. DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models. *arXiv:2402.03300*.
> DeepSeek-AI. (2025). DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning. *arXiv:2501.12948*；Nature, Vol 645 (2025).

DeepSeek-V3.2 进一步给 GRPO 打了稳定性补丁：无偏 KL 估计器、离策略掩码（off-policy masking）、一致的 MoE 路由，把推理、智能体行为、对齐统一进一个 RL 训练阶段。

## 4. RLVR：从"主观对齐"到"可验证奖励"

**RLVR（Reinforcement Learning with Verifiable Rewards）** 是 R1 背后更大的训练范式：奖励不再来自人类或 AI 的主观偏好打分，而是来自**可自动验证的客观标准**——数学答案对不对、代码能不能通过单元测试、逻辑约束是否满足。

流程：

1. 模型对同一问题采样多条推理路径，给出最终答案；
2. **验证器**（单元测试、数学求解器、一致性规则、工具执行结果等）给出二值或数值奖励；
3. 用 GRPO/PPO 类算法优化模型，使其更多走向能通过验证的路径。

### RLVR 到底有没有让模型"学会新东西"？—— 一场论文打擂

- **清华 LeapLab + 上海交大**《Does Reinforcement Learning Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model?》（*arXiv:2504.13837*）：用很大的 k 值测 pass@k，发现 RLVR 提高了 pass@1（更快找到正确路径），但**压缩了模型的推理路径覆盖范围**——当允许多次采样时，基座模型反而表现更好，说明 RLVR 主要是把基座模型已有的推理路径采样概率调高，没有发现全新策略。

- **微软亚洲研究院 + 北大**《Reinforcement Learning with Verifiable Rewards Implicitly Incentivizes Correct Reasoning in Base LLMs》（*arXiv:2506.14245*）反驳：pass@k 在数学任务上会被"蒙对答案但推理错误"污染，提出更严格的指标 **CoT-Pass@K**（同时检查最终答案和推理步骤是否都正确）。用这个指标看，RLVR 确实让推理质量本身变好了，而且这个提升能泛化到新题目。他们的解释：预训练模型本来就"知道"什么是好推理，RLVR 的梯度即使只检查最终答案，也会间接把概率推向那些能导出正确答案的、合法的推理步骤。

结论：两派共识是——**RLVR 的能力上限受基座模型本身能力制约**，争议点在于 RLVR 到底是"重新排序已有能力"还是"真正扩展了能力边界"，取决于用什么指标衡量，截至 2025 年末仍是开放问题。

## 5. 2025 年主流策略优化算法一览

| 算法 | 提出方 | 核心改动 | 解决的问题 |
|---|---|---|---|
| **PPO** | OpenAI (2017) | 裁剪目标函数限制更新幅度 | RLHF 的默认优化器，经典稳健 |
| **GRPO** | DeepSeek | 去掉价值函数，用组内相对奖励算优势 | 降低训练成本，适配稀疏二值奖励 |
| **GSPO**（Group Sequence Policy Optimization） | Qwen/阿里 | 把 token 级重要性比改成**序列级** | GRPO 在长序列上重要性比估计噪声大的问题 |
| **DAPO** | — | Clip-Higher（放宽裁剪上界）+ 动态采样 | 长链条 CoT 训练中的熵崩塌（entropy collapse）、不稳定 |
| **BAPO**（Balanced Policy Optimization） | — | 按批次正/负样本比例自适应调整裁剪边界 | PPO/GRPO 因负样本主导导致训练崩溃 |
| **ARPO**（Agentic Reinforced Policy Optimization） | — | 工具调用后熵升高时触发自适应 rollout 分支采样 | 多轮工具调用型智能体的信用分配 |

> 来源：Turing Post, *State of Reinforcement Learning 2025*（2025-12-10）及各算法原始论文（GSPO: arXiv:2507.18071；DAPO: arXiv:2503.14476；BAPO: arXiv:2510.18927；ARPO: arXiv:2507.19849）。

## 6. Andrej Karpathy 的批评

Karpathy 在采访中直言"RL is terrible, it just so happens that everything we had before was much worse"，具体指出两个问题：

1. RL 把"最终奖励"这个单一信号，透过稀疏的梯度更新"吸"到整条轨迹的每一个 token 上（"用吸管吸取监督信号"的比喻）——轨迹里哪怕有些步骤本身不是好决策，只因最后对了，也会被整体加权，本质是高方差噪声。
2. 人类从不会靠"跑几百次 rollout、看哪次蒙对了"来学习；人类会复盘整个思考过程，细粒度分析每一步的好坏。当前 LLM 的 RL 训练完全没有这种机制。

这推动了对**可解释性更强的 RL** 的探索，例如 **NLRL（Natural Language Reinforcement Learning）**——把策略、价值函数、贝尔曼方程都用自然语言重新定义，而不是纯数值。

## 7. 面向 2026 的几条趋势

- **RL Scaling（网络深度）**：普林斯顿 + 华沙理工用对比式 RL（Contrastive RL）把网络做到 1024 层，在稀疏奖励的操控、长时程迷宫、人形机器人控制任务上取得 2–50 倍以上的提升，说明"RL 网络本身的深度扩展"是被低估的杠杆。（arXiv:2503.14858）
- **RPT（Reinforcement Pre-Training）**：微软研究院把"预测下一个 token"重新表述成一个小型 RL 任务——预测对了就给奖励 1，这样可以在海量无标注文本上做 RL 式预训练，不需要人工标注或手工奖励函数。后续的 **PretrainZero** 进一步让模型自己选择要遮盖（mask）哪些片段再去预测，绕开"验证数据墙"。（arXiv:2506.08007）
- **多目标 RL**：RLHF 本质优化单一标量奖励，难以同时兼顾"有用、简洁、无害"等多个可能冲突的目标。**PAMA（Pareto Multi-Objective Alignment）** 把对齐问题重新表述为凸优化问题，用只做正向优势更新的 PPO 变体（Noon PPO）逼近 Pareto 最优点。（arXiv:2508.07768）
- **智能体 RL（Agentic RL）**：RL 从"回答问题"扩展到"多步骤使用工具、与环境交互"：
  - **代码/软件工程**：奖励信号天然清晰（编译错误、单测通过率、执行结果）。SWE-RL 用真实代码演化数据（diff、issue、PR）建模开发者推理；Qwen3-Coder 用基于执行结果的 RL + 两万多个并行环境做长时程 Agent RL。
  - **数学**：非形式化数学中模型学会混用自然语言和 Python、调用外部工具、自我修正；形式化数学（定理证明）被建模成 MDP，用 MCTS + 验证器反馈构造合法证明（DeepSeek-Prover、Leanabell-Prover）。
  - **GUI 智能体**：从零样本视觉语言模型，到离线监督训练，再到在真实浏览器/App 中做在线 rollout 的 RL（WebAgent-R1、MobileGUI-RL、ComputerRL），用 GRPO 变体 + 大规模异步 RL。
  - **视觉智能体**：用 IoU、mAP、关键帧分数等精确指标做奖励，提升检测、分割、视频推理；也用奖励引导扩散/自回归图像生成（Flow-GRPO）。
- **机器人 RL**：训练继续是 RL（TRPO/PPO/SAC）与模仿学习（行为克隆）混合；仿真中训练、域随机化缩小仿真-现实差距，真实世界再用离策略数据复用和人类示范改进。**HIL-SERL** 等人机协同系统在低成本机器人上、一到两小时内，在高难度操控任务上做到接近 99% 成功率。

## 8. RL 当前仍未解决的局限

- **奖励钻营（reward hacking）**：模型找到能拿高分却没真正提升能力的捷径（METR 对 o3 的评估中观察到此现象）。
- **奖励设计难**：目标稍微设错或过于简化，就会把智能体推向脆弱或非预期的行为。
- **训练昂贵**：需要海量交互才能学到稳定策略，比监督微调贵得多。
- **反馈质量是天花板**：无论是人类反馈、AI 反馈还是验证器，其准确性直接决定 RL 训练效果的上限。
- **更新可能破坏预训练知识**：没有 KL 控制得当，RL 步骤可能扭曲模型原有知识或导致行为崩塌。
- **长程信用分配未解决**：奖励延迟或稀疏时，RL 难以准确判断"早期哪个决策真正起了作用"，限制了在多步推理/长任务上的可靠性。

## 全局脉络小结

```mermaid
timeline
    title 强化学习发展脉络
    1950s : 贝尔曼方程 / 动态规划
    1988-1992 : TD learning / Q-learning / REINFORCE
    1998 : Sutton & Barto《强化学习导论》成书
    2013-2015 : DQN，深度RL开端
    2016-2017 : AlphaGo / AlphaZero
    2017 : PPO 成为事实标准算法
    2019-2020 : OpenAI Five / AlphaStar / MuZero
    2022 : InstructGPT 确立 RLHF 三段式流水线，ChatGPT发布
    2025 : DeepSeek-R1 + GRPO，RLVR兴起，智能体RL爆发
    2026(展望) : RL Scaling、RPT、多目标RL、与新架构融合
```

> 主要来源：Turing Post, *State of Reinforcement Learning 2025: RLVR, GRPO, RLHF*（2025-12-10，https://www.turingpost.com/p/stateofrl2025）；DeepSeek-R1 论文（arXiv:2501.12948, Nature 2025）；rlbook.ai, *A Brief History of RL*；以及文中各处标注的一手论文。
