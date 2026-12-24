# 系统安全与可信计算 · 考前速查单（1～2 页打印版）

> **提醒**：第 3 章（身份认证方法 / Kerberos）原课件缺失，待补核对。

---

## 1. 基础属性、动态安全模型与模糊测试（Ch01–Ch02）

| 模块 | 必背核心 |
| :--- | :--- |
| **CIA 三属性 + 扩展** | **机密性**（防泄露）、**完整性**（防篡改/伪造）、**可用性**（抗 DDoS/勒索）；扩展：不可否认性、认证性、可靠性（`Ch01#P46-P50`） |
| **P2DR vs PDRR** | **P2DR**（ISS）：`Policy(核心) + Protection + Detection + Response`；**PDRR**（DoD）：`Protect → Detect → React → Restore(系统打补丁去后门 + 信息备份恢复)`（`Ch01#P53-P62`） |
| **六大目的口诀** | 进不来（访控）、拿不走（授权/审计）、看不懂（加密）、改不了（完整性）、不泄露（隐私）、走不脱（审计/防抵赖）（`Ch01#P64-P65`） |
| **Fuzzing 四大局限** | 无法发现①**访问控制漏洞** ②**逻辑设计漏洞** ③**多阶段漏洞** ④**深层多前置条件漏洞**；插桩提供覆盖率反馈（`Ch02#P148, P176`） |

## 2. 访问控制模型与操作系统实现（Ch04 · P0）

| 模型 | 机制与授权者 | 优缺点 / 适用场景 | 易错红线 |
| :--- | :--- | :--- | :--- |
| **DAC** | 矩阵/ACL(列)/能力表(行)；**资源所有者** | 灵活；权限可转移，难防木马窃密 | Windows：SID 绑定账号终身，Access Token 绑定**单次登录**（`Ch04#P36`） |
| **MAC** | 安全标签 $\langle A, C \rangle$；管理员/策略 | 强单向信息流，可防部分木马；不灵活 | 支配：$\langle A, C \rangle \le \langle A', C' \rangle \iff A \le A' \land C \subseteq C'$（**密级+集合双条件！**） |
| **RBAC** | $U \leftrightarrow R \leftrightarrow P$（偏序继承+SoD） | 易运维；**需会话激活**才生效 | 用户**不能**转授权限（**RBAC 不是 DAC**）；不适合高频动态条件 |
| **ABAC** | 主体/资源/**环境**/权限四类属性 | 细粒度动态；PDP/PEP/PAP/AA | **零信任**（NIST SP 800-207）典型落地模型；三原则：始终验证/最小权限/假设已攻陷 |

- **BLP vs Biba（极易写反）**：
    - **BLP（保秘密）**：**不上读** $L(O) \le L(S)$；**不下写** $L(S) \le L(O)$（信息流 低→高）（`Ch04#P57-P58`）
    - **Biba（保干净）**：**不下读** $I(O) \ge I(S)$；**不上写** $I(O) \le I(S)$（信息流 高→低）（`Ch04#P72-P74`）
- **Linux DAC**：`umask 022` → 目录 `755`、文件 `644`；`SUID` 执行期把 `EUID` 切为文件属主（`Ch04#P40-P44`）。
- **SELinux vs AppArmor**（`Ch04#P88-P130, P162`）：SELinux 基于 **LSM 框架**（DAC 之后/访问资源之前）、**TE 类型强制**、安全上下文 `u:r:t(:l)` **随 inode 走**（不受改名影响）、默认拒绝、支持 MLS、`Enforcing/Permissive/Disabled`；AppArmor 基于**文件路径**（有改名/软链接绕过风险）、Ubuntu 默认、不支持 MLS。AV 规则：`allow/neverallow/auditallow/dontaudit <源域> <目标类型>:<类别> <许可>`。

## 3. TPM、三大信任根、PCR 与 BitLocker（Ch05 · P0）

| 信任根 | 英文 | 组成（PC 实现） | 核心职责 |
| :--- | :--- | :--- | :--- |
| **RTM（度量根）** | Measurement | **CRTM（软件模块**，BIOS 启动块或头部） | 复位最先执行，信任链起点，度量下一组件 |
| **RTS（存储根）** | Storage | TPM **PCR 寄存器 + SRK**（2.0: PSK） | 存储度量值；SRK 构建密钥树保护下级密钥 |
| **RTR（报告根）** | Reporting | TPM **PCR 寄存器 + AIK**（2.0: RSK；**根为 EK**） | 对 PCR 等状态签名报告（AIK **禁加密**） |

- **不可迁移三密钥**：**EK**（2048 RSA，出厂固化唯一）、**AIK**（2048 RSA，EK 替身，禁加密）、**SRK**（2048 RSA，密钥树根）。其余 SK/SIGK/BK/LK 在 TPM 1.2 为 1024 RSA；证书：**EC**（EK 公钥）、**IC/AC**（AIK 公钥）（`Ch05#P36-P44`）。
- **PCR 扩展公式（顺序敏感、只能 Extend 不能直写）**：

    $$\text{PCR}_i^{\text{new}} = \text{Hash}\!\left(\text{PCR}_i^{\text{old}} \parallel \text{New Value}\right)$$

- **信任链原则**：「**先度量 → 存 PCR 记日志 → 再加载执行**」（`CRTM → BIOS → Option ROM/MBR → Trusted GRUB → Kernel`）（`Ch05#P59`）。
- **BitLocker 4 步解密链**：度量固件/启动分区/bootloader 写 PCR → PCR 匹配则 **SRK 解密 VMK** → **VMK 解密 FVEK** → **FVEK(AES-256) 解密磁盘扇区**（`Ch05#P68`）。

## 4. TSS 1.2 / 2.0、中国 TSM 与 TPM 2.0 授权策略（Ch06 · P0）

- **TSS 分层对比**：**1.2 三层** `TSP(动态库/TSPI) → TCS(守护进程/TCSI/TPBG) → TDDL(单实例串行化)`；**2.0 七层** `FAPI(路径化/模板) → ESAPI(C++/会话加密) → SAPI(C/零动态分配/4组函数) → TCTI(transmit/receive) → TAB/RM(tpm2-abrmd: 3实体+3会话句柄虚化) → Driver(FIFO/CRB)`（`Ch06#P29-P81`）。
- **中国国标 TCM / TSM**：**SM2/SM3/SM4** + 自主 **AP 协议** + **双证书**（签名+加密）+ 简化密钥（**EK/PIK/SMK/UK**）（`Ch06#P83-P86`）。
- **TPM 2.0 三种授权会话**（`Ch06#P90-P93`）：

    | 会话类型 | 创建命令 | 防重放 | 加密/解密 | **审计** | 核心特征 |
    | :--- | :---: | :---: | :---: | :---: | :--- |
    | **口令** | 无需 | 无 | 否 | 否 | 明文传递，仅限本地 |
    | **HMAC** | `TPM2_StartAuthSession` | **双随机数** | 是 | **是** | `authValue` 双向 HMAC |
    | **策略（EA）** | `TPM2_StartAuthSession` | 继承 HMAC | 是 | **否！** | PCR/locality/NV/口令/物理现场（AND/OR 组合） |

- **授权角色与属性**（**两属性置位语义相反！**，`Ch06#P94`）：`USER` / `ADMIN` / `DUP`（唯一允许 `TPM2_Duplicate`）。`userWithAuth=Set` 允许口令/HMAC/策略（`Clear` 强制策略）；`adminWithPolicy=Set` **强制策略**（`Clear` 允许口令/HMAC/策略）。

## 5. 静态/动态度量、IMA 与 EVM（Ch07 · P0）

- **静态度量（SRTM）vs 动态度量（DRTM/运行期）**：静态简单但**无法防运行态攻击**、二值化无中间态、信任链长易衰减、维护成本高、CRTM 软件在 TPM 外；动态测运行代码/关键数据/**行为**，防运行态攻击但开销大（`Ch07#P7, P14-P15`）。
- **IMA 三子系统**：`IMA-measurement`（钩子拦截 `open/execve/mmap` → 算哈希 → 写 **只扩展 ML** 并扩 **`PCR 10`**，首条 **`boot_aggregate` = 汇总 PCR0–7**）+ `IMA-appraisal`（本地比对 `security.ima` 哈希/RSA 签名；首次须 **`ima_appraise=fix`** 后切 `enforce`；重度量需挂载 `iversion`）+ `IMA-audit`（`Ch07#P38-P47`）。
- **EVM 保护范围**：对 `security.ima`、`security.selinux`、`security.SMACK64`、`security.capability` 计算 HMAC/签名存 **`security.evm`**，防离线篡改扩展属性（`Ch07#P48`）。*特例：全 0 `template-hash` 扩展前须置全 1（`#P43`）。*

## 6. 远程证明、DAA 与 TNC（Ch08 · P0）

- **Privacy CA 远程证明 5 步**（`Ch08#P12-P17`）：① 平台 `MakeIdentity` 申请 AIK 证书（`K1` 加密证据，PCA 公钥加密 `K1`）；② PCA 签发 AIK 证书（`K2` 加密，**EK 公钥加密 `TPM_EK_BLOB`** 激活）；③ Verifier 发 **`nonce`（防重放）** + PCR 列表；④ TPM `TPM_Quote` 用 **`AIK_priv` 签 `(PCR哈希+nonce)`** 回传证书/PCR/签名/**SML**；⑤ Verifier **三重验证**（PCA 签/撤销 → `AIK_pub` 验签+核 `nonce` → **按 SML 重算 PCR 比基准值**）。
- **DAA 直接匿名证明**：**群签名 + 零知识证明**，证明阶段**无需 PCA**；灵活可跟踪 + 用户可控匿名/关联性；四大属性：不可伪造、匿名、不可关联、恶意芯片检测（`Ch08#P18-P26`）。
- **证据可信性**：生成（真实 TPM+记全状态转换）→ 存储（PCR 可信，**SML 在 ACPI 表有篡改风险**）→ 报告（防**重放/破坏/替换**）→ 度量（TMM + MOT + AHP 四目标：**安全保障性为基础**）（`Ch08#P27-P41`）。
- **TNC 可信网络连接**：顺序为 **用户认证 → 平台认证 → 完整性度量**；三实体：`AR(NAR/TNCC/IMC)`、`PDP(NAA/TNCS/IMV)`、`PEP`；不通过则 `PRA↔PRR` 隔离修补。支撑：802.1X/VPN/PPP、EAP/TLS、RADIUS/Diameter；主要局限：**单向评估、缺乏接入后保护**（`Ch08#P44-P66`）。

## 7. TEE 与机密计算速查（Ch09 · P1）

| 方案 | 隔离粒度 | 内存保护 | TCB 边界 | 关键硬件 / 指令 | 改造成本 |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **ARM TrustZone** | 双世界（系统级） | 总线 `S/NS` 位 + TZASC/TZMA（明文） | CPU + **Secure OS** | SCR `NS` 位、`EL3`/`SMC`、共享 TLB/Cache、`FIQ` 安全中断、OP-TEE TA 在安全世界 | 中 |
| **Intel SGX** | **Enclave**（应用级） | **MEE 逐页硬件加密**（离 CPU 即密文） | **CPU + 飞地代码** | PRM/EPC/**EPCM**、`MRENCLAVE`（CPL=0 也拒访） | 高 |
| **AMD SEV-SNP** | **机密 VM** | AES 加密（PTE **C-bit**）+ 完整性 | CPU + **Guest OS** | **RMP 反向映射表**（VMM 不可改）+ VMPL 0–3 | **极低** |
| **Intel TDX / ARM CCA** | **机密 VM**（TD/Realm） | 硬件加密 + 页表隔离 | CPU + Guest OS | TDX: **SEAM** + S-EPT；CCA: **GPT/GPC** + Root/Realm | 低 |

> **高频红线**：TEE 的 TCB **不含**宿主机 OS/VMM；在 TEE 内计算仍受**侧信道/代码漏洞**威胁；TA 缓冲区溢出危害**大于**普通用户态应用。
> **P2 扫读**：容错 4 支柱（冗余/纠删码/心跳检测/自动恢复）；`MTBF` 越大越好、`MTTR` 越小越好；四大顶会 **S&P / USENIX Security / CCS / NDSS**。
