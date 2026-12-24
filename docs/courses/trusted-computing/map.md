# 系统安全与可信计算 · 知识地图

## 复习提示

!!! note "复习优先级"
    按《课程总结》标红的考点分级。P0 为必考核心，P1 为重点理解，P2 为了解扫读。第三章课件待补。

## 模块一：安全基础与攻防认知（Ch01–Ch02 · P1）

- **CIA 三属性**：机密性 · 完整性 · 可用性 ｜ **六大目的**：进不来 · 拿不走 · 看不懂 · 改不了 · 不泄露 · 走不脱
- **动态模型**：`P2DR`（Policy 为核心） vs `PDRR`（增补 Restore：打补丁清后门 + 数据恢复）
- **攻防主线**：侦察 → 扫描 → 利用 → 提权 → 维持/清痕 ｜ **Fuzzing 4 局限**：访控 · 逻辑 · 多阶段 · 深层前置条件

## 模块二：身份认证与访问控制（Ch03–Ch04 · P0 核心）

- **BLP（保秘密）**：不上读 $L(O) \le L(S)$ · 不下写 $L(S) \le L(O)$ ｜ **Biba（保干净）**：不下读 · 不上写
- **SELinux**：LSM 框架（DAC 之后/资源之前）+ TE 类型强制 + 标签随 **inode** 走 ｜ **AppArmor**：路径驱动（易绕过）
- **演进**：DAC → MAC → RBAC（需会话激活，非 DAC） → ABAC（动态属性） → 零信任（NIST SP 800-207）

## 模块三：TPM 可信计算核心主线（Ch05–Ch08 · P0 必考）

- **三大信任根**：`RTM`（CRTM 软件起点） · `RTS`（PCR + SRK） · `RTR`（PCR + AIK，根为 EK） ｜ **PCR 扩展**：`New = Hash(Old || Val)`（顺序敏感、只能 Extend）
- **TSS 2.0**：`FAPI → ESAPI → SAPI → TCTI → TAB/RM（句柄虚化） → FIFO/CRB` ｜ **授权会话**：口令（明文）· HMAC（可审计）· 策略 EA（**不可审计**）
- **IMA & 证明**：默认扩 `PCR 10`（首条 `boot_aggregate` 汇总 PCR0–7）+ `EVM(security.evm)` ｜ **远程证明**：Nonce + AIK Quote + Privacy CA / DAA + SML 重放 ｜ **TNC**：用户 → 平台 → 完整性

## 模块四：现代硬件隔离与前沿拓展（Ch09–Ch10 · P1/P2）

### TEE 与机密计算选型对比

| 方案 | 隔离粒度 / 内存保护 | TCB 边界 | 改造成本 |
| :--- | :--- | :--- | :---: |
| **ARM TrustZone** | 双世界 / 总线 `S/NS` 位（明文） | CPU + Secure OS | 中（开发 TA） |
| **Intel SGX** | Enclave / **MEE 逐页加密** | CPU + 飞地代码 | 高（重构拆分） |
| **AMD SEV-SNP** | 机密 VM / AES + **RMP 表** | CPU + Guest OS | **极低** |
| **Intel TDX / CCA** | TD / Realm / S-EPT / GPT | CPU + Guest OS | **极低** |

## 章节关系与复习顺序

```mermaid
flowchart TD
    N6["考点权重与复习导航"]:::tone4
    N7["复习提示"]:::tone4
    N8["错题本"]:::tone3
    N9["考前速查单"]:::tone6
    N10["01 信息系统安全概述"]:::tone2
    N11["02 渗透测试原理与模糊测试"]:::tone2
    N12["模块一速记"]:::tone2
    N13["03 身份认证原理与机制（待补）"]:::tone6
    N14["04 访问控制模型与实现"]:::tone1
    N15["模块二速判"]:::tone1
    N16["05 可信计算概述及主要原理"]:::tone1
    N17["06 可信平台模块与可信软件栈 TSS"]:::tone1
    N18["07 可信计算 PC 平台与 IMA"]:::tone1
    N19["08 平台远程证明与可信网络通信"]:::tone1
    N20["模块三核心公式与关键词主线"]:::tone1
    N21["09 可信执行环境 TEE 与机密计算"]:::tone2
    N22["TEE 与机密计算选型对比"]:::tone2
    N23["10 容错计算与系统安全研究进展"]:::tone5
    N6 -->|"先看分级"| N7
    N7 -->|"自测记录"| N8
    N8 -->|"错因浓缩"| N9
    N6 -->|"大纲起点"| N10
    N10 -->|"攻防对抗"| N11
    N11 -->|"第一道防线"| N13
    N13 -->|"第二道防线"| N14
    N12 -->|"引出硬件信任根"| N16
    N15 -->|"LSM 内核联动"| N18
    N16 -->|"软件栈抽象"| N17
    N17 -->|"度量与 IMA"| N18
    N18 -->|"PCR/SML 上报"| N19
    N20 -->|"弥补静态度量不足"| N21
    N21 -->|"对比选型"| N22
    N22 -->|"前沿攻防"| N23
    classDef tone1 fill:#fff1f2,stroke:#e11d48,color:#172033,stroke-width:1.5px
    classDef tone2 fill:#fff7ed,stroke:#ea580c,color:#172033,stroke-width:1.5px
    classDef tone3 fill:#fefce8,stroke:#ca8a04,color:#172033,stroke-width:1.5px
    classDef tone4 fill:#ecfdf5,stroke:#059669,color:#172033,stroke-width:1.5px
    classDef tone5 fill:#ecfeff,stroke:#0891b2,color:#172033,stroke-width:1.5px
    classDef tone6 fill:#f5f3ff,stroke:#7c3aed,color:#172033,stroke-width:1.5px
```
