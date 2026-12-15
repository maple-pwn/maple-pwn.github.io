# Agent Swarm（Kimi K2.5）

## 摘要

- 本文从单 Agent、双 Agent 协同与 Multi Agent 三类范式切入，说明 Agent 可以由大模型、工具与协作关系共同构成。
- Agent Swarm 将不同领域的检索任务拆分给多个子 Agent 并行执行，以提升多任务场景下的执行效率。
- 原文中的五张流程图与架构图均按飞书页面中的位置内嵌。

## 来源

- 飞书原文：Agent Swarm（KIMI K2.5）

## 完整原文
⚽
回顾传统的Agent范式
单Agent
Agent = LLM + Tools
双Agent协同
Agent = Planner + Executor（LLM + Multi Tools）
Multi Agent
Agent as Tools(subagent之间无交互)
![](images/swarm-01.png)
有向图模式（subagent相互协同）
![](images/swarm-02.png)
🎨
Agent Swarm（KIMI K2.5）（并行执行，解决执行效率问题）
举个例子
我想让模型帮我分别搜索10篇领域1、领域2和领域3的论文。<br>
顺序执行场景
![](images/swarm-03.png)
Agent Swarm场景
![](images/swarm-04.png)
Agent Swarm架构
![](images/swarm-05.png)
