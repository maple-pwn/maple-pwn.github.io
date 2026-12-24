# 系统安全与可信计算 · 考点权重与复习导航

!!! abstract "课程信息与考核构成"
    - **学分 / 学时**：3 学分，52 学时（理论 40 + 实验 12）（课程总结 P7）
    - **成绩构成**：考勤 **10%** + 实验 **35%** + 课堂展示 **15%** + 期末考试 **40%**（课程总结 P7）
    - **课程主线**：信息安全概念 → 渗透与漏洞攻防 → 身份认证与访问控制 → TPM / TSS 可信计算核心 → 度量与 IMA → 远程证明与 TNC → 现代 TEE 与机密计算 → 容错与前沿。

!!! important "分级说明：**无往年卷，依据课件信号分级**"
    本表根据以下四类信息划定 `P0 / P1 / P2`：

    1. 《课程总结》P3–P6 明确标「掌握」与**标红**的考核目标；
    2. 各章讲义末尾的**本章总结**与**思考题**；
    3. 配套必做实验（实验 1 渗透测试、实验二 Linux/SELinux、实验三 TPM 加解密与 Hash、实验四 TrustZone 可选）；
    4. 正文中反复强调的核心定义、公式、流程与对比表。

!!! warning "资料缺口与版本选用说明"
    - **第三章讲义待补**：《课程总结》P2、P4 将《身份认证原理与机制》列为掌握级重点，标红了**身份认证方法**和 **Kerberos**。
    - **新旧版本选取**：第 2 章选用新版 `渗透测试原理技术new.pdf`（182 页）；第 4 章选用新版 `访问控制模型与实现new.pdf`（166 页，含新增零信任与 P162–163 选择题）。第 10 章合并 `容错计算.pdf`（75 页）与 `系统安全研究进展.pdf`（22 页）。
    - **标准口径**：主体为 **TCG TPM 1.2 & 2.0** 口径，第 6 章附中国国标 **TCM / TSM** 对比。

## 一、考点权重总表

| 章节笔记 | 权重 | 关键考点与判定依据（无往年卷，依据课件信号分级） | 配套实验 / 思考题 |
| :--- | :---: | :--- | :--- |
| 03 身份认证原理与机制 | **P0** | 总结 P4 红字：**身份认证方法、Kerberos** | 讲义待补 |
| 04 访问控制模型与实现 | **P0** | 总结 P5 红字：DAC/MAC/RBAC、SELinux/LSM；含 ABAC 与零信任 | 实验二；思考题 P160–163 |
| 05 可信计算概述及主要原理 | **P0** | 总结 P5 红字：**三个信任根及区别、可信启动原理**、PCR 与 BitLocker | 本章总结 P71 |
| 06 TPM 与可信软件栈 TSS | **P0** | 总结 P6 红字：TSS 架构与授权策略、TSS 2.0 API、中国 TSM | 实验三；开发指南 |
| 07 可信计算 PC 平台与 IMA | **P0** | 总结 P6 红字：**静态度量与动态度量**、IMA / IMA-appraisal / EVM | 本章总结 P49 |
| 08 远程证明与可信网络通信 | **P0** | 总结 P6 红字：**远程证明作用和原理**、Privacy CA、DAA、TNC | — |
| 01 信息系统安全概述 | **P1** | 总结 P4 红字：**CIA 三属性**；P2DR/PDRR 与六大目的为 P0 必背 | 思考题 P67 |
| 02 渗透测试与模糊测试 | **P1** | 总结 P4 红字：**渗透测试方法**；含漏洞机理、Strix 与 Fuzzing/插桩 | 实验 1；思考题 P180 |
| 09 TEE 与机密计算 | **P1** | 总结 P6 定位了解，但讲义 92 页且附 4 页完整思考题（建议重点看） | 实验四（可选）；P88–91 |
| 10 容错计算与研究进展 | **P2** | 总结 P3、P6 定位了解；考前快速扫读概念与四大顶会即可 | — |

## 二、推荐复习路线（纵向浏览更清晰）

```mermaid
flowchart TD
    R1["第 1 轮 · P0 核心访问控制<br/>Ch04（DAC / BLP vs Biba / SELinux & LSM / RBAC / ABAC / 零信任）"] --> R2["第 1 轮 · P0 可信计算硬件与栈<br/>Ch05（三大信任根 / 密钥 / PCR / BitLocker） → Ch06（TSS 1.2/2.0 / 授权会话）"]
    R2 --> R3["第 1 轮 · P0 度量与远程证明<br/>Ch07（静态 vs 动态 / IMA & EVM） → Ch08（Privacy CA / DAA / TNC）"]
    R3 --> R4["第 1 轮 · 补齐缺口<br/>上传并研读 Ch03（身份认证方法 / Kerberos）"]
    R4 --> R5["第 2 轮 · P1 核心理解<br/>Ch01（CIA / P2DR / PDRR） → Ch09（TEE / 机密计算） → Ch02（渗透 / Fuzz）"]
    R5 --> R6["第 3 轮 · P2 扫读与自测闭环<br/>Ch10 → 逐题自测 & 错题本 → 考前速查单"]
```

## 三、全书各章原课件小节与页码速查索引

- **第一章（`第一章-信息系统安全概述.pdf`，68 页）**：1. 安全威胁与经典事件（P5–P43：含 2015–2025 案例 P5–22、震网/毒区/火焰 P23–39、APT P40–43）｜2. 信息安全基本概念与属性（P45–P51）｜3. 安全模型 P2DR / PDRR 与六大目的（P53–P65）｜总结与思考题（P66–P67）。
- **第二章（`第二章-渗透测试原理技术new.pdf`，182 页）**：概念与分类、工具架构、软件漏洞类型、模糊测试与程序插桩。
- **第三章（讲义待补）**：《课程总结》P2–P4 确认重点为身份认证方法和 Kerberos。
- **第四章（`第四章-访问控制模型与实现new.pdf`，166 页）**：1. 基本概念与三要素（P5–P10）｜2. DAC 与矩阵/ACL/能力表（P12–P22）｜3. Windows 安全模型与 Linux DAC/SUID/内核结构（P23–P48）｜4. MAC：BLP 状态机、TCSEC、Biba（P50–P76）｜5. SELinux、LSM 钩子、AV、SEAndroid、AppArmor（P78–P130）｜6. RBAC96 与安全三原则（P132–P145）｜7. ABAC 与零信任 NIST SP 800-207（P147–P158）｜总结与 5 道思考题（P159–P163）。
- **第五章（`第五章-可信计算概述及主要原理.pdf`，72 页）**：1. 概论、TCSEC、TCG、TCM/TPCM（P5–P24）｜2. TPM 11 大部件、7 类密钥、迁移性、EC/IC 证书（P26–P44）｜3. 三大信任根与 CRTM 两种结构（P45–P51）｜4. 启动链、PCR 分配、LILO/GRUB/TGRUB（P54–P63）｜5. BitLocker 与典型应用（P64–P71）。
- **第六章（`第六章-可信平台模块与可信软件栈TSS.pdf`，96 页）**：1. TPM 结构与密钥回顾（P5–P23）｜2. TSS 概念与调用链（P25–P27）｜3. TPM 1.2 TSS（TSP/TCS/TDDL、9 步代码、优缺点，P29–P58）｜4. TPM 2.0 TSS（FAPI/ESAPI/SAPI/TCTI/TAB/RM/FIFO/CRB，P60–P81）｜5. 中国 TSM/TBOS（P83–P88）｜6. TPM 2.0 三种授权会话与角色属性（P90–P95）。
- **第七章（`第七章-可信计算PC平台.pdf`，50 页）**：1. 静态度量与 4 大不足、动态度量（P5–P19）｜2. 可信 PC 架构与 BIOS/EFI/Loader/内核四阶段度量对象（P21–P26）｜3. IMA、Hook 流程、日志、`boot_aggregate`、`iversion`、`IMA-appraisal`、EVM（P28–P49）。
- **第八章（`第八章-平台远程证明与可信网络通信.pdf`，67 页）**：1. 远程证明概念与功能（P5–P9）｜2. Privacy CA 5 步完整协议（P11–P17）｜3. DAA 直接匿名证明（P18–P26）｜4. 证据可信性 4 保障与 MOT/TMM/AHP（P27–P41）｜5. TNC 架构、接口、8 步流程、支撑技术与局限（P43–P66）。
- **第九章（`第九章-可信执行环境（TEE）和机密计算技术.pdf`，92 页）**：1. TPM 不足与 TEE 概念（P5–P9）｜2. ARM TrustZone 硬件架构与生态（P10–P33）｜3. Intel SGX、MEE、EPCM、证明与对比表（P34–P56）｜4. 机密计算 AMD SEV-SNP / Intel TDX / ARM CCA（P57–P86）｜小结与思考题（P87–P91）。
- **第十章（两份 PDF，共 97 页）**：容错计算（概念/指标/冗余/纠删码/心跳/互锁/集群，75 页）+ 系统安全研究进展（四大顶会/CCF A/前沿论文/RISC-V 新架构，22 页）。

## 四、参考教材（课程介绍 P5）

1. 张焕国、赵波等，《可信计算》，清华大学出版社，2023
2. 尚涛、刘建伟，《信息系统安全理论与技术》，电子工业出版社，2024
3. 胡俊、沈昌祥等，《可信计算 3.0 工程初步（第 2 版）》，人民邮电出版社，2018
4. Will Arthur, David Challener 著，王鹃等译，《TPM 2.0 原理及应用指南》，机械工业出版社，2017

## 五、考前自查清单

- <input type="checkbox" aria-label="Ch03 对照讲义复习身份认证方法与 Kerberos 流程（讲义待补）"> **Ch03** 对照讲义复习身份认证方法与 Kerberos 流程（讲义待补）
- <input type="checkbox" aria-label="Ch04 熟练手算 BLP 支配与读写判定、分清 BLP vs Biba、背熟 SELinu"> **Ch04** 熟练手算 BLP 支配与读写判定、分清 BLP vs Biba、背熟 SELinux/LSM/AppArmor
- <input type="checkbox" aria-label="Ch05 默写三大信任根（CRTM/RTS/RTR）、密钥/证书用途、PCR 公式与 Bit"> **Ch05** 默写三大信任根（CRTM/RTS/RTR）、密钥/证书用途、PCR 公式与 BitLocker 4 步
- <input type="checkbox" aria-label="Ch06 对比 TSS 1.2 vs 2.0、记牢 TPM 2.0 三种授权会话（EA 不能"> **Ch06** 对比 TSS 1.2 vs 2.0、记牢 TPM 2.0 三种授权会话（EA 不能审计）与两属性相反语义
- <input type="checkbox" aria-label="Ch07 对比静态 vs 动态度量、理清 boot_aggregate/PCR 10/ive"> **Ch07** 对比静态 vs 动态度量、理清 `boot_aggregate`/`PCR 10`/`iversion`/`security.ima`/`security.evm`
- <input type="checkbox" aria-label="Ch08 默画 Privacy CA 5 步时序、说清 DAA 匿名性与证据可信性 4 保障"> **Ch08** 默画 Privacy CA 5 步时序、说清 DAA 匿名性与证据可信性 4 保障、理清 TNC 8 步流程
- <input type="checkbox" aria-label="Ch01 / Ch02 / Ch09 过完 CIA/P2DR/PDRR、渗透 5 阶段/Fu"> **Ch01 / Ch02 / Ch09** 过完 CIA/P2DR/PDRR、渗透 5 阶段/Fuzzing 4 局限、TrustZone/SGX/SEV-SNP/TDX/CCA 与思考题
- <input type="checkbox" aria-label="错题本与速查单：重做错题，检查遗漏的知识点。"> **错题本与速查单**：重做错题，检查遗漏的知识点。
