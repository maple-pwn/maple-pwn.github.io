# RAG 第二篇 · 检索优化

## 流程优化

### 1️⃣ 问题复杂度判断
判断问题是否需要拆解成多个子问题
**处理逻辑**：

- **复杂问题**：包含多个方面或者一次查询无法覆盖答案
- **简单问题**：单一明确的查询需求

---

### 2️⃣ 查询优化模块
将用户原始问题转化为更适合检索的表达形式
**三种策略**：

#### 查询改写
将口语化问题转为专业术语

#### 假设文档生成
让模型根据问题生成相关文档，和原始问题拼接后查询

#### 多查询生成
从不同角度生成查询变体

---

### 3️⃣ 混合检索
从多个维度（语义+关键词）查找相关文档
**检索方式**：

| 检索类型 | 原理 | 优势 |
| --- | --- | --- |
| **向量检索** | 语义相似度匹配 | 理解同义词和语义关系 |
| **BM25检索** | 关键词精确匹配 | 捕获专业术语和特定词汇 |

**检索参数**：

- `k=3`：每种方法各检索3个文档
- 结果合并后去重，通常得到3-6个候选文档

---

### 4️⃣ 上下文扩展
不仅返回匹配的文档块，还包含其前后相邻的文档块

- 单个文档块可能信息不完整
- 前后文档提供更完整的上下文
- 缓解因分块导致的信息割裂

---

### 5️⃣ 重排序模块
使用专门的重排序模型对检索结果重新打分排序
**工作原理**：

1. 将用户问题和每个候选文档一起送入重排序模型
2. 模型计算问题与文档的相关性分数（0-1之间）
3. 按分数从高到低排序
4. 选择Top-N个最相关的文档

---

### 6️⃣ 智能追问
当检索到的信息不足以回答问题时，生成澄清性问题
**触发条件**：

- 重排序分数低于阈值
- 文档内容与问题相关性不高
- 问题表述模糊

---

### 7️⃣ 用户反馈与知识库更新
根据用户反馈持续优化知识库，提升未来回答质量
**工作流程**：<br>
系统返回答案后，收集用户反馈：

- **满意**：标记为高质量问答对，写入知识库
- **不满意**：用户可以提供正确答案
- **修正**：用户修改答案后确认

---

**完整流程图如下：**

```mermaid
flowchart TD
    %% 节点定义
    Start[用户提问] --> Complexity{问题复杂度判断}

    %% 复杂问题分支
    Complexity -->|复杂问题| Decompose[问题分解模块]
    Decompose --> Sub1[子问题1]
    Decompose --> Sub2[子问题2]
    Decompose --> SubN[子问题N...]

    Sub1 --> Opt1[查询优化]
    Sub2 --> Opt2[查询优化]
    SubN --> OptN[查询优化]

    Opt1 & Opt2 & OptN --> ParallelStart(( ))

    Complexity -->|简单问题| SimpleOpt[查询优化]
    SimpleOpt --> ParallelStart

    subgraph 查询优化
        direction TB
        Rewrite[查询改写]
        BackPrompt[假设文档生成]
        MultiQuery[多查询生成]
    end

    ParallelStart --> Rewrite
    ParallelStart --> BackPrompt
    ParallelStart --> MultiQuery

    Rewrite & BackPrompt & MultiQuery --> Hybrid[混合检索]

    Hybrid --> Vector[向量检索]
    Hybrid --> BM25[BM25检索]

    Vector & BM25 --> Merge[结果合并去重]
    Merge --> Context[上下文扩展]
    Context --> Rerank[重排序模块]
    Rerank --> TopN[Top-N文档]

    TopN --> NeedFollow{需要追问?}

    NeedFollow -->|是| GenerateFollow[生成追问]
    GenerateFollow --> ReturnFollow[返回追问列表]
    ReturnFollow --> UserFeedback[用户反馈]

    NeedFollow -->|否| GenerateAnswer[生成答案]

    GenerateAnswer --> IsDecompose{是否分解?}

    IsDecompose -->|是| Combine[综合子问题答案]
    IsDecompose -->|否| Direct[直接回答]

    Combine & Direct --> FinalAnswer[返回最终答案]
    FinalAnswer --> UserFeedback[用户反馈]

    UserFeedback -->|不满意/修正| Correct[用户提供正确答案]
    UserFeedback -->|满意| WriteKB[写入知识库]

    Correct --> WriteKB
    WriteKB --> UpdateVector[更新向量库]
    UpdateVector --> UpdateBM25[更新BM25索引]
    UpdateBM25 --> Log[记录反馈日志]
    Log --> End[结束]

    classDef decision fill:#f0f0f0,stroke:#333,stroke-width:2px
    classDef process fill:#e6f3ff,stroke:#333
    classDef startend fill:#ffe6e6,stroke:#333
    classDef feedback fill:#ffe6f5,stroke:#333

    class Complexity,NeedFollow,IsDecompose decision
    class Start,End startend
    class UserFeedback1,UserFeedback2,Correct feedback
    class ParallelStart invisible

```
