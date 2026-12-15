# 嵌入式系统复习

> 基于th老师最后一节课所讲内容整理

## 第一章 嵌入式系统基础与芯片选型 {#basics}

### 1.1 嵌入式系统的定义与四层架构

- **核心定义**： 以应用为中心，以计算机技术为基础，软硬件可裁剪，适应应用系统对功能、可靠性、成本、体积、功耗严格要求的专用计算机系统
- **四层体系结构**

| 架构层级              | 核心组成部件                                      | 主要职责和功能定位                    |
| ----------------- | ------------------------------------------- | ---------------------------- |
| 4. 应用层            | 业务逻辑程序、人机交互（HMI）、协议解析                       | 面向特定应用场景实现最终控制与业务功能          |
| 3. 操作系统层          | RTOS（FreeRTOS/RT-Thread）、嵌入式 Linux、文件系统、协议栈 | 负责多任务调度、内存管理、同步互斥与网络通信       |
| 2. 硬件抽象层（HAL/BSP） | Bootloader（引导加载程序）、设备驱动程序                   | 屏蔽底层硬件寄存器差异，完成上电初始化并向上提供标准接口 |
| 1. 硬件层            | 嵌入式处理器（MCU/SoC）、存储器（Flash/SRAM）、外设接口        | 提供物理算力、指令与数据存储及外部物理信号交互能力    |

### 1.2 嵌入式系统 vs 桌面式系统（PC）

|对比维度|嵌入式系统|桌面式系统（PC）|
|---|---|---|
|系统定位|专用性强，针对特定控制或计算任务深度裁剪|通用计算平台，面向多用户、多场景通用任务|
|软硬件耦合度|软硬件紧耦合，开发时必须充分考虑硬件资源与引脚限制|软硬件高度解耦，应用开发通常无需关心底层硬件细节|
|资源与功耗|算力、RAM/Flash 严格受限，对低功耗（电池供电）要求苛刻|硬件资源充裕，散热与外部供电条件良好|
|实时性与可靠性|多数具备硬实时性要求（如工控、车载），需高可靠、抗干扰|侧重整体吞吐量与交互体验，允许偶发延迟或重启|
|开发与调试模式|交叉编译（在 PC 宿主机编译生成目标代码，烧录至开发板调试）|本地编译（在同一台 PC 上完成编译、链接与运行调试）|

嵌入式软件 vs 桌面软件核心差异详细分析：

1. **运行形态与内核架构**：
	1. 嵌入式软件常运行于裸机（前后台循环）、轻量级实时操作系统（RTOS）或深度裁剪的嵌入式 Linux；
	2. 桌面软件则运行于多用户、分时抢占的完整通用操作系统（Windows/macOS/Ubuntu）
2. **内存与资源管理机制**：
	1. 嵌入式系统资源严苛受限，多采用静态内存预分配，微控制器通常无 MMU（仅依赖 MPU 进行简单区域保护），极力避免动态内存碎片与内存泄露；
	2. 桌面软件拥有完整虚拟内存管理系统、海量物理内存与多级缓存，依赖大型堆空间并允许动态扩展
3. **硬件交互方式**：
	1. 嵌入式软件与底层硬件紧密耦合，开发者需直接操作外设寄存器地址、处理物理引脚电气特性与编写中断服务程序（ISR）；
	2. 桌面应用开发与底层硬件高度解耦，通过操作系统标准化系统调用（API）和分层设备驱动框架间接访问硬件
4. **编译部署与调试手段**：
	1. 嵌入式开发必须采用交叉编译（Cross-Compilation），将二进制固件烧录至 Flash 中固化运行，依赖 JTAG/SWD 硬件仿真器、串口打点或逻辑分析仪联调；
	2. 桌面软件为本地编译，直接在宿主机本地环境生成可执行文件并由 OS 调度器加载进 RAM 执行与调试

### 1.3 嵌入式系统设计原则与开发流程
**五大设计原则**：

- **软硬件协同设计**：在性能、成本、功耗与开发周期之间进行全局权衡（明确哪些功能由硬件加速实现，哪些由软件实现）
- **高可靠性与容错设计**：引入独立/窗口看门狗（IWDG/WWDG）、异常复位恢复、冗余校验等机制
- **低功耗设计**：合理规划芯片休眠模式、动态调节主频（DVFS）以及关闭闲置外设时钟
- **模块化与可移植性**：通过 HAL/BSP 分层解耦底层硬件与上层业务
- **纵深安全防御原则**：落实最小权限原则、安全启动（Secure Boot）与通信加密

**标准开发流程**<br>
需求分析 -> 系统规格定义（软硬件划分） -> 硬件原理图/PCB 设计与软件架构设计（并行推进） -> 驱动与应用程序开发（交叉编译） -> 软硬件联调与压力测试 -> 固件签名与固化发布

### 1.4 常见嵌入式处理器类型对比

|处理器类型|核心硬件架构特征|性能与功耗特点|典型应用场景|
|---|---|---|---|
|MCU（微控制器）|单芯片高度集成 CPU、Flash、SRAM 及丰富低速外设（GPIO/UART/SPI/I2C）|成本极低、功耗极低、实时控制响应快，但复杂算力有限|智能家电、传感器节点、电机控制（如 STM32 系列）|
|DSP（数字信号处理器）|采用哈佛总线结构，内置专用硬件乘法累加器（MAC）与流水线|极擅长高速矩阵、滤波及浮点运算，但通用控制与外设较弱|音频/图像处理、雷达声呐、无线基站信号处理|
|SoC（片上系统）|集成多核应用处理器（如 Cortex-A）、GPU、NPU 及高速总线控制器|算力强大，可运行 Linux/Android 等大型操作系统，功耗较高|智能手机、车载信息娱乐系统、边缘 AI 网关|
|FPGA（现场可编程门阵列）|内部由大量可编程逻辑单元（CLB）与布线资源构成，硬件逻辑可重构|支持大规模真正硬件级并行处理，延迟极低且完全确定，但功耗与成本较高|高速通信协议转换、硬件密码算法加速、芯片原型验证|
|ASIC（专用集成电路）|面向特定应用定制的全固化集成电路（如比特币矿机芯片、特定加密/AI硬核）|性能最高、能效比极其出色、大批量单位成本最低，但研发周期长、掩膜（Mask）成本极高且功能无法二次修改|大批量固定功能芯片、专用加密/硬件安全模块（HSM）、特定AI推理硬核|

### 1.5 车规级 vs 工业级芯片（重点：AEC-Q100）

|对比维度|工业级芯片|车规级芯片|
|---|---|---|
|工作温度范围|较宽，通常为 -40°C ~ 85°C|极宽，通常为 -40°C ~ 125°C（引擎舱及动力系统附近可达 150°C）|
|使用寿命与供货期|设计寿命通常为 5~10 年，要求较长周期的稳定供货|设计寿命要求 10~15 年（全生命周期可靠运行），要求超长期稳定供货与零配件支持|
|可靠性与失效率|失效率要求达到工业标准，具备高抗电磁干扰（EMC）与抗振能力|追求零缺陷（Zero Defect），以极其严苛的 DPPM（每百万颗缺陷数）进行考核|
|环境与应用场景|工厂自动化、电力电网、轨道交通等复杂工业现场|汽车底盘控制、动力总成、ADAS 驾驶辅助等关乎生命安全的高危车载环境|

- AEC-Q100 标准：由汽车电子委员会（AEC）制定的车载集成电路应力测试认证规范。其核心在于验证芯片在极端温度循环、加速寿命老化、静电放电（ESD）及机械应力下的测温可靠性与电气稳定性，是进入汽车供应链的核心门槛。

### 1.6 ARM vs RISC-V 指令集架构对比

|对比维度|ARM 架构|RISC-V 架构|
|---|---|---|
|授权与商业模式|商业闭源授权，分为指令集架构授权和内核 IP 授权，前期授权费与版税高昂|完全开源免费（采用 BSD 开源协议），任何企业或个人均可自由使用，无指令集版权费|
|可定制性与扩展|指令集封闭，不允许厂商私自增删指令，硬件微架构定制受限|高度模块化设计（基础整数指令集 + 可选标准扩展 + 自定义扩展指令），极易针对特定算法（如加密/AI）定制专用指令|
|软件与工具链生态|极其成熟完备，拥有数十年积累的编译器、商业调试器、RTOS 及海量现成软件库|发展迅猛但仍在追赶，在物联网 MCU 与专用加速器领域非常活跃，但复杂桌面/服务器软件生态尚不如 ARM 成熟|

## 第二章 ARM Cortex-M3/M4 体系结构与内核机制 {#arm}

### 2.1 ARM 基础架构与内核寄存器组
==ARM 处理器、CPU 与寄存器基础==

- ARM 属于精简指令集计算机 （RISC）架构。CPU核心通过 `算术逻辑单元（ALU）`、`控制单元` 和 `内部寄存器组` 协调工作
- 数据处理指令仅能在寄存器之间直接进行，对外部内存数据的操作必须通过显式的加载/存储（Load/Store，如 LDR/STR）指令完成
- Cortex-M3/M4 采用 ARMv7-M 架构，基于 **哈佛结构** （指令总线 I-Code 与数据总线 D-Code分离），内置 3 级流水线（取指->译码->执行），支持 Thumb-2 指令集
- Cortex-M4 在 M3 的基础上进一步集成了单周期 DSP 指令集与可选的单精度浮点运算单元（FPU）

==核心寄存器组（R0-R15）==

- **R0–R12（通用寄存器）**：其中 R0–R3 常用于函数调用时的参数传递与返回值保存；R4–R11 用于保存局部变量。
- **R13（SP，堆栈指针**）：硬件上物理 banked（分组）为两个独立的堆栈指针，同一时刻只能使用其中一个：
	- MSP（主堆栈指针）：系统复位后默认使用，专供操作系统内核及所有中断服务程序（ISR）使用。
	- PSP（进程堆栈指针）：由用户应用程序任务使用，实现内核栈与任务栈的物理隔离。
- **R14（LR，链接寄存器）**：在调用子函数（BL 指令）时保存返回地址；在进入异常/中断时，硬件自动向 LR 写入特殊的 EXC_RETURN 编码，用于指示中断返回时的堆栈选择与处理器模式。
- **R15（PC，程序计数器**）：指向当前正在取指的程序地址。

==特殊功能寄存器==

- **xPSR(组合程序状态寄存器)**：包含 `APSR`(运算状态标志位 N/Z/C/V)、`IPSR`(当前正在执行的异常编号)和 `EPSR`(执行状态位)
- **中断屏蔽寄存器组**：
	- `PRIMASK`：除 NMI 和 HardFault 外屏蔽所有可屏蔽中断
	- `FAULTMASK`：连同HardFault 一并屏蔽
	- `BASEPRI`：屏蔽优先级数值大于等于某阈值的终端，实现精细化临界区保护
- **CONTROL（控制寄存器）**
	- 用于配置线程模式下的特权级别（特权级 vs 用户级） 以及当前选用的堆栈指针 （MSP vs PSP）

### 2.2 Cortex-M3 中断机制（NVIC）
==嵌套向量中断控制器（NVIC）==

- 紧耦合于 Cortex-M3 内核，支持可编程优先级分组（将优先级寄存器划分为 **抢占优先级** 和 **相应/子优先级**，数值越小，优先级越高）
	- 抢占规则：高抢占优先级的中断可以打断正在执行的低优先级中断（中断嵌套）；抢占优先级相同的不可互相打断，若同时到达则按响应优先级顺序执行

==中断响应硬件自动处理三步==

1. **自动入栈** 无需软件干预，硬件自动将 8 个核心寄存器按固定顺序(`xPSR`、`PC`、`LR`、`R12`、`R3`、`R2`、`R1`、`R0`)压入当前正在使用的堆栈中
2. **取向量** 并行通过指令总线从中断向量表中读取对应中断服务程序（ISR）的入口地址；与入栈过程并行执行，缩短延迟
3. **更新寄存器** 将 ISR 入口地址加载到 `PC` ，向 `LR` 写入 `EXC_RETURN`，更新 `IPRS` 异常号，并将处理器强制切换为 **特权级** 和 **MSP**

==两大低延迟硬件优化技术==

- **尾链（Tail-Chaining）**：当一个中断刚执行完，另一个挂起的中断紧接执行时，跳过“前一个中断出栈+后一个中断入栈”的冗余内存操作，直接切换执行，大幅缩短中断切换时间
- **迟到（Late-Arriving）**：在低优先级中断正在执行硬件入栈的过程中，若更高优先级的中断到达，硬件直接复用已经完成的入栈现场，优先抓取高优先级中断向量并执行

!!! note
    Cortex-M3 的 NVIC 通过硬件内部的状态机在 `IRQ1` 返回阶段直接拦截该过程，具体实现有下面四步

    1. **异常返回拦截**：`IRQ1` 执行到末尾，处理器将特殊的 `EXC_RETUEN` 编码加载到 `PC`，触发异常退出序列
    2. **挂起队列硬件仲裁**：NVIC 内部中断控制器在退出序列启动瞬间，实时检查当前挂起寄存器（`ISPR`) 中是否存在有效且未被屏蔽的最高优先级挂起中断（`IRQ2`)
    3. **旁路堆栈操作**：一旦检测到 `IRQ2` 挂起，NVIC 硬件状态机直接 **取消原定的出栈（Unstacking）总线事务**——因为此时堆栈指针（`MSP`）顶部保存的 8 个核心寄存器（`xPSR, PC, LR, R12, R3–R0`）依然是最初主程序被打断时的原始现场，无需恢复后再重新压入。
    4. **直接取向量与状态更新**：
        1. 硬件保持 `MSP` 指针位置不变，保持处理器处于特权级与处理模式（Handler Mode）
        2. 直接通过指令总线（I-Code）从中断向量表读取 `IRQ2` 的入口地址送入 `PC`
        3. 硬件自动更新 `xPSR` 中的异常号（`IPSR` 字段）为 `IRQ2` 的编号，并保持 `LR` 中的 `EXC_RETURN` 值，随即开始执行 `IRQ2` 的第一条指令

### 2.3 内核安全保护机制
==双工作模式与双特权级隔离==

- 处理器分为 **线程模式** 和 **处理模式**，分别对应 **运行普通应用程序** 以及 **运行所有异常和中断服务程序**
- 访问权限分为 **特权级** 和 **用户级**。处理模式始终处于特权级；线程模式可配置为用户级，用户级代码无法直接访问系统控制块(SCB)、NVIC 和 MPU 等核心系统寄存器，必须通过 `SVC` （系统服务调用) 异常请求内核代劳

==MPU(内存保护单元)==

- 可将 4GB 地址空间划分为多个独立受控的内存区域(通常为 8 个 Region)，针对每个区域独立设置：
	- **访问权限**：禁止访问、只读(R0)或读写(RW)，并可区分特权级与用户级的访问权限
	- **XN(Execute Never) 属性**：禁止处理器从数据区(如 SRAM 堆栈区或堆区)取指执行，从硬件层面直接阻断缓冲区溢出后的Shellcode代码注入攻击

### 2.4 低功耗机制与时钟树配置
 ==Cortex-M3 三种核心低功耗模式对比==

|低功耗模式|内核与外设时钟状态|电压调节器与数据保持|唤醒方式|唤醒延迟与功耗|
|---|---|---|---|---|
|睡眠模式（Sleep）|仅关闭 Cortex-M3 内核时钟，所有外设时钟继续运行|1.2V 电源域正常供电，SRAM 与寄存器数据完全保留|任意中断或事件均可立即唤醒|唤醒延迟最短（微秒级），省电效果一般|
|停止模式（Stop）|关闭所有时钟（HSI、HSE、PLL 均停止）|1.2V 电压调节器进入低功耗状态，SRAM 与寄存器内容完整保留|任一外部中断（EXTI 线）或 RTC 闹钟事件|唤醒延迟较短（唤醒后默认使用 HSI，需重新配置 PLL），功耗极低|
|待机模式（Standby）|全部时钟彻底关闭|关闭整个 1.2V 电源域，SRAM 与寄存器数据全部丢失|仅限 WKUP 引脚上升沿、RTC 闹钟、NRST 复位或 IWDG 复位|唤醒等效于系统硬件复位，功耗最低（微安级）|

==时钟树（Clock Tree）核心结构与配置路径==

- 四大基础时钟源：
	- **HSI（高速内部时钟）**：片内 RC 振荡器（通常 8MHz），启动快、无需外部元件，但温漂大、精度较低。
	- **HSE（高速外部时钟）**：外接石英晶振（通常 4~16MHz），频率极其精准稳定，作为主系统时钟首选。
	- **LSI（低速内部时钟）**：片内 RC（约 40kHz），专供独立看门狗（IWDG）和低精度 RTC 使用。
	- **LSE（低速外部时钟）**：外接 32.768kHz 晶振，专供高精度实时时钟（RTC）走时。
- **标准时钟配置链路**：开启 `HSE` 并等待稳定 -> 配置 Flash 预取指与等待周期（Wait State） -> 配置 `PLL（锁相环）` 倍频系数（如 8MHz × 9 = 72MHz） -> 切换 `SYSCLK` 系统时钟源为 PLL -> 经 `AHB、APB1（低速外设总线，如上限 36MHz）`、`APB2（高速外设总线，上限 72MHz）` 预分频器输出至各外设。**注意：任何外设在初始化前，必须先通过 RCC 寄存器开启其所属总线的门控时钟（Clock Gating）**

## 第三章 外设接口、总线仲裁与数模转换 {#peripherals}

### 3.1 GPIO 推挽输出 vs 开漏输出

|对比维度|推挽输出（Push-Pull）|开漏输出（Open-Drain）|
|---|---|---|
|内部 MOS 管结构|内部 P-MOS 管与 N-MOS 管形成推挽对，随输出电平交替导通|仅 N-MOS 管工作，P-MOS 管完全断开（不连接内部 VDD）|
|高低电平输出能力|输出 1 时 P-MOS 导通直接输出强高电平（VDD）；输出 0 时 N-MOS 导通输出低电平（GND），高低电均具备强驱动能力|输出 0 时 N-MOS 导通主动拉低至 GND；输出 1 时 N-MOS 截止，引脚呈高阻态（浮空），必须依赖外部上拉电阻才能输出高电平|
|多线并联"线与"|严禁直接短接（若一个输出高、一个输出低，将形成 VDD 到 GND 的直通短路烧毁引脚）|天然支持"线与"逻辑（只要有一个设备拉低，总线即为低电平；所有设备均释放高阻态，总线才由上拉电阻拉为高电平）|
|典型应用场景|驱动 LED 指示灯、数字逻辑控制信号、SPI / UART 发送引脚|I2C 双向总线、跨电压域电平转换（如 3.3V MCU 通过 5V 上拉电阻控制 5V 外设）|

### 3.2 四大核心通信总线与 I2S 音频接口

| 总线/接口  | 物理信号线                    | 同步/异步 | 双工模式   | 拓扑与寻址机制                  | 核心特点与典型应用                                             |
| ------ | ------------------------ | ----- | ------ | ------------------------ | ----------------------------------------------------- |
| I2C    | 2 线（SCL, SDA）            | 同步    | 半双工    | 多主多从，依靠 7 位或 10 位从机地址寻址  | 必须外接上拉电阻，依赖电平“线与”仲裁，引脚极省，速率较低（100kHz~3.4MHz）          |
| UART   | 2 线（TX, RX）              | 异步    | 全双工    | 点对点连接，无地址线               | 无时钟线，收发双方必须严格约定相同的波特率、数据位与停止位，广泛用于调试与模块通信             |
| RS-485 | 2 线（A, B 差分线）            | 异步    | 半双工    | 多点总线型拓扑（通常配合 Modbus 协议）  | 采用差分信号传输，抗共模干扰能力强，传输距离可达 1200 米，工控现场首选                |
| CAN    | 2 线（CAN_H, CAN_L 差分线）    | 异步    | 半双工    | 多主总线，基于报文标识符（ID）非破坏性逐位仲裁 | 采用差分信号与 CRC 校验，具备极高的抗干扰能力与错误自检复位机制，广泛用于车载 ECU 网络与高端工控 |
| I2S    | 3~4 线（SCK, WS, SD, MCLK） | 同步    | 单工/全双工 | 主从架构（WS 字选择线区分左右声道）      | 专门用于传输数字音频数据的串行总线（切勿与 I2C 混淆）                         |

### 3.3 I2C 仲裁 vs AHB 总线仲裁机制
==硬件基础==<br>
I2C的SDA（数据线）和SCL（时钟线）均采用 **开漏输出+外部上拉电阻** 结构，构成硬件级别的 **线与逻辑** （低电平优先，即 0 覆盖 1）
==仲裁过程（逐位仲裁，无数据丢失==

1. 当总线上有两个或多个主机同时检测到总线空闲并启动传输时，它们同步输出起始条件并逐位发送目标从机地址与数据
2. 每个主机在向 SDA 线发送每一个比特的同时，都会 **实时回读 SDA 线上的实际物理电平**
3. 若主机 A 发送高电平 1 （即释放 SDA 线，使自身 N-MOS 截止），但回读发现 SDA 总线实际被拉为低电平 0，说明有其他主机正在发送低电平 0
4. 主机 A 立即判定 **仲裁失败**，随即关闭自身数据输出驱动器并切换为从机接收模式；而发送低电平 0 的主机甚至察觉不到冲突的发生，继续正常完成后续数据传输，**整个仲裁过程总线数据不会遭到任何破坏**

==AHB 总线仲裁机制（片上高性能总线）==

1. **仲裁逻辑与角色划分**：与 I2C 的电平 “线与” 不同，AHB 总线属于并行片上总线，内部存在一个独立的硬件 **总线仲裁器**
2. **访问冲突裁决**：当多个主设备（如CPU内核、DMA控制器）同时向仲裁器发出总线请求信号(HBUSREQ)时，仲裁器根据预设的 **固定优先级算法或轮询机制** 进行裁决，向胜出的主设备发出允许信号（HGRANT），未获授权的设别必须等待

### 3.4 以太网接口（MII vs RMII） 与 DAC 技术指标
==MII vs RMII 接口对比==

- **MII（媒体独立接口）**：链接 MAC 层与 PHY 芯片的标准接口，收发数据通道各为 4 位宽（`TXD[3:0],RXD[3:0]`)，配合控制与时钟信号共需 **16根信号线**，百兆模式下始终频率为 **25MHz**
- **RMII（简化媒体独立接口）**：为节省 MCU 引脚而精简的接口，收发数据通道缩减为各 2 位宽，总信号线精简至 7-9 根，参考时钟频率翻倍至 **50MHz** 以维持相同的百兆吞吐量

==ADC 与 DAC 模数/数模转换器主要技术指标==

- ADC（模数转换器）主要技术指标：
	- **分辨率**：输出二进制数字量的有效位数 n（例如 12 位 ADC 可量化区分 $2^{12} = 4096$ 个电压等级，最小分辨率阶梯为 $LSB = \text{Vref} / 2^n$）
	- **采样率与转换速率**：每秒完成完整模数转换的最大次数（单位为 SPS / MSPS），由采样保持时间与量化转换周期共同决定
	- **精度与线性度**：微分非线性（DNL）指实际转换阶梯宽度与理想 1 LSB 的偏差；积分非线性（INL）反映实际传输特性曲线相对理想基准直线的最大偏离
	- **信噪比与有效位数**：输入纯净信号与噪声功率之比，有效位数 ENOB 综合反映了量化噪声、谐波失真对真实分辨率的削弱
- DAC 主要技术指标：
	- **分辨率**：输入二进制数字量的位数 n（例如 12 位 DAC 可输出 2^12 = 4096 级模拟离散电平），基准步进为 LSB = Vref / 2^n。
	- **建立时间**：输入数字量发生满量程跳变后，模拟输出电压稳定至最终目标稳态误差带（通常为 ±0.5 LSB）所需的最短时间，直接制约 DAC 最大更新率。
	- **线性度与转换精度**：DNL 保证输出电压的单调性，INL 决定全量程模拟量输出的绝对物理准确度

## 第四章 嵌入式软件架构的四代演进

|演进代际|架构名称|核心运行机制|优点|缺点与局限性|
|---|---|---|---|---|
|第一代|顺序程序设计（前后台系统）|main() 函数内 while(1) 死循环顺序轮询各个业务函数（后台），配合中断服务程序处理紧急硬件事件（前台）|代码结构极简，资源占用极小，无上下文切换开销|实时性差；长延时或阻塞操作拖垮整个系统响应|
|第二代|状态机程序设计（FSM）|将复杂任务拆解为离散状态，主循环每次仅执行当前状态动作并根据事件触发状态迁移|消除了长延时阻塞，大幅提升轮询并发能力|状态激增时条件交织，逻辑复杂且维护困难|
|第三代|带任务调度器的系统 / RTOS|基于定时器时基按时间片或优先级调度多任务，提供信号量、队列及抢占调度|硬实时性强，模块化清晰，便于多任务并发协作|需要一定 RAM/Flash 空间，存在上下文切换开销及并发安全风险|
|第四代|更高级 / 安全强化的操作系统架构|引入 MPU/TrustZone 硬件隔离、微内核（Microkernel）架构、沙箱与机密计算|纵深防御与高安全性，实现进程隔离与故障域限制|开发门槛高，系统跨界调用开销有所增加|

## 第五章 嵌入式系统安全与攻防机制

### 5.1 侧信道攻击与防御
**核心概念**：攻击者不直接从数学上破解密码算法，而是利用加密芯片运行时的物理旁路泄露信息（执行时间、功耗消耗、电磁辐射）建立统计关联，从而逐比特还原出内部存储的密钥或口令。

#### 1. 时间攻击及典型案例

- **原理**：程序的执行路径或循环次数依赖于秘密数据（如口令或私钥比特），导致不同输入下的运行时间存在可测量的微小差异

!!! note "案例一：密码键盘逐位比对漏洞"
    **漏洞机制**：某密码键盘验证 6 位数字口令（如 435271）时，在 for 循环中逐位比对，一旦发现某一位不匹配立即退出循环并返回报错

    **攻击效果**：攻击者精确测量输入后到报错返回的时间。若第 1 位猜错，系统瞬间返回；若第 1 位猜对、第 2 位猜错，系统多执行一次循环，返回时间明显变长。攻击者可逐位确定正确数字，将原本暴力破解所需的 10^6 = 1,000,000 次尝试降维打击至最多 6 × 10 = 60 次尝试

!!! note "实例二：RSA 模幂运算”平方-乘”算法漏洞"
    **漏洞机制**：RSA 解密或签名需计算 $C^n mod M$（其中 n 为如 2048 位的私钥）。经典“平方-乘（Square-and-Multiply）”算法从高位到低位扫描私钥 n 的二进制位：

    - 若当前比特位为 0：仅执行一次 **平方运算**
    - 若当前比特位为 1：先执行 **平方运算**，再额外执行一次 **乘法运算**

    **攻击效果**：私钥 $n$ 中 1 的个数越多，执行的乘法次数越多，总运算时间越长（例如 10000... 算得极快，而 11111... 算得极慢）。攻击者通过分析大量签名耗时分布即可还原私钥比特

#### 2. 功耗攻击
原理：CMOS 数字电路在逻辑状态翻转（0->1 或 1->0）时消耗动态电流。在 RSA 模幂运算中，执行"平方+乘法"与仅执行"平方"在示波器采集的功耗曲线上呈现显著不同的波形特征：

- 简单功耗分析（SPA）：直接通过肉眼或单条功耗曲线的波峰形态区分"平方"和"乘法"，从而直接读出密钥中的 0 和 1。
- 差分功耗分析（DPA）：采集成千上万条功耗曲线，结合猜测的密钥中间值汉明重量进行统计学相关性分析，即便在强噪声环境下也能精准提取密钥。

#### 3. 电磁攻击（EMA）与侧信道综合防御手段
**电磁攻击（EMA）原理与特点**：芯片内部高频电流翻转会向周围空间辐射瞬态交变电磁场。攻击者利用高灵敏度近场微型电磁探头贴近芯片封装表面，非侵入式采集局部电磁辐射泄漏信号。其核心优势在于无需切断供电走线串联采样电阻，即可高空间分辨率定位芯片内部特定 ALU 模块、硬件加速器或片上总线的微弱活动，并常与时序和功耗特征融合进行联合相关性分析。<br>
==防御措施==

1. **恒定时间实现（Constant-Time Programming）**：
	- 口令比对必须使用按位异或累加（$diff |= input[i] \oplus secret[i]$），遍历完所有字节后再统一判断 diff == 0，杜绝提前退出。
	- RSA 模幂运算改用**蒙哥马利阶梯（Montgomery Ladder）** 算法：无论私钥比特是 0 还是 1，每轮均固定执行一次平方和一次乘法（仅存入不同临时变量），使时间与操作序列完全恒定。
2. **掩码技术（Masking / Blinding）**：在每次加密运算前引入真随机数（TRNG）对敏感中间值进行随机掩码盲化，运算结束后再消除掩码，彻底打破功耗/电磁信号与真实密钥之间的统计相关性。
3. **隐藏技术（Hiding）**：在硬件或软件层面引入随机延迟、插入随机空指令（Dummy Operations）、采用双轨预充电逻辑（使 0 和 1 翻转功耗相等）或增加片上随机噪声发生器。

### 5.2 故障注入攻击与防御
==攻击原理：==<br>
攻击者在芯片执行关键安全操作（如固件签名校验、PIN 码验证、加密轮函数）的精确时间窗口内，施加外部物理瞬态干扰，包括电压毛刺（Voltage Glitch）、时钟毛刺（Clock Glitch）、强电磁脉冲（EMFI）或激光束照射，诱发处理器跳过条件跳转指令（如将 if (verify() != SUCCESS) halt(); 跑飞跳过）或导致寄存器数据位翻转（可用于 RSA 差分故障分析 DFA 直接算出私钥）。<br>
==核心防御策略：==

- **软件控制流与数据冗余**：
	- 关键安全校验执行双重或多重独立判断，且判断条件采用 **非平凡魔数（Magic Number，如 0x5A3C96E1 与 0xA5C3691E）** 代替简单的布尔值 0/1（单比特翻转极难将 0 变成特定 32 位魔数）；
	- 在关键分支后设置看门狗与陷阱死循环防跑飞。
- **硬件传感器防护**：集成片上电压毛刺检测器、时钟频率异常监控器及金属防篡改屏蔽网格，一旦检测到物理异常立即触发硬件安全复位并擦除敏感密钥。

### 5.3 机密计算路线对比：Intel SGX vs ARM TrustZone & CCA

|对比维度|Intel SGX|ARM TrustZone|ARM CCA（机密计算架构）|
|---|---|---|---|
|隔离粒度与架构|应用进程级隔离，在普通 OS 内部开辟加密飞地（Enclave），防恶意 OS/内核|系统级硬件双世界隔离（安全世界 Secure World vs 普通世界 Normal World）|在 TrustZone 双世界基础上引入第三世界——Realm（领域）世界，支持机密虚拟机|
|内存加密保护|集成内存加密引擎（MEE），对 Enclave 物理内存全自动硬件加密与完整性校验|传统 TrustZone 依赖总线安全控制器（TZASC/TZPC）隔离物理地址访问，不默认全内存加密|引入粒度保护表（GPT）与物理内存加密，动态隔离机密虚拟机与 Hypervisor|
|信任基与开销|仅信任 CPU 硬件本身（TCB 极小），但飞地进出上下文切换开销较大|安全世界运行轻量级可信 OS（如 OP-TEE/TF-M），上下文切换极快、功耗极低|兼顾强隔离与云原生虚拟化灵活性|
|物联网选型参考|适用于边缘高性能服务器、云端隐私计算节点|微控制器（Cortex-M23/M33）与物联网终端首选，实时性好、资源开销极低|适用于多租户智能网联汽车（中央计算平台）与高端边缘 AI 网关|

### 5.4 OTA 远程升级安全、安全启动与工控威胁
==OTA（Over-The-Air，空中升级）核心工程与安全流程==

- **flash分区规划**：合理划分 Bootloader 区、App_A（当前运行区）、App_B（新固件下载缓冲区） 与 升级状态标志区（支持双区 A/B 互备，防升级断电变砖）
- **下载与密码学校验**：新固件下载至 App_B 后，依次执行
	- 完整性与来源认证：计算固件摘要（SHA-256）并使用预置公钥验证数字签名（ECDSA/RSA），确保固件未被篡改且来自合法厂商
	- 防回滚检查（Anti-Rollback）：核对固件头部版本号必须严格大于芯片内部单调计数器（如 eFuse/OTP 熔丝计数），防止攻击者刷入存在已知漏洞的旧版合法固件

==安全启动（Secure Boot）原理==

- 以芯片出厂固化在只读掩膜 ROM 中的 BootROM 及烧录在一次性可编程存储器（OTP/eFuse）中的根公钥哈希作为不可篡改的硬件信任根（RoT, Root of Trust）。
- 上电后建立严格的信任链（Chain of Trust）：BootROM 验签 Bootloader -> Bootloader 验签 RTOS/OS 内核 -> OS 验签 核心安全应用。任何一级验签失败立即熔断启动流程并进入安全恢复模式

==工业控制系统（ICS）主要安全威胁与防护==

- **勒索病毒与恶意软件攻击**：随着 OT 工控网络与 IT 网络互联互通，勒索软件及专用工控木马可渗透至上位机、工程师站及 PLC，加密破坏关键配方参数与控制程序，导致整个生产线停摆乃至引发重大物理安全事故
- **工控协议缺乏内生安全机制**：传统现场总线及工业以太网协议（如 Modbus、Profibus）设计初期未考虑安全防护，采用明文传输且缺乏消息身份鉴别与防重放机制，易遭网络侧的报文嗅探、指令伪造与中间人注入
- **固件长期带病运行与无缝打补丁困难**：工控系统强调 7×24 小时连续不中断的高可用性，停机维护和固件在线升级窗口极其苛刻，导致大量存在已知高危漏洞的旧版嵌入式固件长期暴露于网络中
- **物理调试接口暴露与固件逆向**：分布于变电站、泵站等无人值守现场的工控设备 PCB 往往未熔断 JTAG/SWD 调试引脚或预留了调试串口，攻击者极易通过物理接触提取只读固件、逆向专有通信协议或直接篡改内存逻辑；必须启用芯片读保护（RDP）与安全启动（Secure Boot）构筑硬件信任底座

## 第六章 C语言实验编程题模板 {#c-exercises}

> 编程与测试题作答技巧：试卷编程要求使用 C 语言编写（遵循 STM32 标准外设库风格）。
> 考场上即便忘记个别库函数的精确拼写，只要完整写出“1. 开启外设与 GPIO 时钟 -> 2. 配置初始化结构体 -> 3. 调用 Init 与 Cmd 使能 -> 4. 核心触发/等待标志位/清除标志位”的完整逻辑并附简要注释，即可拿到绝大部分分数

实验课外设测试与调试验证要点（高频考点）：

1. 串口通信测试：采用串口自发自收环回测试（Loopback Test），通过短接 TX 与 RX 引脚验证底层收发缓冲；或在上位机串口助手发送指令观察回显数据是否与发送数据完全一致。
2. 定时器与 PWM 验证：使用数字示波器或逻辑分析仪测量输出引脚波形，实际测量周期 T = (ARR + 1) * (PSC + 1) / Tclk 与占空比 Duty = CCR / (ARR + 1)，确认定时频率和方波边沿精度。
3. DMA 内存搬运测试：搬运完成后，软件遍历执行内存比对（如 memcmp(src_buf, dst_buf, sizeof(src_buf)) == 0），并校验传输完成标志位（TCIF）置位状态以验证数据无误。
4. ADC 采样精度验证：使用标准高精度直流稳压电源向采样引脚注入已知基准电压（如 1.50V、3.30V），读取 ADC 转换原始码值，按公式 Vin = (ADC_Val * 3.3) / 4095.0 换算实际测量电压并计算绝对测量误差。

### 模板 1：外部中断（EXTI）初始化与中断服务程序（ISR）

```c
#include "stm32f10x.h"

/* 1. 外部中断初始化（以 PA0 下降沿触发 EXTI0 为例） */
void EXTI0_Key_Init(void) {
    GPIO_InitTypeDef GPIO_InitStruct;
    EXTI_InitTypeDef EXTI_InitStruct;
    NVIC_InitTypeDef NVIC_InitStruct;

    /* 第一步：使能 GPIOA 时钟和 AFIO 复用功能时钟（中断映射必须开启 AFIO） */
    RCC_APB2PeriphClockCmd(RCC_APB2Periph_GPIOA | RCC_APB2Periph_AFIO, ENABLE);

    /* 第二步：配置 PA0 为上拉输入模式 */
    GPIO_InitStruct.GPIO_Pin = GPIO_Pin_0;
    GPIO_InitStruct.GPIO_Mode = GPIO_Mode_IPU;
    GPIO_Init(GPIOA, &GPIO_InitStruct);

    /* 第三步：将 PA0 映射到外部中断线 EXTI0，配置下降沿触发 */
    GPIO_EXTILineConfig(GPIO_PortSourceGPIOA, GPIO_PinSource0);
    EXTI_InitStruct.EXTI_Line = EXTI_Line0;
    EXTI_InitStruct.EXTI_Mode = EXTI_Mode_Interrupt;
    EXTI_InitStruct.EXTI_Trigger = EXTI_Trigger_Falling;
    EXTI_InitStruct.EXTI_LineCmd = ENABLE;
    EXTI_Init(&EXTI_InitStruct);

    /* 第四步：配置 NVIC 中断优先级并使能中断通道 */
    NVIC_PriorityGroupConfig(NVIC_PriorityGroup_2);
    NVIC_InitStruct.NVIC_IRQChannel = EXTI0_IRQn;
    NVIC_InitStruct.NVIC_IRQChannelPreemptionPriority = 1; // 抢占优先级
    NVIC_InitStruct.NVIC_IRQChannelSubPriority = 1;        // 响应优先级
    NVIC_InitStruct.NVIC_IRQChannelCmd = ENABLE;
    NVIC_Init(&NVIC_InitStruct);
}

/* 2. 中断服务函数（函数名在启动文件中固定，末尾必须清除中断标志位） */
void EXTI0_IRQHandler(void) {
    if (EXTI_GetITStatus(EXTI_Line0) != RESET) {
        /* 执行具体中断处理业务（例如翻转 PC13 引脚电平） */
        GPIOC->ODR ^= GPIO_Pin_13;

        /* 关键：必须清除 EXTI0 中断挂起标志位，否则会无限重复进入中断 */
        EXTI_ClearITPendingBit(EXTI_Line0);
    }
}
```

### 模板 2：串口（USART1）初始化、轮询发送与中断接收回显

```c
#include "stm32f10x.h"
#include <stdio.h>

/* 1. USART1 初始化（PA9-TX, PA10-RX，波特率 115200，开启接收中断） */
void USART1_Init(uint32_t baudrate) {
    GPIO_InitTypeDef GPIO_InitStruct;
    USART_InitTypeDef USART_InitStruct;
    NVIC_InitTypeDef NVIC_InitStruct;

    /* 第一步：开启 GPIOA 与 USART1 时钟 */
    RCC_APB2PeriphClockCmd(RCC_APB2Periph_GPIOA | RCC_APB2Periph_USART1, ENABLE);

    /* 第二步：配置 PA9（TX）为复用推挽输出，PA10（RX）为浮空输入 */
    GPIO_InitStruct.GPIO_Pin = GPIO_Pin_9;
    GPIO_InitStruct.GPIO_Speed = GPIO_Speed_50MHz;
    GPIO_InitStruct.GPIO_Mode = GPIO_Mode_AF_PP;
    GPIO_Init(GPIOA, &GPIO_InitStruct);

    GPIO_InitStruct.GPIO_Pin = GPIO_Pin_10;
    GPIO_InitStruct.GPIO_Mode = GPIO_Mode_IN_FLOATING;
    GPIO_Init(GPIOA, &GPIO_InitStruct);

    /* 第三步：配置 USART1 工作参数 */
    USART_InitStruct.USART_BaudRate = baudrate;
    USART_InitStruct.USART_WordLength = USART_WordLength_8b;
    USART_InitStruct.USART_StopBits = USART_StopBits_1;
    USART_InitStruct.USART_Parity = USART_Parity_No;
    USART_InitStruct.USART_HardwareFlowControl = USART_HardwareFlowControl_None;
    USART_InitStruct.USART_Mode = USART_Mode_Rx | USART_Mode_Tx;
    USART_Init(USART1, &USART_InitStruct);

    /* 第四步：开启串口接收中断并配置 NVIC */
    USART_ITConfig(USART1, USART_IT_RXNE, ENABLE);
    NVIC_InitStruct.NVIC_IRQChannel = USART1_IRQn;
    NVIC_InitStruct.NVIC_IRQChannelPreemptionPriority = 1;
    NVIC_InitStruct.NVIC_IRQChannelSubPriority = 0;
    NVIC_InitStruct.NVIC_IRQChannelCmd = ENABLE;
    NVIC_Init(&NVIC_InitStruct);

    /* 第五步：使能 USART1 外设 */
    USART_Cmd(USART1, ENABLE);
}

/* 2. 轮询发送单字节函数 */
void USART1_SendByte(uint8_t byte) {
    USART_SendData(USART1, byte);
    while (USART_GetFlagStatus(USART1, USART_FLAG_TXE) == RESET); // 等待发送数据寄存器空
}

/* 3. 串口中断服务函数（接收字符并自动回显） */
void USART1_IRQHandler(void) {
    if (USART_GetITStatus(USART1, USART_IT_RXNE) != RESET) {
        uint8_t data = USART_ReceiveData(USART1);
        USART1_SendByte(data); // 简易回显验证
    }
}
```

### 模板 3：DMA 数据搬运配置（Memory-to-Memory）

```c
#include "stm32f10x.h"

/* 配置 DMA1 通道 1，将 src_buf 中的 count 个 32 位字数据高效搬运至 dst_buf */
void DMA_MemToMem_Transfer(const uint32_t *src_buf, uint32_t *dst_buf, uint16_t count) {
    DMA_InitTypeDef DMA_InitStruct;

    /* 第一步：开启 DMA1 控制器时钟（位于 AHB 高速总线） */
    RCC_AHBPeriphClockCmd(RCC_AHBPeriph_DMA1, ENABLE);

    /* 第二步：配置 DMA 源地址、目的地址、传输方向、数据宽度与自增模式 */
    DMA_DeInit(DMA1_Channel1);
    DMA_InitStruct.DMA_PeripheralBaseAddr = (uint32_t)src_buf;       // 源数据首地址
    DMA_InitStruct.DMA_MemoryBaseAddr = (uint32_t)dst_buf;           // 目的缓冲区首地址
    DMA_InitStruct.DMA_DIR = DMA_DIR_PeripheralSRC;                  // 方向：外设(源) -> 内存(目的)
    DMA_InitStruct.DMA_BufferSize = count;                           // 传输数据单元个数
    DMA_InitStruct.DMA_PeripheralInc = DMA_PeripheralInc_Enable;     // 源地址指针自增
    DMA_InitStruct.DMA_MemoryInc = DMA_MemoryInc_Enable;             // 目的地址指针自增
    DMA_InitStruct.DMA_PeripheralDataSize = DMA_PeripheralDataSize_Word; // 32位字传输
    DMA_InitStruct.DMA_MemoryDataSize = DMA_MemoryDataSize_Word;
    DMA_InitStruct.DMA_Mode = DMA_Mode_Normal;                       // 单次正常模式（非循环）
    DMA_InitStruct.DMA_Priority = DMA_Priority_High;                 // 高优先级
    DMA_InitStruct.DMA_M2M = DMA_M2M_Enable;                         // 显式开启内存到内存模式
    DMA_Init(DMA1_Channel1, &DMA_InitStruct);

    /* 第三步：使能 DMA 通道开始搬运，并轮询等待传输完成标志（TC1） */
    DMA_Cmd(DMA1_Channel1, ENABLE);
    while (DMA_GetFlagStatus(DMA1_FLAG_TC1) == RESET);

    /* 第四步：清除传输完成标志位 */
    DMA_ClearFlag(DMA1_FLAG_TC1);
}
```

### 模板 4：通用定时器（TIM3）定时中断初始化与 ISR

```c
#include "stm32f10x.h"

/* 配置 TIM3 定时 1ms 中断（系统主频 72MHz：PSC=7199 -> 10kHz, ARR=9 -> 1ms） */
void TIM3_Init(void) {
    TIM_TimeBaseInitTypeDef TIM_TimeBaseInitStruct;
    NVIC_InitTypeDef NVIC_InitStruct;

    /* 第一步：使能 TIM3 通用定时器时钟 */
    RCC_APB1PeriphClockCmd(RCC_APB1Periph_TIM3, ENABLE);

    /* 第二步：配置定时器预分频系数（PSC）与自动重装载值（ARR） */
    TIM_TimeBaseInitStruct.TIM_Period = 10 - 1;          // ARR
    TIM_TimeBaseInitStruct.TIM_Prescaler = 7200 - 1;     // PSC
    TIM_TimeBaseInitStruct.TIM_ClockDivision = TIM_CKD_DIV1;
    TIM_TimeBaseInitStruct.TIM_CounterMode = TIM_CounterMode_Up;
    TIM_TimeBaseInit(TIM3, &TIM_TimeBaseInitStruct);

    /* 第三步：使能更新中断并配置 NVIC */
    TIM_ITConfig(TIM3, TIM_IT_Update, ENABLE);
    NVIC_InitStruct.NVIC_IRQChannel = TIM3_IRQn;
    NVIC_InitStruct.NVIC_IRQChannelPreemptionPriority = 2;
    NVIC_InitStruct.NVIC_IRQChannelSubPriority = 2;
    NVIC_InitStruct.NVIC_IRQChannelCmd = ENABLE;
    NVIC_Init(&NVIC_InitStruct);

    /* 第四步：使能 TIM3 计数器 */
    TIM_Cmd(TIM3, ENABLE);
}

/* 定时器中断服务函数 */
void TIM3_IRQHandler(void) {
    if (TIM_GetITStatus(TIM3, TIM_IT_Update) != RESET) {
        /* 执行 1ms 周期定时任务 */
        TIM_ClearITPendingBit(TIM3, TIM_IT_Update); // 关键：必须清除中断标志位
    }
}
```

### 模板 5：系统时钟树初始化配置（HSE + PLL 倍频至 72MHz）

```c
#include "stm32f10x.h"

/* 配置外部 8MHz 晶振经 PLL 9倍频输出 72MHz 系统主频 */
void SystemClock_Config_72MHz(void) {
    /* 第一步：复位 RCC 时钟配置并开启外部高速晶振 HSE */
    RCC_DeInit();
    RCC_HSEConfig(RCC_HSE_ON);

    /* 第二步：等待 HSE 振荡器起振稳定 */
    if (RCC_WaitForHSEStartUp() == SUCCESS) {
        /* 开启 Flash 预取指缓冲区，并设置 2 个等待周期（主频 > 48MHz 必需） */
        FLASH_PrefetchBufferCmd(FLASH_PrefetchBuffer_Enable);
        FLASH_SetLatency(FLASH_Latency_2);

        /* 第三步：配置 AHB、APB1、APB2 总线预分频器 */
        RCC_HCLKConfig(RCC_SYSCLK_Div1);   // AHB  = SYSCLK = 72MHz
        RCC_PCLK2Config(RCC_HCLK_Div1);    // APB2 = HCLK   = 72MHz（高速外设总线）
        RCC_PCLK1Config(RCC_HCLK_Div2);    // APB1 = HCLK/2 = 36MHz（低速外设总线上限36MHz）

        /* 第四步：配置 PLL 时钟源为 HSE，倍频系数为 9（8MHz * 9 = 72MHz），使能 PLL */
        RCC_PLLConfig(RCC_PLLSource_HSE_Div1, RCC_PLLMul_9);
        RCC_PLLCmd(ENABLE);
        while (RCC_GetFlagStatus(RCC_FLAG_PLLRDY) == RESET); // 等待 PLL 锁定就绪

        /* 第五步：将系统时钟源切换为 PLL 输出，并确认切换完成（状态值 0x08） */
        RCC_SYSCLKConfig(RCC_SYSCLKSource_PLLCLK);
        while (RCC_GetSYSCLKSource() != 0x08);
    }
}
```

### 模板 6：ADC 模数转换初始化与单次采样读取

```c
#include "stm32f10x.h"

/* 1. ADC1 初始化（PA1 模拟输入，软件触发单次转换） */
void ADC1_Channel1_Init(void) {
    GPIO_InitTypeDef GPIO_InitStruct;
    ADC_InitTypeDef ADC_InitStruct;

    /* 第一步：开启 GPIOA 与 ADC1 时钟，设置 ADC 分频（ADCCLK 严禁超过 14MHz） */
    RCC_APB2PeriphClockCmd(RCC_APB2Periph_GPIOA | RCC_APB2Periph_ADC1, ENABLE);
    RCC_ADCCLKConfig(RCC_PCLK2_Div6); // 72MHz / 6 = 12MHz

    /* 第二步：配置 PA1 引脚为模拟输入模式（GPIO_Mode_AIN） */
    GPIO_InitStruct.GPIO_Pin = GPIO_Pin_1;
    GPIO_InitStruct.GPIO_Mode = GPIO_Mode_AIN;
    GPIO_Init(GPIOA, &GPIO_InitStruct);

    /* 第三步：配置 ADC1 工作参数 */
    ADC_InitStruct.ADC_Mode = ADC_Mode_Independent;                  // 独立工作模式
    ADC_InitStruct.ADC_ScanConvMode = DISABLE;                       // 单通道关闭扫描模式
    ADC_InitStruct.ADC_ContinuousConvMode = DISABLE;                 // 单次转换模式
    ADC_InitStruct.ADC_ExternalTrigConv = ADC_ExternalTrigConv_None; // 软件触发转换
    ADC_InitStruct.ADC_DataAlign = ADC_DataAlign_Right;              // 12位数据右对齐
    ADC_InitStruct.ADC_NbrOfChannel = 1;                             // 规则通道序列长度为 1
    ADC_Init(ADC1, &ADC_InitStruct);

    /* 第四步：使能 ADC1 并执行硬件上电校准（降低零点漂移误差） */
    ADC_Cmd(ADC1, ENABLE);
    ADC_ResetCalibration(ADC1);
    while (ADC_GetResetCalibrationStatus(ADC1) == SET);
    ADC_StartCalibration(ADC1);
    while (ADC_GetCalibrationStatus(ADC1) == SET);
}

/* 2. 执行一次软件触发采样并读取 12 位转换结果（返回范围 0 ~ 4095） */
uint16_t ADC1_Get_SampleValue(void) {
    /* 配置规则组通道 1，采样周期 55.5 个 ADC 时钟周期 */
    ADC_RegularChannelConfig(ADC1, ADC_Channel_1, 1, ADC_SampleTime_55Cycles5);
    ADC_SoftwareStartConvCmd(ADC1, ENABLE);             // 软件触发启动转换
    while (ADC_GetFlagStatus(ADC1, ADC_FLAG_EOC) == RESET); // 等待转换结束标志 EOC 置位
    return ADC_GetConversionValue(ADC1);                // 读取 DR 寄存器结果（自动清除 EOC）
}
```
