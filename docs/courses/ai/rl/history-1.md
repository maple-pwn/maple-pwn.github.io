# 第一部分：奠基与经典强化学习（1950s–2010s）

## 1. 数学基础：动态规划与贝尔曼方程（1950s）

**Richard Bellman** 提出动态规划，给出了贝尔曼方程——用递归方式把"长期最优决策"分解成"当前最优动作 + 后续价值"，是 RL 几乎所有价值函数方法的数学根基。他同时提出了"维度灾难"（curse of dimensionality）概念，指出状态空间随维度指数膨胀的问题，这个问题到深度学习出现才被真正缓解。

> Bellman, R. (1957). *Dynamic Programming*. Princeton University Press.

## 2. 时序差分学习 TD-Learning（1988）

**Richard Sutton** 发表 TD learning 论文：不必等一整个回合（episode）结束才更新价值估计，每走一步就用下一步的估计值"自举"（bootstrap）更新当前估计。这是 RL 区别于纯监督学习和动态规划的关键思想——从不完整的经验序列里在线学习。

> Sutton, R. (1988). Learning to predict by the methods of temporal differences. *Machine Learning*, 3(1), 9-44.

## 3. Q-Learning（1989）

**Chris Watkins** 博士论文提出 Q-learning：一个无需环境模型（model-free）、仅凭状态-动作对的 Q 值更新规则就能学到最优策略的算法。1992 年与 Peter Dayan 合作给出收敛性证明。Q-learning 是"基于价值"（value-based）RL 流派的基石，后来深度 Q 网络（DQN）直接继承了这套框架。

> Watkins, C. (1989). *Learning from Delayed Rewards*. PhD thesis, Cambridge University.
> Watkins, C. & Dayan, P. (1992). Q-learning. *Machine Learning*, 8, 279-292.

## 4. REINFORCE：策略梯度的起点（1992）

与基于价值的路线并行，**策略梯度**（policy gradient）流派直接对策略参数求梯度、朝提升期望回报的方向更新，不需要显式学一个价值函数。REINFORCE 算法是这条路线的奠基工作，后来的 TRPO、PPO、GRPO 都是它的后代。

## 5. TD-Gammon：自我对弈的早期验证（1992）

IBM 的 **Gerald Tesauro** 用 TD learning 训练西洋棋（backgammon）程序 TD-Gammon，通过自我对弈学习，棋力逼近当时世界顶尖人类选手，并发现了一些后来被人类棋手采纳的新策略。这是"自我对弈 + 时序差分"这套后来在 AlphaGo 系列中发挥威力的范式的早期证明。

> Tesauro, G. (1995). Temporal difference learning and TD-Gammon. *Communications of the ACM*, 38(3), 58-68.

## 6. 《强化学习：导论》成书（1998，第二版 2018）

**Sutton & Barto** 出版 *Reinforcement Learning: An Introduction*，把行为主义心理学、动态规划、最优控制、神经网络这几条线统一成一套完整的形式化语言（MDP、价值函数、策略、探索-利用权衡等），成为该领域事实上的标准教材。两人因此获得 2024 年图灵奖。

> Sutton, R. & Barto, A. (1998, 2nd ed. 2018). *Reinforcement Learning: An Introduction*. MIT Press.

## 7. 深度 Q 网络 DQN：深度学习与 RL 的结合（2013 / 2015）

DeepMind 把深度神经网络和 Q-learning 结合：

- **2013 年**工作坊论文：首次展示端到端从原始像素学习玩 7 款 Atari 游戏，引入**经验回放**（experience replay）稳定训练。
- **2015 年** *Nature* 论文：扩展到 49 款游戏，加入**目标网络**（target network）进一步稳定训练，用单一架构在许多游戏上达到人类水平甚至更强。

这被视为"深度强化学习"（Deep RL）时代的开端。

> Mnih, V. et al. (2013). Playing Atari with Deep Reinforcement Learning. *arXiv:1312.5602*.
> Mnih, V. et al. (2015). Human-level control through deep reinforcement learning. *Nature*, 518, 529-533.

## 8. AlphaGo 击败李世石（2016）

DeepMind 的 **AlphaGo** 结合蒙特卡洛树搜索（MCTS）与深度神经网络（策略网络+价值网络，用 RL 训练），击败围棋世界冠军李世石——此前围棋被认为是 AI 数十年内无法攻克的领域。"神之一手"（Move 37）成为标志性事件。

> Silver, D. et al. (2016). Mastering the game of Go with deep neural networks and tree search. *Nature*, 529, 484-489.

## 9. AlphaZero：从零自学（2017）

**AlphaZero** 完全抛弃人类棋谱和手工特征，仅通过自我对弈从零学会国际象棋、将棋、围棋，并在 DeepMind 内部测试中击败当时顶级的 Stockfish（需注意是特定赛制和算力条件下的内部对局）。证明了"通用 RL 算法 + 自我对弈"可以在多个领域复现超人表现，不依赖领域特定的人类知识。

> Silver, D. et al. (2017). Mastering Chess and Shogi by Self-Play with a General Reinforcement Learning Algorithm. *arXiv:1712.01815*.

## 10. 复杂多人游戏：OpenAI Five 与 AlphaStar（2019）

RL 开始征服更复杂的多智能体、长时间尺度、不完全信息博弈：

- **OpenAI Five** 在 Dota 2 中击败世界冠军队伍；
- **DeepMind AlphaStar** 在《星际争霸 II》中达到宗师（Grandmaster）水平。

## 11. MuZero：学习自己的环境模型（2020）

**MuZero** 不被告知游戏规则，而是自己学习一个环境模型，再基于这个学到的模型做规划，同时掌握 Atari、围棋、国际象棋、将棋。它仍然依赖环境提供观测、奖励和合法动作信息，但去掉了"给定规则"这个假设，是基于模型（model-based）RL 的里程碑。

> Schrittwieser, J. et al. (2020). Mastering Atari, Go, Chess and Shogi by Planning with a Learned Model. *Nature*, 588, 604-609.

## 这一阶段的主线

| 维度 | 内容 |
|---|---|
| 理论基石 | 贝尔曼方程、MDP、TD learning、Q-learning、策略梯度 |
| 两大算法流派 | 基于价值（Q-learning→DQN）vs. 基于策略（REINFORCE→TRPO→PPO） |
| 验证场景 | 游戏（backgammon→Atari→围棋→Dota2→星际）：奖励清晰、仿真快、可客观评测 |
| 关键转折 | 2013年 DQN 证明"深度学习 + RL"可行，开启深度RL时代 |
| 局限 | 这一阶段的 RL 几乎全部面向"游戏/仿真环境"，尚未进入真实世界产品 |

下一阶段（见 `02-深度RL与RLHF.md`）：RL 算法本身的工程化（PPO），以及 RL 第一次被用来"对齐"语言模型，走出游戏世界。
