/* NVIDIA-Hardware interactive four-layer hardware guide (ZH / EN). Pure static JS, zero dependencies. */
(() => {
  'use strict';

  const langKey = 'nvidia-hardware.lang';

  function parseLangParam(raw) {
    if (!raw) return null;
    const lowered = String(raw).trim().toLowerCase();
    if (lowered.startsWith('en')) return 'en';
    if (lowered.startsWith('zh')) return 'zh';
    return null;
  }

  function getStoredLang() {
    try {
      return parseLangParam(localStorage.getItem(langKey));
    } catch {
      return null;
    }
  }

  function resolveInitialLang() {
    const fromUrl = parseLangParam(new URLSearchParams(location.search).get('lang'));
    if (fromUrl) return fromUrl;
    return getStoredLang() || 'zh';
  }

  let currentLang = resolveInitialLang();
  const bi = (zh, en) => ({ zh, en });
  const t = (val) => (typeof val === 'string' ? val : val[currentLang]);

  const UI = {
    zh: {
      htmlLang: 'zh-CN',
      pageTitle: 'NVIDIA 硬件图鉴 · NVIDIA-Hardware',
      metaDescription: '交互式 NVIDIA 硬件图鉴。从 2017 年的 DGX-1（V100）到 2026 年的 Vera Rubin VR200 NVL72，分层查看整机框架、CPU 与主存、GPU 模组与 SM 微架构数据通路。',
      h1Html: 'NVIDIA 硬件图鉴',
      headerSub: 'NVIDIA-Hardware',
      toolbarLabel: '图鉴控制',
      backToCompare: '返回对比',
      compareGroupLabel: '增删对比机',
      compareLabel: '对比机',
      compareRemove: '删除最后一台对比机',
      compareCountLabel: '当前整机数',
      compareAdd: '增加对比机',
      catalogBtn: '型号对照',
      langBtnText: 'EN',
      langBtnLabel: '切换为英文',
      themeLight: '浅色',
      themeDark: '深色',
      themeToLight: '切换为浅色主题',
      themeToDark: '切换为深色主题',
      motionLabel: '背景粒子',
      motionText: '粒子',
      fullscreenEnter: '全屏',
      fullscreenExit: '退出全屏',
      navLabel: '图鉴目录',
      navItems: ['整机框架', 'CPU 与主存', 'GPU 模组', 'SM 微架构'],
      isolate: '单独查看',
      discard: '移除此台',
      discardNth: (n) => '移除第 ' + n + ' 台整机',
      plateSystemTitle: '整机框架',
      plateSystemField: '产品型号',
      plateSystemAria: '整机型号',
      plateCpuTitle: 'CPU 与主存',
      plateCpuField: '产品型号',
      plateCpuAria: 'CPU 所在机型',
      plateGpuTitle: 'GPU 模组',
      plateGpuField: '规格示例',
      plateGpuAria: 'GPU 规格示例',
      plateCoreTitle: 'SM 微架构',
      plateCoreSub: ' · 计算核与数据通路',
      plateCoreArchField: '微架构',
      plateCoreArchAria: 'SM 微架构代际',
      plateCoreTopicField: '查阅',
      plateCoreTopicAria: 'SM 微架构查阅内容',
      coreOptions: {
        volta: 'Volta / Turing（V100 · T4）',
        ampere: 'Ampere / Ada（A100 · L40S · 4090）',
        hopper: 'Hopper（H100 · H20 · H200）',
        blackwell: 'Blackwell / Ultra（B200 · B300 · 5090）',
        rubin: 'Rubin（R200 · VR200）'
      },
      topicOptions: {
        diagram: '核内结构',
        paths: '数据通路',
        storage: '存储规格',
        units: '计算单元',
        precision: '精度与 NVFP4',
        ascend: '昇腾对照',
        tpu: 'TPU 对照'
      },
      branchHost: '展开主机侧，查看 CPU 与主存',
      branchDevice: '展开设备侧，查看 GPU 模组',
      branchDie: '展开 SM 微架构，查看核内结构',
      catalogTitle: 'NVIDIA 整机与 GPU 架构对照',
      catalogClose: '关闭型号对照',
      catalogRegion: '型号对照表',
      catalogHeaders: ['整机 / 超节点', '年份', '主机 CPU', '设备 GPU', 'SM 架构', '机内互联（Scale-Up）'],
      catalogFoot: '年份对应图鉴收录的配置示例；Rubin 细项以官方最终白皮书为准。',
      catalogSwitchTo: (name) => '切换到 ' + name,
      diagramFallbackAria: '硬件结构',
      zoomExpand: '放大',
      zoomOverview: '返回总览',
      zoomOverviewTitle: '返回总览 (Esc)',
      zoomExpandTitle: (title) => '放大' + title,
      backToTop: '回到顶部',
      sisterAtlasText: 'TPU 图鉴 ↗',
      sisterAtlasUrl: 'https://tpu-hardware.vercel.app/?lang=zh',
      pickerMatched: (machineName, n) => machineName + ' · 适配 ' + n + ' 项',
      pickerCustom: '混搭 ✓',
      pickerSelected: '已选 ✓',
      pickerMatch: '适配',
      pickerOther: '其他型号 · 可自由搭配',
      pickerCustomSuffix: '（自由搭配）',
      listSep: '、',
      // SVG strings
      rackRowFull: (c, s) => c + ' 计算托盘 · ' + s + ' NVLink 交换托盘 · 72 卡 NVLink 域',
      rackRowCompact: (c, s) => c + ' 计算托盘 · ' + s + ' NVLink 交换托盘 · 72 卡域',
      hostSubArm: 'Arm 一致性',
      hostSubSingle: '单路 x86',
      hostSubDual: '双路 x86',
      hostFrameFull: 'Host · 主机侧',
      hostFrameShort: 'Host',
      devFrameFull: 'Device · 设备侧',
      devFrameShort: 'Device',
      hostBottomArmRackCompact: '36×Arm · LPDDR5X',
      hostBottomArmRackFull: '托盘内 Arm CPU · LPDDR5X 一致性主存',
      hostBottomArmCompact: 'LPDDR5X 一致性',
      hostBottomArmFull: 'LPDDR5X 高带宽主机内存',
      hostBottomSingleCompact: '单路 DDR5',
      hostBottomSingleFull: '单路主机 · DDR5 本地内存',
      hostBottomDualFull: (inter, ram) => '双路 ' + inter + ' 互联 · ' + ram,
      sysDesc: (name, cpu, ncpu, family, ngpu, foot) => name + '，主机 ' + cpu + ' × ' + ncpu + '，设备 ' + family + ' × ' + ngpu + '。' + foot,
      cpuDualInfo: (cpu, ncpu) => cpu + ' × ' + ncpu + ' · 双路 NUMA 示意',
      cpuCoreCache: 'CPU 核心与片上缓存',
      registers: '寄存器',
      l1l2Cache: 'L1 / L2 缓存',
      l1l2Short: 'L1 / L2',
      regL1l2: '寄存器 · L1/L2',
      l3Shared: 'L3 缓存 · 多核共享',
      l3Short: 'L3 缓存',
      memCtrl: '内存控制器',
      memCtrlShort: '内存控制器',
      memChannel: '内存通道',
      ramDimm: (ram) => ram + ' 内存条',
      ramMain: (ram) => ram + ' 主存',
      cpuLocal: (i) => 'CPU ' + i + ' 本地',
      cpuLocalMem: (i) => 'CPU ' + i + ' 本地内存',
      cpuDualFoot: (ram, inter) => '双路 NUMA 架构：' + ram + ' 内存条按 CPU 分组直连，跨路经 ' + inter + ' 访问。',
      cpuSingleInfo: (cpu) => cpu + ' × 1 · 单路工作站',
      cpu0Single: 'CPU 0 · 单路主机',
      cpu0SingleShort: 'CPU 0 · 单路',
      cpuCoreReg: 'CPU 核 · 寄存器',
      l1l2Private: 'L1 / L2 私有缓存',
      ddr5CtrlPcieFull: 'DDR5 内存控制器 · PCIe 根复合体',
      ddr5CtrlPcieWide: '内存控制器 · PCIe 根复合体',
      ddr5Channel: 'DDR5 通道',
      ddr5Local: 'DDR5 本地主存',
      ddr5DimmSub: '双 / 四通道内存条',
      ddr5CtrlShort: 'DDR5 控制器',
      localDimmShort: '本地内存条',
      gpuPcieSlot: 'GPU PCIe 插槽（1–4 卡）',
      gpuPcieSlotSub: '主机内存经 PCIe 显式拷贝至显存',
      gpuPcieHead: 'GPU PCIe 插槽',
      gpuPcieShort: 'GPU PCIe',
      discreteGpu: '独立显卡（1–4 卡）',
      noCoherency: '无硬件内存一致性',
      hostVramCopy: '主机 ↔ 显存拷贝',
      pinnedDma: 'Pinned Memory / DMA',
      pcieBwLimit: 'PCIe 4/5 带宽受限',
      pcie1to4: '1–4 卡 PCIe',
      discreteVram: '独立显存',
      explicitDma: 'DMA 显式拷贝',
      pcieBwBound: '受 PCIe 带宽限制',
      cpuSingleFootNarrow: '单路工作站主机，DDR5 主存经 PCIe 4/5 通道向消费级 GPU 供数。',
      cpuSingleFootWide: '单路 x86 工作站：CPU 直连本地 DDR5 内存条，经 PCIe 4/5 与 1–4 张独立 GPU 通信。',
      cpuArmInfoRack: (cpu, ncpu) => cpu + ' × ' + ncpu + ' · 展示单颗一致性节点',
      cpuArmInfoSingle: (cpu, ncpu) => cpu + ' × ' + ncpu + ' · 一致性超级芯片',
      armCoherentPlatform: 'Arm 一致性平台',
      armCoherentCore: 'Arm 一致性核心',
      armCoreReg: 'Arm 核心 · 寄存器',
      armCoreRegShort: 'Arm 核 · 寄存器',
      armCoreOnly: 'Arm 核',
      armCoreL1l2: 'Arm 核 · L1/L2',
      l3ScfFull: '共享 L3 缓存（SCF 一致性互连）',
      l3ScfWide: '共享 L3 缓存 · 一致性总线',
      sharedL3: '共享 L3 缓存',
      lpddrCtrlFull: 'LPDDR5X 高带宽内存控制器',
      lpddrCtrlWide: 'LPDDR5X 内存控制器',
      lpddrCtrlShort: 'LPDDR5X 控制器',
      highBwMemCh: '高带宽内存通道',
      lpddrSoldered: 'LPDDR5X 焊接主存',
      lpddrSubFull: '高带宽低功耗主机内存',
      lpddrSubWide: '低功耗高带宽焊接内存',
      lpddrSubShort: '高带宽焊接内存',
      gpuUnifiedNarrow: 'GPU 设备侧 · 统一内存视图',
      gpuUnifiedNarrowSub: '硬件缓存一致 · GPU 直接高速访问 LPDDR5X',
      gpuUnifiedHead: 'GPU 统一内存',
      hwCoherent: '硬件缓存一致',
      hwCoherentSub: 'CPU 与 GPU 共享地址空间',
      hwCoherentSubGrid: '共享统一地址空间',
      directLpddr: '直访主机 LPDDR5X',
      directLpddrSub: '支撑 KV Cache 与超大权重卸载',
      directLpddrGrid: '直访 LPDDR5X',
      directLpddrGridSub: '免 PCIe 拷贝瓶颈',
      fasterThanPcie: '带宽远超传统 PCIe',
      cpuArmFoot: (cpu) => cpu + ' 本地挂载 LPDDR5X，经 NVLink-C2C（900 GB/s）与 GPU 共享硬件一致性统一内存视图。',
      compactRegCache: '寄存器 · L1/L2/L3',
      compactMcTo: (ram) => '内存控制器 → ' + ram,
      compactArmCache: 'Arm 核 · L1/L2/L3',
      compactX86Cache: 'x86 核 · L1/L2/L3',
      compactCtrlTo: (ram) => '控制器 → ' + ram,
      bwPrefix: (bw) => '带宽 ' + bw,
      highBwMemIf: '高带宽显存接口',
      memIf: '显存接口',
      dualDieTitle: '双 Die 统一逻辑 GPU',
      dualDieShort: '双 Die 统一逻辑 GPU',
      singleDieTitle: (fam) => fam + ' · 单 Die 封装',
      singleDieShort: (fam) => fam + ' · 单 Die',
      coherentBridge: '缓存一致桥接',
      smArrayDual: (n) => 'SM 计算阵列合计 · ' + n + ' SM',
      smArraySingle: (n) => 'GPC / SM 计算阵列 · ' + n + ' SM',
      smArrayGrid: (n) => 'SM 阵列 · ' + n + ' SM',
      smLegend: '蓝 CUDA Core · 橙 Tensor Core',
      smLegendShort: '蓝 CUDA Core · 橙 Tensor Core',
      ioDual: '对外高速互联 IO',
      ioSingle: '互联与主机接口',
      gpuRelatedShort: '关联机型',
      gpuRelatedFull: (fam) => fam + ' 关联机型',
      gpuDesc: (name, foot, io) => name + '，' + foot + '。互联：' + io,
      smTopNarrow: 'Global Memory ｜ 核外共享 L2',
      smTopWide: (l2) => 'Global Memory (HBM / GDDR)  ｜  核外共享 L2 Cache · ' + l2,
      smTopGridSlim: 'Global Memory ｜ 核外 L2',
      smTopGridWide: 'Global Memory (HBM/GDDR) ｜ 共享 L2 Cache',
      ldgStsTight: 'LDG / STS（经 RF）',
      ldgStsWide: 'LDG / STS（经寄存器中转）',
      cpAsyncTight: 'cp.async 旁路',
      cpAsyncWide: 'cp.async 异步旁路',
      cpAsyncSub: '绕过 RF 直达 SMEM',
      tmaOverview: 'TMA · 硬件异步张量引擎',
      tmaGridSlim: 'TMA 引擎',
      tmaGridWide: 'TMA 硬件张量搬运',
      smFrameTitle: 'SM · 流多处理器',
      smFrameShort: 'SM · 流多处理器',
      distClusterSub: 'Cluster 跨 SM',
      distClusterShort: 'Cluster 共享',
      distClusterFull: 'Cluster 跨 SM 共享',
      tmemTitleFull: 'TMEM · 专用张量内存',
      tmemBlackwellDetail: '256 KB · 释放 RF 累加',
      tmemRubinDetail: '延续优化 · 待白皮书',
      tmemRubinTight: '延续优化',
      warpShort: 'Warp 调度',
      warpFull: 'Warp 调度 + 分发',
      rfRubinShort: 'RF · 延续优化',
      rfAccCompact: 'RF 累加',
      termsShow: '术语',
      termsHide: '收起术语',
      smDesc: (short, rf, smem, hasTmem) => short + ' SM 微架构：包含 4 个 Sub-core、' + rf + ' 寄存器、' + smem + ' L1/SMEM' + (hasTmem ? ' 与专用张量内存 TMEM' : '') + '。',
      // SM table headers & strings
      tblPathsHeaders: ['搬运 / 执行机制', '起点 → 终点', '作用与架构特点'],
      tblStorageHeaders: ['存储层级', '容量与组织', '说明与特性'],
      tblUnitsHeaders: ['计算单元', '组织与指令', '支持精度与能力'],
      tblPrecisionFmtTitle: '精度格式与硬件算力原理',
      tblPrecisionFmtHeaders: ['精度格式', '位宽与存法', '算力变化原因与精度代价'],
      tblNvfp4Title: '为什么 RTX 4090 不支持原生 NVFP4，而 RTX 5090 支持',
      tblNvfp4Headers: ['硬件改动', 'RTX 4090（Ada · 4 代 Tensor Core）', 'RTX 5090（Blackwell · 5 代 Tensor Core）'],
      tblPrecisionFormula: '峰值算力 = 计算核数 × 单核每周期运算次数 × 时钟频率（一次乘加算 2 次）。1 PFLOPS = 1000 TFLOPS：端侧单芯在百 TFLOPS 级（如后摩 M50 约 100 TFLOPS bFP16 / 160 TOPS INT8，30W），机房单卡在 300–400 TFLOPS 级（如昇腾 910B，310W），宣传的 PFLOPS 机器是 8 卡服务器或数百卡集群总和。',
      tblPrecisionFoot: '低精度提速取决于芯片流片时是否焊入对应乘法与缩放电路；缺少原生硬件时只能软件反量化，省显存但不翻倍算力。',
      tblAscendHeaders: ['NVIDIA 概念', '昇腾对应', '机制与差异'],
      tblTpuHeaders: ['NVIDIA GPU', 'Google TPU（v4–v7）', '架构取舍与差异'],
      tblTpuFoot: 'GPU 靠硬件 Warp 调度与多层隐式 Cache 适配通用计算；TPU 靠超大脉动阵列、无隐式 Cache 的显式 VMEM 与 XLA 静态编译换取集群能效。',
      estTitle: (gpuName) => '显存与瓶颈估算 · ' + gpuName,
      estModelAria: '模型参数量',
      estPrecAria: '推理精度',
      estWeightLabel: '模型权重显存',
      estFitSingle: (mem) => '单卡可装（' + mem + ' GB）',
      estFitMulti: (need, total) => '需 ' + need + ' 卡（本机 ' + total + ' 卡' + (need <= total ? '可装' : '仍不足') + '）',
      estRidgeLabel: '算术强度拐点',
      estRidgeNative: (prec, tf) => prec + ' 原生 ' + tf + ' TFLOPS',
      estRidgeFallback: (prec, effPrec, tf) => '无原生 ' + prec + ' → 退回 ' + effPrec + ' (' + tf + ' TFLOPS)',
      estRidgeTbd: '待官方白皮书公布稠密算力',
      estDecodeLabel: 'Decode 理论上限',
      estDecodeSub: (bw, cards) => cards > 1 ? '按 ' + cards + ' 卡总带宽 ' + bw + ' 估算（不计通信开销）' : '按单卡带宽 ' + bw + ' ÷ 权重字节数估算',
      estPending: '待公布',
      gpuTdpUnit: 'W',
      gpuDenseTag: '稠密',
      tblStorageRubinFoot: 'Rubin 单 SM 内部片上 SRAM 精确字节数尚未完全公开，此处仅列出已公布架构延续方向。',
      tblStorageFoot: '所列为每 SM 标称片上容量；实际单线程块可用 SMEM 受保留与静态配置上限约束。',
      tblUnitsFoot: '具体 FP64/FP8/FP4 峰值算力因消费卡、推理卡与数据中心 SXM SKU 而异。',
      tblAscendFoot: '概念映射按计算与存储职责对齐，帮助双生态开发者快速迁移心智模型。'
    },
    en: {
      htmlLang: 'en',
      pageTitle: 'NVIDIA Hardware Atlas · NVIDIA-Hardware',
      metaDescription: 'Interactive NVIDIA GPU & System Hardware Atlas. Explore 15 systems from DGX-1 (V100, 2017) to Vera Rubin VR200 NVL72 (2026) across System, CPU & Memory, GPU Module, and SM Microarchitecture.',
      h1Html: 'NVIDIA Hardware<span class="title-suffix"> Atlas</span>',
      headerSub: 'NVIDIA-Hardware',
      toolbarLabel: 'Atlas controls',
      backToCompare: 'Back to compare',
      compareGroupLabel: 'Compare systems',
      compareLabel: 'Compare',
      compareRemove: 'Remove last comparison system',
      compareCountLabel: 'Active systems count',
      compareAdd: 'Add system to compare',
      catalogBtn: 'Catalog',
      langBtnText: '中文',
      langBtnLabel: 'Switch to Chinese',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeToLight: 'Switch to light theme',
      themeToDark: 'Switch to dark theme',
      motionLabel: 'Background particles',
      motionText: 'Particles',
      fullscreenEnter: 'Fullscreen',
      fullscreenExit: 'Exit fullscreen',
      navLabel: 'Atlas sections',
      navItems: ['System', 'CPU & RAM', 'GPU Module', 'SM Arch'],
      isolate: 'Focus',
      discard: 'Remove system',
      discardNth: (n) => 'Remove system ' + n,
      plateSystemTitle: 'System',
      plateSystemField: 'System',
      plateSystemAria: 'System model',
      plateCpuTitle: 'CPU & Memory',
      plateCpuField: 'System',
      plateCpuAria: 'Host CPU platform',
      plateGpuTitle: 'GPU Module',
      plateGpuField: 'SKU',
      plateGpuAria: 'GPU SKU',
      plateCoreTitle: 'SM Arch',
      plateCoreSub: ' · Core & Data Paths',
      plateCoreArchField: 'Arch',
      plateCoreArchAria: 'SM microarchitecture',
      plateCoreTopicField: 'View',
      plateCoreTopicAria: 'SM view',
      coreOptions: {
        volta: 'Volta / Turing (V100 · T4)',
        ampere: 'Ampere / Ada (A100 · L40S · 4090)',
        hopper: 'Hopper (H100 · H20 · H200)',
        blackwell: 'Blackwell / Ultra (B200 · B300 · 5090)',
        rubin: 'Rubin (R200 · VR200)'
      },
      topicOptions: {
        diagram: 'Block Diagram',
        paths: 'Data Paths',
        storage: 'Memory Specs',
        units: 'Compute Units',
        precision: 'Precision & NVFP4',
        ascend: 'NVIDIA ↔ Ascend',
        tpu: 'NVIDIA ↔ TPU'
      },
      branchHost: 'Expand host side to inspect CPU & memory',
      branchDevice: 'Expand device side to inspect GPU module',
      branchDie: 'Expand SM microarchitecture to inspect core internals',
      catalogTitle: 'NVIDIA Systems & GPU Architecture Catalog',
      catalogClose: 'Close catalog',
      catalogRegion: 'System comparison table',
      catalogHeaders: ['System / Supernode', 'Year', 'Host CPU', 'Device GPU', 'SM Arch', 'Scale-Up Interconnect'],
      catalogFoot: 'Years reflect representative configurations in this atlas; unannounced Rubin details remain subject to the official architecture whitepaper.',
      catalogSwitchTo: (name) => 'Switch to ' + name,
      diagramFallbackAria: 'Hardware diagram',
      zoomExpand: 'Expand',
      zoomOverview: 'Overview',
      zoomOverviewTitle: 'Back to overview (Esc)',
      zoomExpandTitle: (title) => 'Expand ' + title,
      backToTop: 'Back to top',
      sisterAtlasText: 'TPU Atlas ↗',
      sisterAtlasUrl: 'https://tpu-hardware.vercel.app/?lang=en',
      pickerMatched: (machineName, n) => machineName + ' · ' + n + ' matched',
      pickerCustom: 'Custom ✓',
      pickerSelected: 'Selected ✓',
      pickerMatch: 'Match',
      pickerOther: 'Other models · Mix & match',
      pickerCustomSuffix: ' (Custom)',
      listSep: ', ',
      // SVG strings
      rackRowFull: (c, s) => c + ' Compute Trays · ' + s + ' NVLink Switch Trays · 72-GPU Domain',
      rackRowCompact: (c, s) => c + ' Compute · ' + s + ' Switch Trays · 72-GPU',
      hostSubArm: 'Arm Coherent',
      hostSubSingle: 'Single x86',
      hostSubDual: 'Dual x86',
      hostFrameFull: 'Host',
      hostFrameShort: 'Host',
      devFrameFull: 'Device',
      devFrameShort: 'Device',
      hostBottomArmRackCompact: '36×Arm · LPDDR5X',
      hostBottomArmRackFull: 'In-Tray Arm CPU · Coherent LPDDR5X',
      hostBottomArmCompact: 'Coherent LPDDR5X',
      hostBottomArmFull: 'High-BW LPDDR5X Host Memory',
      hostBottomSingleCompact: 'Single DDR5',
      hostBottomSingleFull: 'Single Socket · Local DDR5',
      hostBottomDualFull: (inter, ram) => 'Dual ' + inter + ' · ' + ram,
      sysDesc: (name, cpu, ncpu, family, ngpu, foot) => name + ', host ' + cpu + ' × ' + ncpu + ', device ' + family + ' × ' + ngpu + '. ' + foot,
      cpuDualInfo: (cpu, ncpu) => cpu + ' × ' + ncpu + ' · Dual-Socket NUMA',
      cpuCoreCache: 'CPU Cores & On-Chip Cache',
      registers: 'Registers',
      l1l2Cache: 'L1 / L2 Cache',
      l1l2Short: 'L1 / L2',
      regL1l2: 'Regs · L1/L2',
      l3Shared: 'L3 Cache · Shared',
      l3Short: 'L3 Cache',
      memCtrl: 'Memory Controller',
      memCtrlShort: 'Mem Controller',
      memChannel: 'Mem Channels',
      ramDimm: (ram) => ram + ' DIMMs',
      ramMain: (ram) => ram + ' RAM',
      cpuLocal: (i) => 'CPU ' + i + ' Local',
      cpuLocalMem: (i) => 'CPU ' + i + ' Local RAM',
      cpuDualFoot: (ram, inter) => 'Dual-socket NUMA: ' + ram + ' DIMMs attach locally per socket; cross-socket traffic traverses ' + inter + '.',
      cpuSingleInfo: (cpu) => cpu + ' × 1 · Single-Socket Workstation',
      cpu0Single: 'CPU 0 · Single Socket',
      cpu0SingleShort: 'CPU 0 · Single',
      cpuCoreReg: 'CPU Cores · Registers',
      l1l2Private: 'Private L1 / L2 Cache',
      ddr5CtrlPcieFull: 'DDR5 Controller · PCIe Root Complex',
      ddr5CtrlPcieWide: 'Memory Ctrl · PCIe Root Complex',
      ddr5Channel: 'DDR5 Ch.',
      ddr5Local: 'Local DDR5 RAM',
      ddr5DimmSub: 'Dual / Quad-Ch DIMMs',
      ddr5CtrlShort: 'DDR5 Controller',
      localDimmShort: 'Local DIMMs',
      gpuPcieSlot: 'GPU PCIe Slots (1–4 GPUs)',
      gpuPcieSlotSub: 'Explicit host-to-VRAM copies over PCIe',
      gpuPcieHead: 'GPU PCIe Slots',
      gpuPcieShort: 'GPU PCIe',
      discreteGpu: 'Discrete GPUs (1–4)',
      noCoherency: 'No HW cache coherency',
      hostVramCopy: 'Host ↔ VRAM Copy',
      pinnedDma: 'Pinned Memory / DMA',
      pcieBwLimit: 'PCIe 4/5 BW limited',
      pcie1to4: '1–4× PCIe GPU',
      discreteVram: 'Discrete VRAM',
      explicitDma: 'Explicit DMA',
      pcieBwBound: 'PCIe BW bound',
      cpuSingleFootNarrow: 'Single-socket workstation feeding discrete GPUs from local DDR5 over PCIe 4/5.',
      cpuSingleFootWide: 'Single-socket x86 workstation: local DDR5 DIMMs communicate with 1–4 discrete GPUs over PCIe 4/5.',
      cpuArmInfoRack: (cpu, ncpu) => cpu + ' × ' + ncpu + ' · Single Coherent Node',
      cpuArmInfoSingle: (cpu, ncpu) => cpu + ' × ' + ncpu + ' · Coherent Superchip',
      armCoherentPlatform: 'Arm Coherent',
      armCoherentCore: 'Arm Coherent',
      armCoreReg: 'Arm Cores · Registers',
      armCoreRegShort: 'Arm Cores · Regs',
      armCoreOnly: 'Arm Cores',
      armCoreL1l2: 'Arm · L1/L2',
      l3ScfFull: 'Shared L3 Cache (SCF Coherent Fabric)',
      l3ScfWide: 'Shared L3 · Coherent Fabric',
      sharedL3: 'Shared L3 Cache',
      lpddrCtrlFull: 'High-BW LPDDR5X Memory Controller',
      lpddrCtrlWide: 'LPDDR5X Memory Controller',
      lpddrCtrlShort: 'LPDDR5X Ctrl',
      highBwMemCh: 'High-BW Channels',
      lpddrSoldered: 'Soldered LPDDR5X',
      lpddrSubFull: 'High-BW low-power host memory',
      lpddrSubWide: 'High-BW low-power memory',
      lpddrSubShort: 'High-BW soldered',
      gpuUnifiedNarrow: 'GPU Device · Unified Coherent Memory',
      gpuUnifiedNarrowSub: 'HW coherent · Direct LPDDR5X access',
      gpuUnifiedHead: 'Unified Memory',
      hwCoherent: 'HW Cache Coherent',
      hwCoherentSub: 'Shared CPU–GPU address space',
      hwCoherentSubGrid: 'Shared address space',
      directLpddr: 'Direct LPDDR5X',
      directLpddrSub: 'KV Cache & large weight offload',
      directLpddrGrid: 'Direct LPDDR5X',
      directLpddrGridSub: 'Bypasses PCIe copy wall',
      fasterThanPcie: 'Far exceeds PCIe BW',
      cpuArmFoot: (cpu) => cpu + ' attaches local LPDDR5X and shares a hardware-coherent Unified Memory view with GPUs over NVLink-C2C (900 GB/s).',
      compactRegCache: 'Regs · L1/L2/L3',
      compactMcTo: (ram) => 'Mem Ctrl → ' + ram,
      compactArmCache: 'Arm · L1/L2/L3',
      compactX86Cache: 'x86 · L1/L2/L3',
      compactCtrlTo: (ram) => 'Ctrl → ' + ram,
      bwPrefix: (bw) => 'BW ' + bw,
      highBwMemIf: 'High-BW Memory Interface',
      memIf: 'Memory I/F',
      dualDieTitle: 'Dual-Die Unified Logical GPU',
      dualDieShort: 'Dual-Die Logical GPU',
      singleDieTitle: (fam) => fam + ' · Single-Die Package',
      singleDieShort: (fam) => fam + ' · Single Die',
      coherentBridge: 'Coherent Bridge',
      smArrayDual: (n) => 'Total SM Array · ' + n + ' SMs',
      smArraySingle: (n) => 'GPC / SM Array · ' + n + ' SMs',
      smArrayGrid: (n) => 'SM Array · ' + n + ' SMs',
      smLegend: 'Blue: CUDA Core · Orange: Tensor Core',
      smLegendShort: 'Blue CUDA · Orange Tensor',
      ioDual: 'High-Speed Interconnect IO',
      ioSingle: 'Interconnect & Host IO',
      gpuRelatedShort: 'Systems',
      gpuRelatedFull: (fam) => fam + ' Systems',
      gpuDesc: (name, foot, io) => name + ', ' + foot + '. IO: ' + io,
      smTopNarrow: 'Global Memory | Shared L2',
      smTopWide: (l2) => 'Global Memory (HBM / GDDR) | Shared L2 · ' + l2,
      smTopGridSlim: 'Global Mem | Shared L2',
      smTopGridWide: 'Global Memory (HBM/GDDR) | Shared L2',
      ldgStsTight: 'LDG / STS (via RF)',
      ldgStsWide: 'LDG / STS (via Register File)',
      cpAsyncTight: 'cp.async Bypass',
      cpAsyncWide: 'cp.async Async Bypass',
      cpAsyncSub: 'Bypasses RF to SMEM',
      tmaOverview: 'TMA · HW Async Tensor Engine',
      tmaGridSlim: 'TMA Engine',
      tmaGridWide: 'TMA Async Tensor Engine',
      smFrameTitle: 'SM · Streaming Multiprocessor',
      smFrameShort: 'SM · Multiprocessor',
      distClusterSub: 'Cluster SMEM',
      distClusterShort: 'Cluster Shared',
      distClusterFull: 'Cluster Cross-SM Shared',
      tmemTitleFull: 'TMEM · Tensor Memory',
      tmemBlackwellDetail: '256 KB · Frees RF Acc.',
      tmemRubinDetail: 'TBD · Official Whitepaper',
      tmemRubinTight: 'TBD (Spec)',
      warpShort: 'Warp Sched',
      warpFull: 'Warp Scheduler + Dispatch',
      rfRubinShort: 'RF · TBD',
      rfAccCompact: 'RF Acc',
      termsShow: 'Terms',
      termsHide: 'Hide terms',
      smDesc: (short, rf, smem, hasTmem) => short + ' SM microarchitecture: 4 Sub-cores, ' + rf + ' Register File, ' + smem + ' L1/SMEM' + (hasTmem ? ', and dedicated Tensor Memory (TMEM)' : '') + '.',
      // SM table headers & strings
      tblPathsHeaders: ['Mechanism / Instruction', 'Source → Destination', 'Role & Architectural Notes'],
      tblStorageHeaders: ['Memory Tier', 'Capacity & Organization', 'Notes & Characteristics'],
      tblUnitsHeaders: ['Execution Unit', 'Organization & ISA', 'Supported Precision & Capabilities'],
      tblPrecisionFmtTitle: 'Precision Formats & Hardware Throughput',
      tblPrecisionFmtHeaders: ['Format', 'Bit Width & Layout', 'Why Throughput Changes & Accuracy Tradeoff'],
      tblNvfp4Title: 'Why RTX 4090 Lacks Native NVFP4 While RTX 5090 Supports It',
      tblNvfp4Headers: ['Silicon Change', 'RTX 4090 (Ada · 4th-Gen Tensor Core)', 'RTX 5090 (Blackwell · 5th-Gen Tensor Core)'],
      tblPrecisionFormula: 'Peak Compute = Cores × Ops/Cycle/Core × Clock (FMA counts as 2 ops). 1 PFLOPS = 1000 TFLOPS: palm-sized edge NPUs sit around ~100 TFLOPS (~30W), single datacenter cards around 300–400+ TFLOPS (~310W), while multi-PFLOPS machines aggregate 8-GPU servers or hundred-GPU clusters.',
      tblPrecisionFoot: 'Low-precision speedup requires dedicated multiplier and scaling silicon; without it, software dequantization saves VRAM but does not double compute throughput.',
      tblAscendHeaders: ['NVIDIA Concept', 'Huawei Ascend Equivalent', 'Mechanism & Key Differences'],
      tblTpuHeaders: ['NVIDIA GPU', 'Google TPU (v4–v7)', 'Architectural Tradeoffs'],
      tblTpuFoot: 'GPUs rely on hardware warp scheduling and implicit caches for generality; TPUs trade generality for giant systolic arrays, software-managed VMEM, and XLA static compilation.',
      estTitle: (gpuName) => 'Memory & Bottleneck Estimator · ' + gpuName,
      estModelAria: 'Model parameter count',
      estPrecAria: 'Inference precision',
      estWeightLabel: 'Weight Memory',
      estFitSingle: (mem) => 'Fits 1 GPU (' + mem + ' GB)',
      estFitMulti: (need, total) => 'Needs ' + need + ' GPUs (' + total + ' in system' + (need <= total ? ', fits' : ', short') + ')',
      estRidgeLabel: 'Roofline Ridge Point',
      estRidgeNative: (prec, tf) => 'Native ' + prec + ' · ' + tf + ' TFLOPS',
      estRidgeFallback: (prec, effPrec, tf) => 'No native ' + prec + ' → fallback ' + effPrec + ' (' + tf + ' TFLOPS)',
      estRidgeTbd: 'Dense TFLOPS pending whitepaper',
      estDecodeLabel: 'Decode Ceiling',
      estDecodeSub: (bw, cards) => cards > 1 ? 'Est. from ' + cards + '-GPU BW ' + bw + ' (excl. comm)' : 'Est. from ' + bw + ' BW ÷ weight bytes',
      estPending: 'TBD',
      gpuTdpUnit: 'W',
      gpuDenseTag: 'Dense',
      tblStorageRubinFoot: 'Exact per-SM on-chip SRAM capacities for Rubin are not yet fully published; only officially confirmed architectural continuity is shown.',
      tblStorageFoot: 'Nominal per-SM on-chip capacity; usable Shared Memory per thread block is bounded by driver reservation and static opt-in limits.',
      tblUnitsFoot: 'Peak FP64/FP8/FP4 throughput varies across consumer, inference, and datacenter SXM SKUs.',
      tblAscendFoot: 'Concept mapping aligns compute and memory responsibilities to help cross-ecosystem engineers transfer mental models.'
    }
  };
  const ui = (key) => UI[currentLang][key];

  // 15 NVIDIA systems and supernodes (2017–2026).
  const products = [
    {
      name: bi('RTX 4090 / 5090 工作站', 'RTX 4090 / 5090 Workstation'),
      year: '2022–2025',
      use: bi('个人研发、本地推理对照', 'Personal R&D, local inference baseline'),
      cpu: bi('x86 桌面 / 工作站 CPU', 'x86 Desktop / Workstation CPU'),
      cpuShort: bi('x86 桌面', 'x86 Workstation'),
      ncpu: 1, cpuType: 'single-x86', cpuInter: '',
      ram: 'DDR5', family: 'RTX', ngpu: 4, ngpuLabel: '1–4',
      hostLink: 'PCIe 4/5', noNvlink: true,
      scaleUp: bi('无 NVLink · PCIe 4/5', 'No NVLink · PCIe 4/5'),
      scaleUpShort: bi('无 NVLink · PCIe 4/5', 'No NVLink · PCIe 4/5'),
      scaleOut: bi('常规以太网（1G / 10GbE）', 'Standard Ethernet (1G / 10GbE)'),
      trays: null,
      formFactor: bi('工作站', 'Workstation'),
      coreCompat: ['ampere', 'blackwell']
    },
    {
      name: bi('边缘推理服务器（T4 / L4）', 'Edge Inference Server (T4 / L4)'),
      year: '2018–2023',
      use: bi('轻量推理、视频转码', 'Lightweight inference, video transcoding'),
      cpu: bi('Intel Xeon', 'Intel Xeon'),
      cpuShort: bi('Intel Xeon', 'Intel Xeon'),
      ncpu: 2, cpuType: 'dual-x86', cpuInter: 'UPI',
      ram: 'DDR4/5', family: 'Edge', ngpu: 8, ngpuLabel: null,
      hostLink: 'PCIe 3/4', noNvlink: true,
      scaleUp: bi('无 NVLink · PCIe 3/4', 'No NVLink · PCIe 3/4'),
      scaleUpShort: bi('无 NVLink · PCIe 3/4', 'No NVLink · PCIe 3/4'),
      scaleOut: bi('25G / 100G 以太网', '25G / 100G Ethernet'),
      trays: null,
      formFactor: bi('推理服务器', 'Inference Server'),
      coreCompat: ['volta', 'ampere']
    },
    {
      name: bi('HGX / OVX L40S', 'HGX / OVX L40S'),
      year: '2023',
      use: bi('多模态推理、图形渲染', 'Multimodal inference, graphics rendering'),
      cpu: bi('Intel Xeon / AMD EPYC', 'Intel Xeon / AMD EPYC'),
      cpuShort: bi('Xeon / EPYC', 'Xeon / EPYC'),
      ncpu: 2, cpuType: 'dual-x86', cpuInter: 'UPI / IF',
      ram: 'DDR5', family: 'L40S', ngpu: 8, ngpuLabel: null,
      hostLink: 'PCIe 4', noNvlink: true,
      scaleUp: bi('无 NVLink · PCIe 4', 'No NVLink · PCIe 4'),
      scaleUpShort: bi('无 NVLink · PCIe 4', 'No NVLink · PCIe 4'),
      scaleOut: bi('ConnectX-7 400G · BlueField-3 DPU', 'ConnectX-7 400G · BlueField-3 DPU'),
      trays: null,
      formFactor: bi('单机示例', 'Single-Node'),
      coreCompat: ['ampere']
    },
    {
      name: bi('DGX-1（V100）', 'DGX-1 (V100)'),
      year: '2017',
      use: bi('早期深度学习训练', 'Early deep learning training'),
      cpu: bi('Intel Xeon', 'Intel Xeon'),
      cpuShort: bi('Intel Xeon', 'Intel Xeon'),
      ncpu: 2, cpuType: 'dual-x86', cpuInter: 'UPI',
      ram: 'DDR4', family: 'V100', ngpu: 8, ngpuLabel: null,
      hostLink: 'PCIe 3', noNvlink: false,
      scaleUp: bi('NVLink 2 混合立方体（300 GB/s）', 'NVLink 2 Hybrid Cube-Mesh (300 GB/s)'),
      scaleUpShort: bi('NVLink 2 混合立方体', 'NVLink 2 · 300 GB/s'),
      scaleOut: bi('4× InfiniBand EDR 100G', '4× InfiniBand EDR 100G'),
      trays: null,
      formFactor: bi('单机示例', 'Single-Node'),
      coreCompat: ['volta']
    },
    {
      name: bi('DGX-2（V100）', 'DGX-2 (V100)'),
      year: '2018',
      use: bi('大规模训练（首代 NVSwitch）', 'Large-scale training (1st-gen NVSwitch)'),
      cpu: bi('Intel Xeon', 'Intel Xeon'),
      cpuShort: bi('Intel Xeon', 'Intel Xeon'),
      ncpu: 2, cpuType: 'dual-x86', cpuInter: 'UPI',
      ram: 'DDR4', family: 'V100', ngpu: 16, ngpuLabel: null,
      hostLink: 'PCIe 3', noNvlink: false,
      scaleUp: bi('12 颗 NVSwitch 全互联（300 GB/s）', '12× NVSwitch Full Mesh (300 GB/s)'),
      scaleUpShort: bi('12× NVSwitch 全互联', '12× NVSwitch · 300 GB/s'),
      scaleOut: bi('8× InfiniBand EDR 100G', '8× InfiniBand EDR 100G'),
      trays: null,
      formFactor: bi('16 卡整机', '16-GPU System'),
      coreCompat: ['volta']
    },
    {
      name: bi('DGX A100', 'DGX A100'),
      year: '2020',
      use: bi('大模型训练与推理', 'LLM training & inference'),
      cpu: bi('AMD EPYC', 'AMD EPYC'),
      cpuShort: bi('AMD EPYC', 'AMD EPYC'),
      ncpu: 2, cpuType: 'dual-x86', cpuInter: 'Infinity Fabric',
      ram: 'DDR4', family: 'A100', ngpu: 8, ngpuLabel: null,
      hostLink: 'PCIe 4', noNvlink: false,
      scaleUp: bi('NVLink 3 + NVSwitch（600 GB/s）', 'NVLink 3 + NVSwitch (600 GB/s)'),
      scaleUpShort: bi('NVLink 3 + NVSwitch', 'NVLink 3 · 600 GB/s'),
      scaleOut: bi('8× ConnectX-6 IB HDR 200G', '8× ConnectX-6 IB HDR 200G'),
      trays: null,
      formFactor: bi('单机示例', 'Single-Node'),
      coreCompat: ['ampere']
    },
    {
      name: bi('HGX A800', 'HGX A800'),
      year: '2022',
      use: bi('国内合规训练与推理', 'Export-compliant training & inference'),
      cpu: bi('Intel Xeon / AMD EPYC', 'Intel Xeon / AMD EPYC'),
      cpuShort: bi('Xeon / EPYC', 'Xeon / EPYC'),
      ncpu: 2, cpuType: 'dual-x86', cpuInter: 'UPI / IF',
      ram: 'DDR4', family: 'A800', ngpu: 8, ngpuLabel: null,
      hostLink: 'PCIe 4', noNvlink: false,
      scaleUp: bi('NVLink 3 限速（400 GB/s）', 'NVLink 3 Capped (400 GB/s)'),
      scaleUpShort: bi('NVLink 3 限速 400 GB/s', 'NVLink 3 · 400 GB/s'),
      scaleOut: bi('IB HDR 200G / RoCE', 'IB HDR 200G / RoCE'),
      trays: null,
      formFactor: bi('单机示例', 'Single-Node'),
      coreCompat: ['ampere']
    },
    {
      name: bi('DGX H100', 'DGX H100'),
      year: '2023',
      use: bi('万亿级预训练与推理', 'Trillion-scale pretraining & inference'),
      cpu: bi('Intel Xeon', 'Intel Xeon'),
      cpuShort: bi('Intel Xeon', 'Intel Xeon'),
      ncpu: 2, cpuType: 'dual-x86', cpuInter: 'UPI',
      ram: 'DDR5', family: 'H100', ngpu: 8, ngpuLabel: null,
      hostLink: 'PCIe 5', noNvlink: false,
      scaleUp: bi('NVLink 4 + NVSwitch（900 GB/s）', 'NVLink 4 + NVSwitch (900 GB/s)'),
      scaleUpShort: bi('NVLink 4 + NVSwitch', 'NVLink 4 · 900 GB/s'),
      scaleOut: bi('8× ConnectX-7 400G IB · BlueField-3', '8× ConnectX-7 400G IB · BlueField-3'),
      trays: null,
      formFactor: bi('单机示例', 'Single-Node'),
      coreCompat: ['hopper']
    },
    {
      name: bi('HGX H800 / H20', 'HGX H800 / H20'),
      year: '2023–2024',
      use: bi('国内合规训练（H800）/ 推理（H20）', 'Export-compliant training (H800) / inference (H20)'),
      cpu: bi('Intel Xeon', 'Intel Xeon'),
      cpuShort: bi('Intel Xeon', 'Intel Xeon'),
      ncpu: 2, cpuType: 'dual-x86', cpuInter: 'UPI',
      ram: 'DDR5', family: 'H20/H800', ngpu: 8, ngpuLabel: null,
      hostLink: 'PCIe 5', noNvlink: false,
      scaleUp: bi('H800 400 GB/s · H20 保留 900 GB/s', 'H800 400 GB/s · H20 Full 900 GB/s'),
      scaleUpShort: bi('H800 400G · H20 900G', 'H800 400G · H20 900G'),
      scaleOut: bi('ConnectX-7 400G IB / RoCE', 'ConnectX-7 400G IB / RoCE'),
      trays: null,
      formFactor: bi('单机示例', 'Single-Node'),
      coreCompat: ['hopper']
    },
    {
      name: bi('GH200 Grace Hopper', 'GH200 Grace Hopper'),
      year: '2023',
      use: bi('统一内存超大上下文 / 科学计算', 'Unified memory long-context / HPC'),
      cpu: bi('Grace CPU (Arm)', 'Grace CPU (Arm)'),
      cpuShort: bi('Grace CPU', 'Grace CPU'),
      ncpu: 1, cpuType: 'arm-coherent', cpuInter: '',
      ram: 'LPDDR5X', family: 'H100', ngpu: 1, ngpuLabel: null,
      hostLink: 'NVLink-C2C', noNvlink: false,
      scaleUp: bi('NVLink-C2C 900 GB/s 一致性直连', 'NVLink-C2C 900 GB/s Coherent'),
      scaleUpShort: bi('NVLink-C2C 900 GB/s', 'NVLink-C2C · 900 GB/s'),
      scaleOut: bi('ConnectX-7 400G IB · BlueField-3', 'ConnectX-7 400G IB · BlueField-3'),
      trays: null,
      formFactor: bi('超级芯片节点', 'Superchip Node'),
      coreCompat: ['hopper']
    },
    {
      name: bi('DGX H200', 'DGX H200'),
      year: '2024',
      use: bi('大模型推理与长上下文训练', 'LLM inference & long-context training'),
      cpu: bi('Intel Xeon', 'Intel Xeon'),
      cpuShort: bi('Intel Xeon', 'Intel Xeon'),
      ncpu: 2, cpuType: 'dual-x86', cpuInter: 'UPI',
      ram: 'DDR5', family: 'H200', ngpu: 8, ngpuLabel: null,
      hostLink: 'PCIe 5', noNvlink: false,
      scaleUp: bi('NVLink 4 + NVSwitch（900 GB/s）', 'NVLink 4 + NVSwitch (900 GB/s)'),
      scaleUpShort: bi('NVLink 4 + NVSwitch', 'NVLink 4 · 900 GB/s'),
      scaleOut: bi('8× ConnectX-7 400G IB · BlueField-3', '8× ConnectX-7 400G IB · BlueField-3'),
      trays: null,
      formFactor: bi('单机示例', 'Single-Node'),
      coreCompat: ['hopper']
    },
    {
      name: bi('DGX B200', 'DGX B200'),
      year: '2025',
      use: bi('下一代单机预训练与推理', 'Next-gen single-node training & inference'),
      cpu: bi('Intel Xeon', 'Intel Xeon'),
      cpuShort: bi('Intel Xeon', 'Intel Xeon'),
      ncpu: 2, cpuType: 'dual-x86', cpuInter: 'UPI',
      ram: 'DDR5', family: 'B200', ngpu: 8, ngpuLabel: null,
      hostLink: 'PCIe 5', noNvlink: false,
      scaleUp: bi('NVLink 5 + NVSwitch（1.8 TB/s）', 'NVLink 5 + NVSwitch (1.8 TB/s)'),
      scaleUpShort: bi('NVLink 5 + NVSwitch', 'NVLink 5 · 1.8 TB/s'),
      scaleOut: bi('ConnectX-7/8 · BlueField-3 DPU', 'ConnectX-7/8 · BlueField-3 DPU'),
      trays: null,
      formFactor: bi('单机示例', 'Single-Node'),
      coreCompat: ['blackwell']
    },
    {
      name: bi('GB200 NVL72', 'GB200 NVL72'),
      year: '2025',
      use: bi('万亿 MoE 分布式训练与推理', 'Trillion-param MoE training & inference'),
      cpu: bi('Grace CPU (Arm)', 'Grace CPU (Arm)'),
      cpuShort: bi('Grace CPU', 'Grace CPU'),
      ncpu: 36, cpuType: 'arm-coherent', cpuInter: '',
      ram: 'LPDDR5X', family: 'B200', ngpu: 72, ngpuLabel: null,
      hostLink: 'NVLink-C2C', noNvlink: false,
      scaleUp: bi('NVLink 5 域 130 TB/s（72 卡）', 'NVLink 5 Domain 130 TB/s (72 GPUs)'),
      scaleUpShort: bi('NVLink 5 域 130 TB/s', 'NVLink 5 · 130 TB/s'),
      scaleOut: bi('Quantum-X800 IB / Spectrum-X · BlueField-3', 'Quantum-X800 IB / Spectrum-X · BlueField-3'),
      trays: { compute: 18, sw: 9 },
      formFactor: bi('NVL72 超节点', 'NVL72 Supernode'),
      coreCompat: ['blackwell']
    },
    {
      name: bi('GB300 NVL72', 'GB300 NVL72'),
      year: '2025–2026',
      use: bi('慢思考推理（Test-Time Scaling）', 'Reasoning & Test-Time Scaling'),
      cpu: bi('Grace CPU (Arm)', 'Grace CPU (Arm)'),
      cpuShort: bi('Grace CPU', 'Grace CPU'),
      ncpu: 36, cpuType: 'arm-coherent', cpuInter: '',
      ram: 'LPDDR5X', family: 'B300', ngpu: 72, ngpuLabel: null,
      hostLink: 'NVLink-C2C', noNvlink: false,
      scaleUp: bi('NVLink 5 域 130 TB/s · 20 TB HBM3e', 'NVLink 5 Domain 130 TB/s · 20 TB HBM3e'),
      scaleUpShort: bi('NVLink 5 域 130 TB/s', 'NVLink 5 · 130 TB/s'),
      scaleOut: bi('ConnectX-8 800G · Quantum-X800 / Spectrum-X', 'ConnectX-8 800G · Quantum-X800 / Spectrum-X'),
      trays: { compute: 18, sw: 9 },
      formFactor: bi('NVL72 超节点', 'NVL72 Supernode'),
      coreCompat: ['blackwell']
    },
    {
      name: bi('Vera Rubin VR200 NVL72', 'Vera Rubin VR200 NVL72'),
      year: '2026',
      use: bi('智能体与下一代万亿级训推', 'Agentic AI & next-gen trillion-scale'),
      cpu: bi('Vera CPU (Arm)', 'Vera CPU (Arm)'),
      cpuShort: bi('Vera CPU', 'Vera CPU'),
      ncpu: 36, cpuType: 'arm-coherent', cpuInter: '',
      ram: 'LPDDR5X', family: 'R200', ngpu: 72, ngpuLabel: null,
      hostLink: 'NVLink-C2C', noNvlink: false,
      scaleUp: bi('NVLink 6 域 260 TB/s（72 卡）', 'NVLink 6 Domain 260 TB/s (72 GPUs)'),
      scaleUpShort: bi('NVLink 6 域 260 TB/s', 'NVLink 6 · 260 TB/s'),
      scaleOut: bi('ConnectX-9 1.6T · Spectrum-X · BlueField-4', 'ConnectX-9 1.6T · Spectrum-X · BlueField-4'),
      trays: { compute: 18, sw: 9 },
      formFactor: bi('NVL72 超节点', 'NVL72 Supernode'),
      coreCompat: ['rubin']
    }
  ];

  // 12 GPU families and verified SKU parameters.
  const families = {
    'RTX': {
      dies: 1, memType: 'GDDR', archLabel: bi('Ada / Blackwell', 'Ada / Blackwell'),
      sku: [
        {
          name: 'RTX 4090 · 24 GB', sm: 128, mem: '24 GB GDDR6X', bw: '1.01 TB/s',
          memGb: 24, bwTbs: 1.01, bf16: 165, fp8: 330, fp4: null, tdp: 450,
          l2: bi('72 MB', '72 MB'),
          io: bi('PCIe 4 · 无 NVLink', 'PCIe 4 · No NVLink'),
          stacks: 0,
          note: bi('消费级旗舰 · 本地研发对照', 'Consumer flagship · Local R&D baseline')
        },
        {
          name: 'RTX 5090 · 32 GB', sm: 170, mem: '32 GB GDDR7', bw: '1.79 TB/s',
          memGb: 32, bwTbs: 1.79, bf16: 209.5, fp8: 838, fp4: 1676, tdp: 575,
          l2: bi('96 MB', '96 MB'),
          io: bi('PCIe 5 · 无 NVLink', 'PCIe 5 · No NVLink'),
          stacks: 0,
          note: bi('消费级旗舰 · 原生 FP4 推理', 'Consumer flagship · Native FP4 inference')
        }
      ]
    },
    'Edge': {
      dies: 1, memType: 'GDDR', archLabel: bi('Turing / Ada', 'Turing / Ada'),
      sku: [
        {
          name: 'T4 · 16 GB', sm: 40, mem: '16 GB GDDR6', bw: '320 GB/s',
          memGb: 16, bwTbs: 0.32, bf16: 65, bf16Label: 'FP16', fp8: null, fp4: null, tdp: 70,
          l2: bi('4 MB', '4 MB'),
          io: bi('PCIe 3 · 70 W 无 NVLink', 'PCIe 3 · 70 W · No NVLink'),
          stacks: 0,
          note: bi('半高半长边缘推理卡', 'Low-profile edge inference GPU')
        },
        {
          name: 'L4 · 24 GB', sm: 58, mem: '24 GB GDDR6', bw: '300 GB/s',
          memGb: 24, bwTbs: 0.30, bf16: 121, fp8: 242, fp4: null, tdp: 72,
          l2: bi('48 MB', '48 MB'),
          io: bi('PCIe 4 · 72 W 无 NVLink', 'PCIe 4 · 72 W · No NVLink'),
          stacks: 0,
          note: bi('低功耗视频转码与轻量推理', 'Low-power video transcoding & inference')
        }
      ]
    },
    'L40S': {
      dies: 1, memType: 'GDDR', archLabel: bi('Ada Lovelace', 'Ada Lovelace'),
      sku: [
        {
          name: 'L40S PCIe · 48 GB', sm: 142, mem: '48 GB GDDR6 ECC', bw: '864 GB/s',
          memGb: 48, bwTbs: 0.864, bf16: 366, fp8: 733, fp4: null, tdp: 350,
          l2: bi('96 MB', '96 MB'),
          io: bi('PCIe 4 · 无 NVLink', 'PCIe 4 · No NVLink'),
          stacks: 0,
          note: bi('多模态推理与图形渲染卡', 'Multimodal inference & graphics rendering')
        }
      ]
    },
    'V100': {
      dies: 1, memType: 'HBM', archLabel: bi('Volta', 'Volta'),
      sku: [
        {
          name: 'V100 SXM2/3 · 32 GB', sm: 80, mem: '32 GB HBM2 × 4', bw: '900 GB/s',
          memGb: 32, bwTbs: 0.90, bf16: 125, bf16Label: 'FP16', fp8: null, fp4: null, tdp: 300,
          l2: bi('6 MB', '6 MB'),
          io: bi('NVLink 2 300 GB/s · PCIe 3', 'NVLink 2 300 GB/s · PCIe 3'),
          stacks: 4,
          note: bi('首代 Tensor Core 数据中心卡', '1st-gen Tensor Core datacenter GPU')
        },
        {
          name: 'V100 PCIe · 16/32 GB', sm: 80, mem: '16/32 GB HBM2 × 4', bw: '900 GB/s',
          memGb: 32, bwTbs: 0.90, bf16: 112, bf16Label: 'FP16', fp8: null, fp4: null, tdp: 250,
          l2: bi('6 MB', '6 MB'),
          io: bi('PCIe 3 · 无 NVLink', 'PCIe 3 · No NVLink'),
          stacks: 4,
          note: bi('通用 PCIe 服务器形态', 'Standard PCIe server form factor')
        }
      ]
    },
    'A100': {
      dies: 1, memType: 'HBM', archLabel: bi('Ampere', 'Ampere'),
      sku: [
        {
          name: 'A100 SXM4 · 80 GB', sm: 108, mem: '80 GB HBM2e × 5', bw: '2.04 TB/s',
          memGb: 80, bwTbs: 2.04, bf16: 312, fp8: null, fp4: null, tdp: 400,
          l2: bi('40 MB', '40 MB'),
          io: bi('NVLink 3 600 GB/s · PCIe 4', 'NVLink 3 600 GB/s · PCIe 4'),
          stacks: 5,
          note: bi('大模型训练与推理主力卡', 'Workhorse GPU for LLM training & inference')
        },
        {
          name: 'A100 SXM4 · 40 GB', sm: 108, mem: '40 GB HBM2e × 5', bw: '1.56 TB/s',
          memGb: 40, bwTbs: 1.56, bf16: 312, fp8: null, fp4: null, tdp: 400,
          l2: bi('40 MB', '40 MB'),
          io: bi('NVLink 3 600 GB/s · PCIe 4', 'NVLink 3 600 GB/s · PCIe 4'),
          stacks: 5,
          note: bi('40 GB 初始版本', 'Initial 40 GB variant')
        }
      ]
    },
    'A800': {
      dies: 1, memType: 'HBM', archLabel: bi('Ampere（特供）', 'Ampere (Export)'),
      sku: [
        {
          name: 'A800 SXM4 · 80 GB', sm: 108, mem: '80 GB HBM2e × 5', bw: '2.04 TB/s',
          memGb: 80, bwTbs: 2.04, bf16: 312, fp8: null, fp4: null, tdp: 400,
          l2: bi('40 MB', '40 MB'),
          io: bi('NVLink 限速 400 GB/s · PCIe 4', 'NVLink Capped 400 GB/s · PCIe 4'),
          stacks: 5,
          note: bi('保留算力与显存 · NVLink 600→400 GB/s', 'Same compute & HBM · NVLink 600→400 GB/s')
        }
      ]
    },
    'H100': {
      dies: 1, memType: 'HBM', archLabel: bi('Hopper', 'Hopper'),
      sku: [
        {
          name: 'H100 SXM5 · 80 GB', sm: 132, mem: '80 GB HBM3 × 5', bw: '3.35 TB/s',
          memGb: 80, bwTbs: 3.35, bf16: 989, fp8: 1979, fp4: null, tdp: 700,
          l2: bi('50 MB', '50 MB'),
          io: bi('NVLink 4 900 GB/s · PCIe 5', 'NVLink 4 900 GB/s · PCIe 5'),
          stacks: 5,
          note: bi('FP8 Transformer Engine · TMA', 'FP8 Transformer Engine · TMA')
        },
        {
          name: 'H100 PCIe · 80 GB', sm: 114, mem: '80 GB HBM2e × 5', bw: '2.0 TB/s',
          memGb: 80, bwTbs: 2.0, bf16: 756, fp8: 1513, fp4: null, tdp: 350,
          l2: bi('50 MB', '50 MB'),
          io: bi('PCIe 5 · 可选 NVLink 桥', 'PCIe 5 · Optional NVLink Bridge'),
          stacks: 5,
          note: bi('PCIe 形态 · 114 SM', 'PCIe form factor · 114 SMs')
        }
      ]
    },
    'H20/H800': {
      dies: 1, memType: 'HBM', archLabel: bi('Hopper（特供）', 'Hopper (Export)'),
      sku: [
        {
          name: 'H800 SXM5 · 80 GB', sm: 132, mem: '80 GB HBM3 × 5', bw: '3.35 TB/s',
          memGb: 80, bwTbs: 3.35, bf16: 989, fp8: 1979, fp4: null, tdp: 700,
          l2: bi('50 MB', '50 MB'),
          io: bi('NVLink 限速 400 GB/s · PCIe 5', 'NVLink Capped 400 GB/s · PCIe 5'),
          stacks: 5,
          note: bi('国内合规训练 · NVLink 900→400 GB/s', 'Export-compliant training · NVLink 900→400 GB/s')
        },
        {
          name: 'H20 SXM5 · 96 GB', sm: 78, mem: '96 GB HBM3 × 6', bw: '4.0 TB/s',
          memGb: 96, bwTbs: 4.0, bf16: 148, fp8: 296, fp4: null, tdp: 400,
          l2: bi('60 MB', '60 MB'),
          io: bi('保留 NVLink 4 900 GB/s · PCIe 5', 'Full NVLink 4 900 GB/s · PCIe 5'),
          stacks: 6,
          note: bi('国内合规推理 · 砍 SM 留大显存与高带宽（偏 Decode）', 'Export-compliant inference · Fewer SMs, high HBM BW (decode-oriented)')
        }
      ]
    },
    'H200': {
      dies: 1, memType: 'HBM', archLabel: bi('Hopper', 'Hopper'),
      sku: [
        {
          name: 'H200 SXM · 141 GB', sm: 132, mem: '141 GB HBM3e × 6', bw: '4.8 TB/s',
          memGb: 141, bwTbs: 4.8, bf16: 989, fp8: 1979, fp4: null, tdp: 700,
          l2: bi('50 MB', '50 MB'),
          io: bi('NVLink 4 900 GB/s · PCIe 5', 'NVLink 4 900 GB/s · PCIe 5'),
          stacks: 6,
          note: bi('首款 HBM3e 升级 · 显存容量与带宽大幅提升', 'First HBM3e upgrade · Major capacity & BW jump')
        }
      ]
    },
    'B200': {
      dies: 2, bridge: 'NV-HBI · 10 TB/s', bridgeShort: 'NV-HBI', memType: 'HBM',
      archLabel: bi('Blackwell', 'Blackwell'),
      sku: [
        {
          name: 'B200 SXM / GB200 · 180–192 GB', sm: 148, mem: '180–192 GB HBM3e × 8', bw: '~8.0 TB/s',
          memGb: 192, bwTbs: 8.0, bf16: 2250, fp8: 4500, fp4: 9000, tdp: 1000,
          l2: bi('统一大 L2', 'Unified Large L2'),
          io: bi('NVLink 5 1.8 TB/s · PCIe 5', 'NVLink 5 1.8 TB/s · PCIe 5'),
          stacks: 8,
          note: bi('双 Die 统一逻辑单卡 · 原生 NVFP4', 'Dual-die unified logical GPU · Native NVFP4')
        }
      ]
    },
    'B300': {
      dies: 2, bridge: 'NV-HBI · 10 TB/s', bridgeShort: 'NV-HBI', memType: 'HBM',
      archLabel: bi('Blackwell Ultra', 'Blackwell Ultra'),
      sku: [
        {
          name: 'B300 / GB300 · 288 GB', sm: 160, mem: '288 GB HBM3e × 8', bw: '~8.0 TB/s',
          memGb: 288, bwTbs: 8.0, bf16: 2250, fp8: 4500, fp4: 14000, tdp: 1400,
          l2: bi('统一大 L2', 'Unified Large L2'),
          io: bi('NVLink 5 1.8 TB/s · PCIe 6', 'NVLink 5 1.8 TB/s · PCIe 6'),
          stacks: 8,
          note: bi('288 GB 大显存 · 推理强化 SFU EX2', '288 GB HBM3e · Boosted SFU EX2 for inference')
        }
      ]
    },
    'R200': {
      dies: 2, bridge: 'NV-HBI', bridgeShort: 'NV-HBI', memType: 'HBM',
      archLabel: bi('Rubin', 'Rubin'),
      sku: [
        {
          name: 'Rubin R200 / VR200 · 288 GB', sm: 224, mem: '288 GB HBM4 × 8', bw: '~22 TB/s',
          memGb: 288, bwTbs: 22.0, bf16: null, fp8: null, fp4: null, tdp: null,
          l2: bi('集中式大 L2', 'Centralized Large L2'),
          io: bi('NVLink 6 3.6 TB/s · PCIe 6', 'NVLink 6 3.6 TB/s · PCIe 6'),
          stacks: 8,
          note: bi('双 Die 逻辑单卡 · HBM4 22 TB/s · NVLink 6', 'Dual-die logical GPU · HBM4 22 TB/s · NVLink 6')
        }
      ]
    }
  };

  // 5 SM microarchitecture generations.
  const coreSpecs = {
    volta: {
      short: 'Volta / Turing',
      tag: bi('1–2 代 Tensor Core', '1st–2nd Gen Tensor Core'),
      rf: bi('256 KB', '256 KB'),
      rfSub: bi('64 KB/子核', '64 KB/SC'),
      smem: bi('128 KB (V100) / 96 KB (T4)', '128 KB (V100) / 96 KB (T4)'),
      smemShort: bi('128 / 96 KB', '128 / 96 KB'),
      tmem: null,
      tmemShort: null,
      l2: bi('6 MB (V100) / 4 MB (T4)', '6 MB (V100) / 4 MB (T4)'),
      tensorShort: 'WMMA',
      sfuNote: 'SFU · LD/ST',
      foot: bi(
        'Volta 合并 L1 与 Shared Memory 并引入独立线程调度；数据搬入 SMEM 需经寄存器中转。',
        'Volta unifies L1 and Shared Memory with Independent Thread Scheduling; moving data into SMEM still stages through registers.'
      )
    },
    ampere: {
      short: 'Ampere / Ada',
      tag: bi('cp.async · 3–4 代 Tensor', 'cp.async · 3rd–4th Gen Tensor'),
      rf: bi('256 KB', '256 KB'),
      rfSub: bi('64 KB/子核', '64 KB/SC'),
      smem: bi('192 KB (A100, SMEM≤164 KB) / 128 KB (Ada)', '192 KB (A100, SMEM≤164 KB) / 128 KB (Ada)'),
      smemShort: bi('192 / 128 KB', '192 / 128 KB'),
      tmem: null,
      tmemShort: null,
      l2: bi('40 MB (A100) / 72–96 MB (Ada)', '40 MB (A100) / 72–96 MB (Ada)'),
      tensorShort: 'MMA · TF32',
      sfuNote: 'SFU · LD/ST',
      foot: bi(
        'Ampere 新增 cp.async 异步拷贝指令，Global/L2 数据可直接绕过寄存器写入 SMEM。',
        'Ampere adds cp.async asynchronous copy instructions so Global/L2 data writes directly to SMEM while bypassing the Register File.'
      )
    },
    hopper: {
      short: 'Hopper',
      tag: bi('TMA · Cluster · WGMMA', 'TMA · Cluster · WGMMA'),
      rf: bi('256 KB', '256 KB'),
      rfSub: bi('64 KB/子核', '64 KB/SC'),
      smem: bi('256 KB（SMEM 上限 228 KB）', '256 KB (SMEM up to 228 KB)'),
      smemShort: bi('256 KB (228)', '256 KB (228)'),
      tmem: null,
      tmemShort: null,
      l2: bi('50 MB (H100/H200) / 60 MB (H20)', '50 MB (H100/H200) / 60 MB (H20)'),
      tensorShort: 'WGMMA · FP8',
      sfuNote: 'SFU · LD/ST',
      foot: bi(
        'Hopper 引入硬件 TMA 引擎与 Thread Block Cluster，支持跨 SM 的 Distributed SMEM 直访。',
        'Hopper introduces the hardware Tensor Memory Accelerator (TMA) and Thread Block Clusters with direct cross-SM Distributed SMEM access.'
      )
    },
    blackwell: {
      short: 'Blackwell / Ultra',
      tag: bi('TMEM 256 KB · tcgen05 · NVFP4', 'TMEM 256 KB · tcgen05 · NVFP4'),
      rf: bi('256 KB', '256 KB'),
      rfSub: bi('64 KB/子核', '64 KB/SC'),
      smem: bi('256 KB（SMEM 上限 228 KB）', '256 KB (SMEM up to 228 KB)'),
      smemShort: bi('256 KB (228)', '256 KB (228)'),
      tmem: bi('256 KB（128×512×4B）', '256 KB (128×512×4B)'),
      tmemShort: bi('256 KB', '256 KB'),
      l2: bi('统一大 L2（双 Die 一致）', 'Unified Large L2 (Dual-Die Coherent)'),
      tensorShort: 'tcgen05 · FP4',
      sfuNote: 'SFU (Ultra EX2) · LD/ST',
      foot: bi(
        'Blackwell 新增 256 KB 专用 TMEM 承载矩阵累加，彻底解放 Register File 压力；tcgen05 支持双 CTA 协作。',
        'Blackwell adds 256 KB dedicated Tensor Memory (TMEM) for matrix accumulators, relieving Register File pressure; tcgen05 supports 2-CTA MMA.'
      )
    },
    rubin: {
      short: 'Rubin',
      tag: bi('6 代 Tensor · NVFP4 · HBM4', '6th-Gen Tensor · NVFP4 · HBM4'),
      rf: bi('256 KB+（待白皮书）', '256 KB+ (Whitepaper TBD)'),
      rfSub: bi('延续优化', 'TBD'),
      smem: bi('256 KB+（待白皮书）', '256 KB+ (Whitepaper TBD)'),
      smemShort: bi('256 KB+ 待公布', '256 KB+ TBD'),
      tmem: bi('延续 Blackwell 路径（精确容量待白皮书）', 'Continues Blackwell TMEM (exact size TBD)'),
      tmemShort: bi('延续优化', 'TBD (Spec)'),
      l2: bi('集中式大 L2 + HBM4 22 TB/s', 'Centralized Large L2 + HBM4 22 TB/s'),
      tensorShort: '6th · NVFP4',
      sfuNote: 'SFU · LD/ST',
      foot: bi(
        'Rubin 延续 TMA / Distributed SMEM / TMEM 路径并升级第 6 代 Tensor Core；未公开片上精确字节数待官方白皮书。',
        'Rubin continues the TMA / Distributed SMEM / TMEM pipeline with 6th-gen Tensor Cores; exact per-SM SRAM sizes remain pending the official whitepaper.'
      )
    }
  };

  // Precision formats and 4090 vs 5090 NVFP4 hardware differences for the SM Precision view.
  const precisionFormats = [
    [
      'FP32',
      bi('32 bit（4 字节）· 1 符号 + 8 指数 + 23 尾数', '32-bit (4 B) · 1 sign + 8 exp + 23 mantissa'),
      bi(
        'CUDA Core 标准单精度；乘加与指数对齐电路占硅片面积最大，显存和带宽占用最高，用作高精度累加基准',
        'Standard CUDA Core single precision; largest multiplier/alignment area and highest memory footprint, used as high-precision accumulator baseline.'
      )
    ],
    [
      'BF16 / FP16',
      bi('16 bit（2 字节）· BF16 保留 8 位指数 + 7 位尾数', '16-bit (2 B) · BF16 keeps 8-bit exp + 7-bit mantissa'),
      bi(
        '显存与带宽相对 FP32 减半；BF16 保持约 10⁻³⁸–3.4×10³⁸ 的大范围，能同时装下极小梯度和离群值，不易溢出',
        'Halves memory and bandwidth vs. FP32; BF16 retains ~10⁻³⁸–3.4×10³⁸ dynamic range so tiny gradients and large outliers both fit without overflow.'
      )
    ],
    [
      'FP8 / INT8',
      bi('8 bit（1 字节）· INT8 仅 256 个整数刻度（-128..127）', '8-bit (1 B) · INT8 has 256 integer levels (-128..127)'),
      bi(
        '乘法电路随位宽平方缩水，同面积可塞约 1.6–2× 计算单元（TFLOPS/TOPS 翻倍，如 910B 354→708、M50 100→160）；整层直接压进 256 刻度遇离群值易把小数值四舍五入成 0',
        'Multiplier area scales roughly quadratically with bit width, fitting ~1.6–2× more units per die (e.g., 910B 354→708, M50 100→160); compressing a whole layer into 256 levels risks rounding small values to 0 when outliers appear.'
      )
    ],
    [
      'NVFP4 (E2M1 + UE4M3)',
      bi('~4.5 bit · 每数 4 bit（±0..±6 共 16 值）+ 每 16 数配 1 个 FP8 缩放因子', '~4.5-bit · 4-bit E2M1 (16 values, ±0..±6) + 1 FP8 scale per 16 values'),
      bi(
        '单看 4 位动态范围过窄无法直接存权重；通过每 16 个数独立配一块缩放因子（Block Scaling），把离群值影响锁在 16 元素小块内，同时将算力推到 FP8 的 2×',
        'Raw 4-bit range is too narrow on its own; attaching an independent FP8 scale to each 16-value micro-block isolates outliers locally while doubling throughput over FP8.'
      )
    ]
  ];

  const nvfp4HardwareDiff = [
    [
      bi('1. 4 位浮点乘法阵列', '1. Native FP4 Multiplier Array'),
      bi(
        '只铺了 FP16 / BF16 / FP8 / INT8 乘法电路，硅片不认识 E2M1 4 位浮点格式',
        'Silicon implements FP16 / BF16 / FP8 / INT8 multipliers only; hardware cannot decode E2M1 directly.'
      ),
      bi(
        '硅片新增原生 E2M1 解码与乘法阵列，吞吐做到 FP8 的 2 倍',
        'Adds dedicated E2M1 decode and multiply arrays in silicon, reaching 2× FP8 throughput.'
      )
    ],
    [
      bi('2. 内建块缩放通路', '2. Fused Block-Scaling Path'),
      bi(
        'Tensor Core 只有 A、B 两个矩阵输入口，算完整块后再由软件乘全局缩放系数',
        'Tensor Cores accept only A and B matrix operands; scaling is applied in software after a full tile finishes.'
      ),
      bi(
        '多出缩放因子输入口与乘法器，每算完 16 个元素点积硬件直接乘 FP8 scale 并累加到 FP32，不打断流水线',
        'Adds scale operand ports and multipliers inside the MMA pipeline: every 16-element dot product multiplies its FP8 scale on the fly into FP32 accumulation.'
      )
    ],
    [
      bi('3. 新指令与打包喂数', '3. ISA & Packed Data Path'),
      bi(
        '指令集只到 FP8 mma，译码器与数据通路不支持 4 位块缩放指令，驱动升级无法补出硬件',
        'ISA tops out at FP8 MMA; instruction decoders and operand paths are fixed at tape-out and cannot be added by drivers.'
      ),
      bi(
        '新增原生块缩放 FP4 矩阵乘指令，数据总线同步喂入 16 个 4 位数与 1 个 8 位 scale',
        'Introduces native block-scaled FP4 MMA instructions and packed operand paths feeding 16×4-bit values alongside each 8-bit scale.'
      )
    ],
    [
      bi('4. 实际运行效果', '4. Runtime Behavior'),
      bi(
        '可把权重存成 4 位省显存，但计算前须由 CUDA Core 软件拆包反量化成 FP16 再算，算力不翻倍',
        'Can store 4-bit weights to save VRAM and bandwidth, but CUDA Cores must software-dequantize to FP16 before Tensor Core math — zero compute doubling.'
      ),
      bi(
        '存算一体原生执行：显存占用较 FP8 再减半，同时拿到原生 2× 算力吞吐',
        'End-to-end native execution: halves weight footprint vs. FP8 while delivering native 2× compute throughput.'
      )
    ]
  ];

  // TPU comparison rows for the SM TPU topic view.
  const tpuMapping = [
    [
      bi('SM（100+ 小核 · 4 Sub-core + Warp）', 'SM (100+ cores · 4 Sub-cores + Warps)'),
      bi('TensorCore（1–2 超大核 · MXU + VPU）', 'TensorCore (1–2 giant cores · MXU + VPU)'),
      bi(
        'GPU 把芯片切碎成上百个 SM 靠 Warp 调度隐藏延迟；TPU 做成 1–2 个超大 TensorCore，省掉大量调度与分支控制硅片面积',
        'GPUs split silicon into 100+ SMs with warp scheduling to hide latency; TPUs use 1–2 giant TensorCores to save scheduling and control area.'
      )
    ],
    [
      bi('Tensor Core（WMMA / WGMMA / tcgen05）', 'Tensor Core (WMMA / WGMMA / tcgen05)'),
      bi('MXU 脉动阵列（128×128 → v6e/v7 256×256）', 'MXU Systolic Array (128×128 → 256×256 in v6e/v7)'),
      bi(
        'GPU 按小 tile 矩阵指令喂数；TPU 的脉动阵列让数据在阵列网格内节拍接力流动，大幅减少反复读写寄存器堆的能耗',
        'GPUs execute small tile MMA instructions; TPU systolic arrays rhythmically pass data across a grid of MACs, cutting register-file traffic and energy.'
      )
    ],
    [
      bi('CUDA Core + SFU（SIMT 线程）', 'CUDA Core + SFU (SIMT threads)'),
      bi('VPU 向量单元 + Scalar Unit', 'VPU (Vector Unit) + Scalar Unit'),
      bi(
        '两者都承担激活、LayerNorm、Softmax 等非矩阵算子；GPU 走 32 线程 Warp SIMT，TPU 走显式宽 SIMD 向量流水线',
        'Both handle activations, LayerNorm, and Softmax; GPUs use 32-thread SIMT warps while TPUs use explicit wide SIMD vector pipelines.'
      )
    ],
    [
      bi('L1 / SMEM + 共享 L2（含硬件隐式 Cache）', 'L1 / SMEM + Shared L2 (implicit hardware caches)'),
      bi('VMEM / SMEM（无硬件隐式 Cache）', 'VMEM / SMEM (no implicit hardware cache)'),
      bi(
        'TPU 去掉了硬件 Cache 标签与一致性电路，把片上 SRAM 全做成显式软件管理的 VMEM，由 XLA 编译器静态编排 DMA 搬运',
        'TPUs drop hardware cache tags and coherence, exposing on-chip SRAM directly as software-managed VMEM scheduled statically by XLA DMA.'
      )
    ],
    [
      bi('由通用 SM 核函数处理稀疏/嵌入', 'Handled by general SM kernels'),
      bi('SparseCore（专用稀疏与 Embedding 核）', 'SparseCore (dedicated sparse & embedding core)'),
      bi(
        'TPU v4/v5p/v6e/v7 配备独立 SparseCore，专门加速超大 Embedding 查表、推荐模型与 MoE 稀疏路由',
        'TPU v4/v5p/v6e/v7 include dedicated SparseCores tailored for massive embedding lookups, recommenders, and MoE routing.'
      )
    ],
    [
      bi('HBM3e / GDDR7（单卡 24–288 GB）', 'HBM3e / GDDR7 (24–288 GB per GPU)'),
      bi('HBM2e / HBM3e（v5p 95 GB · v6e 32 GB · v7 192 GB）', 'HBM2e / HBM3e (v5p 95 GB · v6e 32 GB · v7 192 GB)'),
      bi(
        '两者都靠堆叠 HBM 拉高显存带宽；TPU v7 Ironwood 达到 192 GiB HBM3e 与 ~7.38 TB/s 带宽，直接对标 B200 级推理',
        'Both stack HBM for bandwidth; TPU v7 Ironwood reaches 192 GiB HBM3e at ~7.38 TB/s, matching B200-class inference.'
      )
    ],
    [
      bi('NVLink + NVSwitch（树状交换 · 72 卡域）', 'NVLink + NVSwitch (switched 72-GPU domain)'),
      bi('ICI 直连 + OCS 光交换（2D/3D Torus · 最高 9,216 芯）', 'ICI Direct + Optical OCS (2D/3D Torus · up to 9,216 chips)'),
      bi(
        'NVIDIA 用高带宽电交换芯片组 72 卡全互联域；TPU 芯片经 ICI 直接连邻居形成 3D 环面，并用 OCS 光电路交换机动态绕过故障节点',
        'NVIDIA builds 72-GPU switched domains via NVSwitch; TPUs mesh neighbors directly over ICI in a 3D Torus with optical OCS for dynamic topology & fault bypass.'
      )
    ],
    [
      bi('CUDA / PTX / CUTLASS / Triton', 'CUDA / PTX / CUTLASS / Triton'),
      bi('XLA / JAX / Pallas（静态图全编译）', 'XLA / JAX / Pallas (ahead-of-time static compiler)'),
      bi(
        'GPU 生态成熟、动态图与手写 kernel 灵活；TPU 强依赖 XLA 静态图融合与显式分块，形状固定时集群利用率极高',
        'GPUs excel at dynamic eager execution and hand-tuned kernels; TPUs rely on XLA static fusion and explicit tiling for high pod-wide utilization.'
      )
    ]
  ];

  // Ascend comparison rows for the SM Ascend topic view.
  const ascendMapping = [
    [
      bi('SM（流多处理器）', 'SM (Streaming Multiprocessor)'),
      bi('AI Core（1 AIC + 2 AIV 组）', 'AI Core (1 AIC + 2 AIV group)'),
      bi(
        '基本并行计算核心；NVIDIA 单 SM 内同构集成 4 个 Sub-core，昇腾自 910B 起采用 1 矩阵核 + 2 向量核分离配比',
        'Fundamental parallel compute core; NVIDIA packs 4 homogeneous Sub-cores per SM, while Ascend (910B+) separates 1 Cube core (AIC) and 2 Vector cores (AIV).'
      )
    ],
    [
      bi('CUDA Core + SFU（SIMT 线程）', 'CUDA Core + SFU (SIMT threads)'),
      bi('AIV 向量核（Vector SIMD + 950 新增 SIMT）', 'AIV Vector Core (SIMD + SIMT in 950)'),
      bi(
        '负责逐元素、归约、指数等非线性算子；NVIDIA 全程按 Warp SIMT 调度，昇腾以显式 SIMD 向量流水为主并在 950 补齐 SIMT',
        'Handles elementwise, reduction, and transcendental ops; NVIDIA schedules warps via SIMT throughout, while Ascend relies on explicit SIMD pipelines and adds SIMT in 950.'
      )
    ],
    [
      bi('Tensor Core（矩阵乘加）', 'Tensor Core (Matrix MMA)'),
      bi('AIC 矩阵核（Cube）', 'AIC Matrix Core (Cube)'),
      bi(
        '高吞吐 GEMM 专用单元；分别通过 WMMA/WGMMA/tcgen05 与 Cube 阵列指令驱动，支撑 FP16/BF16/FP8/FP4',
        'Dedicated high-throughput GEMM engine driven by WMMA/WGMMA/tcgen05 vs. Cube array instructions across FP16/BF16/FP8/FP4.'
      )
    ],
    [
      bi('Global Memory (HBM)', 'Global Memory (HBM)'),
      bi('GM（Global Memory / HBM）', 'GM (Global Memory / HBM)'),
      bi(
        '片外高带宽主显存；两者均以 HBM 堆叠提升带宽上限，访问均经片外共享 L2 Cache 缓冲',
        'Off-chip high-bandwidth main memory; both scale bandwidth via HBM stacks and buffer traffic through a shared off-core L2 Cache.'
      )
    ],
    [
      bi('L1 / Shared Memory', 'L1 / Shared Memory'),
      bi('UB（向量缓冲）+ L1（矩阵暂存）', 'UB (Unified Buffer) + L1 (Matrix Staging)'),
      bi(
        '片上可编程高带宽 SRAM；NVIDIA 由 L1 与 SMEM 共享同一物理池，昇腾显式拆分为向量侧 UB 与矩阵侧 L1/L0A/L0B',
        'Programmable on-chip high-BW SRAM; NVIDIA shares one unified L1/SMEM pool, while Ascend explicitly splits vector UB and matrix L1/L0A/L0B buffers.'
      )
    ],
    [
      bi('TMEM（Blackwell 256 KB）', 'TMEM (Blackwell 256 KB)'),
      bi('L0C（矩阵累加专用缓冲）', 'L0C (Matrix Accumulator Buffer)'),
      bi(
        '均为矩阵乘加部分和的专用片上累加器；Blackwell 新增 TMEM 后避免挤占通用 Register File，设计思路与 L0C 殊途同归',
        'Dedicated on-chip accumulator memory for matrix partial sums; Blackwell TMEM relieves general Register File pressure, converging conceptually with L0C.'
      )
    ],
    [
      bi('TMA / cp.async', 'TMA / cp.async'),
      bi('MTE2 / MTE3（异步数据搬运引擎）', 'MTE2 / MTE3 (Async DMA Engines)'),
      bi(
        '异步 DMA 搬运引擎，实现计算与访存重叠；TMA 进一步在硬件层接管多维张量坐标与越界填充',
        'Asynchronous DMA engines that overlap memory transfers with compute; TMA additionally handles multidimensional tensor coordinates and bounds padding in hardware.'
      )
    ],
    [
      bi('NVLink / NVSwitch / NV-HBI', 'NVLink / NVSwitch / NV-HBI'),
      bi('HCCS / 灵衢（UB）/ SIO', 'HCCS / UnifiedBus (UB) / SIO'),
      bi(
        'Scale-Up 高速互联体系；NV-HBI 与 SIO 分别承担双 Die 封装内桥接，NVSwitch 与灵衢构建整机柜大互联域',
        'High-speed Scale-Up fabric; NV-HBI and SIO bridge dual-die packages, while NVSwitch and UnifiedBus build rack-scale domains.'
      )
    ],
    [
      bi('Grace NVLink-C2C', 'Grace NVLink-C2C'),
      bi('鲲鹏 + 昇腾一致互联（HCCS / 灵衢）', 'Kunpeng + Ascend Coherent Link (HCCS / UB)'),
      bi(
        'Host ARM CPU 与加速卡间的高带宽缓存一致直连，打破 PCIe 拷贝瓶颈，形成统一内存访问视图',
        'High-bandwidth cache-coherent direct interconnect between Host Arm CPU and accelerators, breaking the PCIe copy bottleneck with a unified memory view.'
      )
    ]
  ];

  const devices = Object.keys(families);
  const defaultProductIndex = 12; // GB200 NVL72
  const preferredSequence = [12, 7, 14, 8, 5, 0];

  // Theme switcher (two-state per Modern Web Guidance).
  const themeKey = 'nvidia-hardware.color-scheme';
  const schemeMeta = document.querySelector('meta[name="color-scheme"]');
  const darkQuery = matchMedia('(prefers-color-scheme: dark)');
  const themeBtn = document.getElementById('theme-toggle');

  function getSystemScheme() {
    return darkQuery.matches ? 'dark' : 'light';
  }
  function getStoredScheme() {
    try {
      const value = localStorage.getItem(themeKey);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }
  function applyScheme(stored) {
    schemeMeta.content = stored || 'light dark';
    const current = stored || getSystemScheme();
    const label = current === 'dark' ? ui('themeToLight') : ui('themeToDark');
    themeBtn.title = label;
    themeBtn.setAttribute('aria-label', label);
  }
  themeBtn.addEventListener('click', () => {
    const current = getStoredScheme() || getSystemScheme();
    const target = current === 'dark' ? 'light' : 'dark';
    const nextStored = target === getSystemScheme() ? null : target;
    try {
      if (nextStored) localStorage.setItem(themeKey, nextStored);
      else localStorage.removeItem(themeKey);
    } catch { /* Optional storage. */ }
    applyScheme(nextStored);
  });
  darkQuery.addEventListener('change', () => applyScheme(getStoredScheme()));
  window.addEventListener('storage', (event) => {
    if (event.key === themeKey) applyScheme(getStoredScheme());
  });
  applyScheme(getStoredScheme());

  // Catalog modal dialog (6 columns, clickable rows switch active machine).
  const catalog = document.getElementById('catalog');
  const catalogRows = catalog.querySelector('tbody');
  let onCatalogSelect = null;

  function formatGpuCompute(sku) {
    const parts = [];
    if (sku.bf16) parts.push((sku.bf16Label || 'BF16') + ' ' + Math.round(sku.bf16));
    if (sku.fp8) parts.push('FP8 ' + Math.round(sku.fp8));
    if (sku.fp4) parts.push('FP4 ' + Math.round(sku.fp4));
    const tfStr = parts.length ? parts.join(' · ') + ' TFLOPS' : '';
    const tdpStr = sku.tdp ? sku.tdp + ' ' + ui('gpuTdpUnit') : '';
    return [tfStr, tdpStr].filter(Boolean).join(' · ');
  }

  function coreLabelForProduct(p) {
    return p.coreCompat.map(k => coreSpecs[k].short).join(' / ');
  }

  function renderCatalogRows() {
    catalogRows.replaceChildren();
    const activeIdx = typeof window.__nvCurrentProduct === 'function' ? window.__nvCurrentProduct() : defaultProductIndex;
    products.forEach((p, index) => {
      const row = catalogRows.insertRow();
      row.tabIndex = 0;
      row.setAttribute('role', 'button');
      row.setAttribute('aria-label', ui('catalogSwitchTo')(t(p.name)));
      row.dataset.productIndex = String(index);
      row.dataset.active = String(index === activeIdx);
      const gpuDisplay = p.family + ' × ' + (p.ngpuLabel || p.ngpu);
      const values = [t(p.name), p.year, t(p.cpu), gpuDisplay, coreLabelForProduct(p), t(p.scaleUp)];
      for (const value of values) {
        row.insertCell().textContent = value;
      }
      const activate = () => {
        if (onCatalogSelect) onCatalogSelect(index);
        catalog.close();
      };
      row.addEventListener('click', activate);
      row.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          activate();
        }
      });
    });
  }
  renderCatalogRows();

  function openCatalog() {
    if (typeof window.__nvCurrentProduct === 'function') {
      const activeIdx = window.__nvCurrentProduct();
      for (const tr of catalogRows.rows) {
        tr.dataset.active = String(Number(tr.dataset.productIndex) === activeIdx);
      }
    }
    catalog.showModal();
    catalog.querySelector('.catalog-scroll').scrollTo(0, 0);
  }
  document.getElementById('catalog-open').addEventListener('click', openCatalog);
  document.getElementById('catalog-close').addEventListener('click', () => catalog.close());

  // Fallback light-dismiss for browsers without native dialog closedby="any" (e.g. Safari).
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    catalog.addEventListener('click', (event) => {
      if (event.target !== catalog) return;
      const box = catalog.getBoundingClientRect();
      const inside = (
        event.clientX >= box.left && event.clientX <= box.right &&
        event.clientY >= box.top && event.clientY <= box.bottom
      );
      if (!inside) catalog.close();
    });
  }
  catalog.addEventListener('close', () => {
    if (location.hash === '#catalog') {
      history.replaceState(null, '', location.pathname + location.search);
    }
  });
  if (location.hash === '#catalog') openCatalog();
  window.addEventListener('hashchange', () => {
    if (location.hash === '#catalog' && !catalog.open) openCatalog();
  });

  // Mount a single diagram plate (system | gpu | core | cpu).
  function mount(root) {
    const get = selector => root.querySelector(selector);
    const layer = ['system', 'gpu', 'core', 'cpu'].findIndex(key => root.classList.contains(key));
    const svg = get('.atl-fig');
    const reference = get('[data-reference]');
    const figure = get('.figure');
    const sys = get('[data-product]');
    const spec = get('[data-variant]');
    const coreMenu = get('[data-core]');
    const topicMenu = get('[data-topic]');
    const terms = get('[data-terms]');
    const termsToggle = get('[data-terms-toggle]');
    const figToggle = get('[data-fig-toggle]');
    const officialSlot = get('[data-official-slot]');
    const layerKey = ['system', 'gpu', 'core', 'cpu'][layer];
    let termsOpen = false;
    let activeFigId = null;

    let width = 0, body = '', desc = '', info = '', foot = '';
    let product = defaultProductIndex;
    let family = products[defaultProductIndex].family;
    let version = 0;
    let core = 'blackwell';
    let topic = 'diagram';
    let estModelB = 32;
    let estPrec = 'NVFP4';

    function buildEstimator() {
      const machineNode = root.closest('.machine');
      const sysField = machineNode?.querySelector('[data-product]');
      const gpuField = machineNode?.querySelector('[data-variant]');
      const pIdx = sysField ? Number(sysField.value) : defaultProductIndex;
      const p = products[pIdx] || products[defaultProductIndex];
      let gFam = p.family;
      let gVer = 0;
      if (gpuField && gpuField.value.includes('-')) {
        const dash = gpuField.value.lastIndexOf('-');
        gFam = gpuField.value.slice(0, dash);
        gVer = Number(gpuField.value.slice(dash + 1));
      }
      const sku = (families[gFam] && families[gFam].sku[gVer]) || families[p.family].sku[0];

      const card = document.createElement('div');
      card.className = 'est-card';

      const head = document.createElement('div');
      head.className = 'est-head';
      const titleEl = document.createElement('h3');
      titleEl.className = 'ref-title';
      titleEl.textContent = ui('estTitle')(sku.name);

      const controls = document.createElement('div');
      controls.className = 'est-controls';

      const modelSel = document.createElement('select');
      modelSel.setAttribute('aria-label', ui('estModelAria'));
      [7, 14, 32, 70, 405, 671].forEach((b) => {
        const opt = new Option(b + 'B', String(b));
        if (b === estModelB) opt.selected = true;
        modelSel.add(opt);
      });

      const precSel = document.createElement('select');
      precSel.setAttribute('aria-label', ui('estPrecAria'));
      ['BF16', 'FP8', 'NVFP4'].forEach((pr) => {
        const opt = new Option(pr, pr);
        if (pr === estPrec) opt.selected = true;
        precSel.add(opt);
      });

      controls.append(modelSel, precSel);
      head.append(titleEl, controls);

      const grid = document.createElement('div');
      grid.className = 'est-grid';

      const updateNumbers = () => {
        const bytesPerParam = estPrec === 'BF16' ? 2 : estPrec === 'FP8' ? 1 : 0.5625;
        const weightGb = estModelB * bytesPerParam;
        const weightStr = (weightGb >= 100 ? Math.round(weightGb) : weightGb.toFixed(1)) + ' GB';
        const cardsNeeded = Math.max(1, Math.ceil(weightGb / sku.memGb));
        const fitText = cardsNeeded === 1
          ? ui('estFitSingle')(sku.memGb)
          : ui('estFitMulti')(cardsNeeded, p.ngpu);

        let effTf = null;
        let ridgeSub = '';
        let isWarn = false;
        const baseLabel = sku.bf16Label || 'BF16';
        if (estPrec === 'NVFP4') {
          if (sku.fp4) {
            effTf = sku.fp4;
            ridgeSub = ui('estRidgeNative')('NVFP4', Math.round(effTf));
          } else if (sku.bf16) {
            effTf = sku.bf16;
            ridgeSub = ui('estRidgeFallback')('NVFP4', baseLabel, Math.round(effTf));
            isWarn = true;
          } else {
            ridgeSub = ui('estRidgeTbd');
          }
        } else if (estPrec === 'FP8') {
          if (sku.fp8) {
            effTf = sku.fp8;
            ridgeSub = ui('estRidgeNative')('FP8', Math.round(effTf));
          } else if (sku.bf16) {
            effTf = sku.bf16;
            ridgeSub = ui('estRidgeFallback')('FP8', baseLabel, Math.round(effTf));
            isWarn = true;
          } else {
            ridgeSub = ui('estRidgeTbd');
          }
        } else {
          if (sku.bf16) {
            effTf = sku.bf16;
            ridgeSub = ui('estRidgeNative')(baseLabel, Math.round(effTf));
          } else {
            ridgeSub = ui('estRidgeTbd');
          }
        }

        const ridgeVal = effTf ? Math.round(effTf / sku.bwTbs) + ' ops/B' : ui('estPending');
        const totalBwTbs = sku.bwTbs * cardsNeeded;
        const bwLabel = totalBwTbs >= 1 ? totalBwTbs.toFixed(totalBwTbs >= 10 ? 1 : 2) + ' TB/s' : Math.round(totalBwTbs * 1000) + ' GB/s';
        const decodeVal = Math.round((totalBwTbs * 1000) / weightGb) + ' tok/s';
        const decodeSub = ui('estDecodeSub')(bwLabel, cardsNeeded);

        const makeItem = (label, val, sub, warn = false) => {
          const boxEl = document.createElement('div');
          boxEl.className = 'est-item';
          const l = document.createElement('div');
          l.className = 'est-label';
          l.textContent = label;
          const v = document.createElement('div');
          v.className = 'est-val';
          v.textContent = val;
          const s = document.createElement('div');
          s.className = warn ? 'est-sub est-warn' : 'est-sub';
          s.textContent = sub;
          boxEl.append(l, v, s);
          return boxEl;
        };

        grid.replaceChildren(
          makeItem(ui('estWeightLabel'), weightStr, fitText, cardsNeeded > p.ngpu),
          makeItem(ui('estRidgeLabel'), ridgeVal, ridgeSub, isWarn),
          makeItem(ui('estDecodeLabel'), decodeVal, decodeSub, false)
        );
      };

      modelSel.addEventListener('change', () => {
        estModelB = Number(modelSel.value);
        updateNumbers();
      });
      precSel.addEventListener('change', () => {
        estPrec = precSel.value;
        updateNumbers();
      });

      updateNumbers();
      card.append(head, grid);
      return card;
    }

    function populateOptions() {
      const prevSys = sys ? sys.value : '';
      const prevSpec = spec ? spec.value : '';
      const prevCore = coreMenu ? coreMenu.value : '';
      const prevTopic = topicMenu ? topicMenu.value : '';

      if (sys) {
        sys.replaceChildren();
        if (layer === 3) {
          const byHost = new Map();
          products.forEach((p, idx) => {
            const groupKey = t(p.cpu) + ' × ' + p.ncpu + ' · ' + p.ram;
            if (!byHost.has(groupKey)) {
              const group = document.createElement('optgroup');
              group.label = groupKey;
              byHost.set(groupKey, group);
              sys.append(group);
            }
            byHost.get(groupKey).append(new Option(t(p.name), String(idx)));
          });
        } else {
          products.forEach((p, idx) => sys.add(new Option(t(p.name), String(idx))));
        }
        sys.value = prevSys || String(product);
      }

      if (spec) {
        spec.replaceChildren();
        devices.forEach((key) => {
          const group = document.createElement('optgroup');
          group.label = 'NVIDIA ' + key;
          families[key].sku.forEach((item, idx) => {
            group.append(new Option(item.name, key + '-' + idx));
          });
          spec.append(group);
        });
        spec.value = prevSpec || (family + '-' + version);
      }

      if (coreMenu) {
        const coreLabels = ui('coreOptions');
        for (const opt of coreMenu.options) {
          if (coreLabels[opt.value]) opt.textContent = coreLabels[opt.value];
        }
        if (prevCore) coreMenu.value = prevCore;
      }

      if (topicMenu) {
        const topicLabels = ui('topicOptions');
        for (const opt of topicMenu.options) {
          if (topicLabels[opt.value]) opt.textContent = topicLabels[opt.value];
        }
        if (prevTopic) topicMenu.value = prevTopic;
      }
    }
    populateOptions();

    const bg = 'var(--background)';
    const ink = 'var(--foreground)';
    const wire = 'var(--wire)';
    const line = 'var(--trace)';
    const host = 'var(--host)';
    const dev = 'var(--dev)';
    const vec = 'var(--vec)';
    const cube = 'var(--cube)';
    const dieSurface = 'var(--die-surface)';

    const mix = (c, p) => {
      const tone = Math.round(p + Math.min(p * .68, 16, (100 - p) * .48));
      return 'color-mix(in srgb,' + c + ' ' + tone + '%,var(--background))';
    };
    const frameFill = (color, tint) => (layer === 1 ? dieSurface : mix(color, tint));
    const fm = n => n.toLocaleString('en-US');

    const esc = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const rect = (x, y, w, h, fill, r = 5, s = 'none', sw = 1, dash = '') => {
      const dAttr = dash ? ' stroke-dasharray="' + dash + '"' : '';
      body += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '" stroke="' + s + '" stroke-width="' + sw + '"' + dAttr + '/>';
    };
    const path = (d, s = line, sw = 1, fill = 'none') => {
      body += '<path d="' + d + '" fill="' + fill + '" stroke="' + s + '" stroke-width="' + sw + '"/>';
    };
    const dot = (x, y, r, fill) => {
      body += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"/>';
    };
    const txt = (x, y, text, style = '', align = 'middle') => {
      let cls = '';
      if (style === 'sub') cls = 'atl-cap text-small';
      else if (style === 'b') cls = 'atl-em';
      else if (style === 's') cls = 'text-small';
      body += '<text x="' + x + '" y="' + y + '" dy="0.04em" text-anchor="' + align + '" dominant-baseline="central" class="' + cls + '">' + esc(text) + '</text>';
    };
    const rule = (x1, y1, x2, y2, c = line, t = 1) => path('M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2, c, t);
    const pill = (cx, cy, w, h, col, label, sub = '') => {
      rect(cx - w / 2, cy - h / 2, w, h, bg, Math.min(6, h / 2), mix(col, 48), 1);
      if (sub) {
        txt(cx, cy - h * .20, label, 's');
        txt(cx, cy + h * .22, sub, 'sub');
      } else {
        txt(cx, cy, label, 's');
      }
    };

    function link(x1, y1, x2, y2, both = false, c = line, sw = 1.35) {
      const a = Math.atan2(y2 - y1, x2 - x1);
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const tip = Math.min(5, Math.hypot(x2 - x1, y2 - y1) * (both ? .35 : .75));
      function head(x, y, k) {
        const u = tip * cos * k;
        const v = tip * sin * k;
        path('M' + (x - u - v * .65) + ' ' + (y - v + u * .65) + 'L' + x + ' ' + y + 'L' + (x - u + v * .65) + ' ' + (y - v - u * .65), c, sw);
      }
      rule(x1, y1, x2, y2, c, sw);
      head(x2, y2, 1);
      if (both) head(x1, y1, -1);
    }

    function frame(x, y, w, h, col, title, sub = '') {
      rect(x, y, w, h, frameFill(col, 5), 10, mix(col, 40));
      path('M' + x + ' ' + (y + 33) + 'v-23q0-10 10-10h' + (w - 20) + 'q10 0 10 10v23Z', 'none', 0, frameFill(col, 14));
      rect(x + 12, y + 10, 4, 13, mix(col, 81), 2);
      txt(x + 23, y + 16.5, title, 'b', 'start');
      if (sub) txt(x + w - 12, y + 16.5, sub, 'sub', 'end');
    }

    function tag(x, y, w, h, col, name, detail = '', mode = 0, fill = '') {
      const bgFill = fill || mix(col, mode ? 16 : 8);
      rect(x, y, w, h, bgFill, 5, mix(col, mode ? 44 : 28));
      txt(x + w / 2, y + h / 2 - (detail ? 9 : 0), name, 'b');
      if (detail) txt(x + w / 2, y + h / 2 + 10, detail, 'sub');
    }

    function chip(x, y, w, h, c, label, optional = false) {
      const pinColor = mix(c, optional ? 32 : 49);
      for (let off = 9; off < w - 6; off += 7) {
        rule(x + off, y - 2, x + off, y + 1, pinColor, 1.3);
        rule(x + off, y + h - 1, x + off, y + h + 2, pinColor, 1.3);
      }
      for (let off = 8; off < h - 5; off += 7) {
        rule(x - 2, y + off, x + 1, y + off, pinColor, 1.3);
        rule(x + w - 1, y + off, x + w + 2, y + off, pinColor, 1.3);
      }
      rect(x, y, w, h, mix(c, optional ? 5 : 11), 4, mix(c, optional ? 34 : 45), 1, optional ? '3 2' : '');
      if (w > 22 && h > 18) {
        rect(x + 4, y + 4, w - 8, h - 8, mix(c, optional ? 3 : 6), 2, mix(c, 22));
      }
      dot(x + 4, y + 4, 1.1, mix(c, 75));
      txt(x + w / 2, y + h / 2, label, w < 58 || h < 24 ? 's' : 'b');
    }

    function dimm(cx, cy, w, c) {
      const x = cx - w / 2;
      const y = cy - 10;
      rect(x, y, w, 20, mix(c, 16), 2, mix(c, 48));
      const n = 8;
      const dx = (w - 8) / n;
      for (let i = 0; i < n; i++) rect(x + 5 + i * dx, y + 4, Math.max(2, dx - 2.5), 10, mix(c, 56), 1);
      for (let i = 4; i < w - 3; i += 3) {
        if (Math.abs(i - w * .55) > 2) rule(x + i, y + 17, x + i, y + 20, mix(c, 64));
      }
      rect(x + w * .55 - 1, y + 17, 3, 4, bg, 0);
    }

    function lpddrBank(cx, cy, w, c) {
      const x = cx - w / 2;
      const y = cy - 11;
      rect(x, y, w, 22, mix(c, 10), 3, mix(c, 42));
      const n = 4;
      const gap = 4;
      const cw = (w - 10 - (n - 1) * gap) / n;
      for (let i = 0; i < n; i++) {
        rect(x + 5 + i * (cw + gap), y + 4, Math.max(4, cw), 14, mix(c, 50), 2);
      }
    }

    function hbm(cx, cy, c, size = 1) {
      const w = 18 * size;
      const h = 6 * size;
      for (let i = 3; i >= 0; i--) {
        const y = cy + i * 4 * size - 6 * size;
        path('M' + (cx - w) + ' ' + y + 'l' + w + ' ' + (-h) + 'l' + w + ' ' + h + 'v' + (3 * size) + 'l' + (-w) + ' ' + h + 'l' + (-w) + ' ' + (-h) + 'Z', mix(c, 55), .8, mix(c, 27));
        path('M' + (cx - w) + ' ' + y + 'l' + w + ' ' + (-h) + 'l' + w + ' ' + h + 'l' + (-w) + ' ' + h + 'Z', mix(c, 55), .8, mix(c, 9));
      }
    }

    function gddrRow(cx, cy, count, w, c) {
      const n = Math.min(8, Math.max(4, count));
      const gap = 4;
      const cw = Math.min(20, (w - (n - 1) * gap) / n);
      const span = n * cw + (n - 1) * gap;
      const sx = cx - span / 2;
      for (let i = 0; i < n; i++) {
        rect(sx + i * (cw + gap), cy - 8, cw, 16, mix(c, 24), 2, mix(c, 55));
        rect(sx + i * (cw + gap) + 3, cy - 4, Math.max(2, cw - 6), 8, mix(c, 52), 1);
      }
    }

    // NVL72 rack tray row: 18 Compute Trays + 9 NVLink Switch Trays (9 + 9 + 9).
    function rackrow(y, trays) {
      const total = trays.compute + trays.sw;
      const halfCompute = Math.floor(trays.compute / 2);
      const gap = 2.4;
      const offset = 8;
      const w = Math.min(18, (width - 14 - 2 * offset - (total - 1) * gap) / total);
      const span = total * (w + gap) - gap + 2 * offset;
      let x = (width - span) / 2;
      for (let j = 0; j < total; j++) {
        if (j === halfCompute || j === halfCompute + trays.sw) x += offset;
        const isSwitch = j >= halfCompute && j < halfCompute + trays.sw;
        const co = isSwitch ? ink : dev;
        rect(x, y, w, 34, mix(co, 8), 2, mix(co, 50));
        const step = isSwitch ? 7 : 5;
        const bh = isSwitch ? 4 : 2.5;
        for (let hy = 4; hy < 30; hy += step) {
          rect(x + 1.8, y + hy, Math.max(2, w - 3.6), bh, mix(co, isSwitch ? 38 : 48), .5);
        }
        x += w + gap;
      }
      const rackLabel = width < 440
        ? ui('rackRowCompact')(trays.compute, trays.sw)
        : ui('rackRowFull')(trays.compute, trays.sw);
      txt(width / 2, y + 48, rackLabel, 'sub');
    }

    // Dual-color SM cluster marks (blue CUDA Core + orange Tensor Core).
    function smMarks(x, y, w, h, smCount) {
      let displayCount = Math.min(48, smCount <= 40 ? smCount : Math.round(smCount / 4));
      let rows = 2;
      if (h >= 46 && displayCount > 32) rows = 4;
      else if (h >= 34 && displayCount > 16) rows = 3;
      else if (h < 34) displayCount = Math.min(24, displayCount);
      const cols = Math.ceil(displayCount / rows);
      const gap = 2.5;
      const unit = Math.min(20, (w + gap) / cols - gap, (h + gap) / rows - gap);
      if (unit < 5) return;
      const wide = cols * (unit + gap) - gap;
      const high = rows * (unit + gap) - gap;
      for (let i = 0; i < displayCount; i++) {
        const xx = x + (w - wide) / 2 + (i % cols) * (unit + gap);
        const yy = y + (h - high) / 2 + Math.floor(i / cols) * (unit + gap);
        rect(xx, yy, unit, unit, mix(ink, 5), 2, wire, .8);
        rect(xx + 1, yy + 1, (unit - 3) / 2, unit - 2, mix(vec, 68), 1);
        rect(xx + unit / 2 + .5, yy + 1, (unit - 3) / 2, unit - 2, mix(cube, 68), 1);
      }
    }

    function hostSubLabel(p) {
      if (p.cpuType === 'arm-coherent') return ui('hostSubArm');
      if (p.cpuType === 'single-x86') return ui('hostSubSingle');
      return ui('hostSubDual');
    }

    function hostBottomNote(p, compactText = false) {
      if (p.cpuType === 'arm-coherent') {
        if (p.trays) return compactText ? ui('hostBottomArmRackCompact') : ui('hostBottomArmRackFull');
        return compactText ? ui('hostBottomArmCompact') : ui('hostBottomArmFull');
      }
      if (p.cpuType === 'single-x86') {
        return compactText ? ui('hostBottomSingleCompact') : ui('hostBottomSingleFull');
      }
      if (compactText) return p.cpuInter + ' · ' + p.ram;
      return ui('hostBottomDualFull')(p.cpuInter, p.ram);
    }

    function devSubLabel(p) {
      if (p.trays) return 'NVL72';
      if (p.ngpu === 1) return 'Superchip';
      if (p.noNvlink) return 'PCIe';
      return 'HGX / DGX';
    }

    // ==================== PLATE 1 · SYSTEM (OVERVIEW) ====================
    function overview() {
      const p = products[product];
      const small = width < 602;
      const dw = small ? width - 4 : Math.round((width - 88) * .60);
      const hw = small ? dw : width - dw - 88;
      const top = p.trays ? 68 : 3;
      const hx = 2;
      const dx = small ? 2 : width - dw - 2;
      let h = 226;
      if (p.trays) h = 202;
      else if (p.ngpu === 16) h = 250;
      const hh = small ? 160 : h;
      const dy = small ? top + hh + 52 : top;

      if (p.trays) rackrow(3, p.trays);

      function drawSide(x, y, w, height, isHost) {
        const col = isHost ? host : dev;
        const mid = x + w / 2;
        frame(
          x, y, w, height, col,
          isHost ? ui('hostFrameFull') : ui('devFrameFull'),
          isHost ? hostSubLabel(p) : devSubLabel(p)
        );
        const cpuDisplay = w < 220 ? t(p.cpuShort) : t(p.cpu);
        const title = isHost ? (cpuDisplay + ' × ' + fm(p.ncpu)) : (p.family + ' GPU × ' + (p.ngpuLabel || fm(p.ngpu)));
        txt(mid, y + 54, title, 'b');
        const a = y + 76;
        const b = y + height - 38;
        if (p.trays) {
          const gx = Math.min(156, w - 32);
          const gy = small && isHost ? 42 : 58;
          const ac = (a + b) / 2;
          for (let z = 2; z > 0; z--) {
            rect(mid - gx / 2 + 4 * z - 4, ac - gy / 2 - 4 * z + 4, gx, gy, mix(col, 7), 4, mix(col, 44));
          }
          chip(mid - gx / 2 - 4, ac - gy / 2 + 4, gx, gy, col, isHost ? 'CPU × ' + fm(p.ncpu) : 'GPU × ' + fm(p.ngpu));
        } else {
          const count = isHost ? p.ncpu : p.ngpu;
          let nx = 2;
          if (isHost) {
            if (count === 1) nx = 1;
            else nx = small ? count : 2;
          } else if (count === 1) {
            nx = 1;
          } else if (count === 4) {
            nx = 2;
          } else {
            nx = 4;
          }
          const ny = Math.ceil(count / nx);
          const xgap = count === 16 ? 6 : 10;
          const ygap = count === 16 ? 6 : 11;
          let maxW = 88;
          if (isHost) maxW = 110;
          else if (count === 1) maxW = 130;
          const maxH = count === 16 ? 30 : 48;
          const cw = Math.min(maxW, (w - 28 - xgap * (nx - 1)) / nx);
          const ch = Math.min(maxH, (b - a - ygap * (ny - 1)) / ny);
          const oy = (a + b - (ch * ny + (ny - 1) * ygap)) / 2;
          for (let i = 0; i < count; i++) {
            const r = Math.floor(i / nx);
            const c = i % nx;
            const ox = mid - (cw * nx + (nx - 1) * xgap) / 2;
            const optional = !isHost && p.ngpuLabel === '1–4' && i > 0;
            let cellLabel;
            if (isHost) cellLabel = 'CPU ' + i;
            else if (count === 16 && cw < 56) cellLabel = 'G' + i;
            else cellLabel = 'GPU ' + i;
            chip(ox + c * (cw + xgap), oy + r * (ch + ygap), cw, ch, col, cellLabel, optional);
          }
        }
        let note;
        if (isHost) note = hostBottomNote(p, w < 220);
        else note = w < 280 ? t(p.scaleUpShort) : t(p.scaleUp);
        txt(mid, y + height - 19, note, 'sub');
      }

      drawSide(hx, top, hw, hh, true);
      drawSide(dx, dy, dw, h, false);

      const isCoherent = p.cpuType === 'arm-coherent';
      const linkColor = isCoherent ? mix(dev, 78) : line;
      if (small) {
        link(width / 2, top + hh + 8, width / 2, dy - 8, true, linkColor, isCoherent ? 1.8 : 1.35);
        txt(width / 2 + 12, dy - 26, p.hostLink, isCoherent ? 'b' : 'sub', 'start');
      } else {
        const yy = top + (h + 36) / 2;
        link(hw + 10, yy, dx - 8, yy, true, linkColor, isCoherent ? 1.8 : 1.35);
        txt((hw + 2 + dx) / 2, yy - 16, p.hostLink, isCoherent ? 'b' : 'sub');
      }

      info = p.year + ' · ' + t(p.formFactor) + ' · ' + t(p.use);
      foot = t(p.scaleUp) + ' · ' + t(p.scaleOut);
      desc = ui('sysDesc')(t(p.name), t(p.cpu), p.ncpu, p.family, p.ngpuLabel || p.ngpu, foot);
      return dy + h + 3;
    }

    // ==================== PLATE 2 · CPU & HOST MEMORY (OVERVIEW) ====================
    function hostMemory() {
      const p = products[product];
      const narrow = width < 530;
      const base = 3;

      if (p.cpuType === 'dual-x86') {
        const gap = narrow ? 38 : 82;
        const span = (width - gap - 4) / 2;
        const mid = width / 2;
        const pad = narrow ? 7 : 12;
        const chipH = 226;
        const memY = base + chipH + 44;
        const memH = narrow ? 88 : 72;

        info = ui('cpuDualInfo')(t(p.cpu), fm(p.ncpu));
        for (let i = 0; i < 2; i++) {
          const x = i ? width - span - 2 : 2;
          const cx = x + span / 2;
          const bw = span - 2 * pad;
          frame(x, base, span, chipH, host, 'CPU ' + i, narrow ? '' : t(p.cpu));
          const coreY = base + 42;
          const coreX = x + pad;
          rect(coreX, coreY, bw, 74, mix(host, 6), 6, mix(host, 28));
          txt(cx, coreY + 14, narrow ? ui('l1l2Cache') : ui('cpuCoreCache'), 'sub');
          if (narrow) {
            txt(cx, coreY + 36, ui('registers'), 'b');
            txt(cx, coreY + 56, ui('l1l2Cache'), 's');
          } else {
            const iw = (bw - 24) / 2;
            tag(coreX + 8, coreY + 28, iw, 36, host, ui('registers'));
            tag(coreX + 16 + iw, coreY + 28, iw, 36, host, iw < 110 ? ui('l1l2Short') : ui('l1l2Cache'));
          }
          tag(coreX, base + 126, bw, 36, host, narrow ? ui('l3Short') : ui('l3Shared'));
          tag(coreX, base + 174, bw, 36, host, narrow ? ui('memCtrlShort') : ui('memCtrl'), '', 1);
          rule(cx, base + 116, cx, base + 126, wire);
          rule(cx, base + 162, cx, base + 174, wire);
          link(cx, base + chipH + 6, cx, memY - 6, true);
          if (!narrow) txt(cx + 10, memY - 22, ui('memChannel'), 'sub', 'start');
          rect(x, memY, span, memH, mix(host, 5), 7, mix(host, 36));
          if (narrow) {
            dimm(cx, memY + 19, Math.min(78, bw - 12), host);
            txt(cx, memY + 46, ui('ramDimm')(p.ram), 'b');
            txt(cx, memY + 68, ui('cpuLocal')(i), 'sub');
          } else {
            const iconW = 68;
            const iconCx = x + 14 + iconW / 2;
            const textCx = (x + 14 + iconW + 8 + (x + span - 8)) / 2;
            dimm(iconCx, memY + 36, iconW, host);
            txt(textCx, memY + 25, ui('ramMain')(p.ram), 'b');
            txt(textCx, memY + 47, ui('cpuLocalMem')(i), 'sub');
          }
        }
        const yy = base + 144;
        link(2 + span + 6, yy, width - span - 8, yy, true);
        txt(mid, yy - 17, narrow ? p.cpuInter.split(' ')[0] : p.cpuInter, 'sub');
        foot = ui('cpuDualFoot')(p.ram, p.cpuInter);
        desc = t(p.name) + ', ' + info + '. ' + foot;
        return memY + memH + 3;
      }

      if (p.cpuType === 'single-x86') {
        const chipH = 224;
        const memY = base + chipH + 42;
        const memH = 72;
        info = ui('cpuSingleInfo')(t(p.cpu));

        if (narrow) {
          const w = width - 4;
          const cx = width / 2;
          frame(2, base, w, chipH, host, ui('cpu0Single'), 'x86');
          const bw = w - 24;
          tag(14, base + 44, bw, 46, host, ui('cpuCoreReg'), ui('l1l2Private'));
          tag(14, base + 104, bw, 44, host, ui('l3Shared'));
          tag(14, base + 162, bw, 46, host, ui('ddr5CtrlPcieFull'), '', 1);
          rule(cx, base + 90, cx, base + 104, wire);
          rule(cx, base + 148, cx, base + 162, wire);
          link(cx, base + chipH + 6, cx, memY - 6, true);
          rect(2, memY, w, memH, mix(host, 5), 7, mix(host, 36));
          const iconW = 64;
          const iconCx = 2 + 14 + iconW / 2;
          const textCx = (2 + 14 + iconW + 8 + (2 + w - 8)) / 2;
          dimm(iconCx, memY + 36, iconW, host);
          txt(textCx, memY + 25, ui('ddr5Local'), 'b');
          txt(textCx, memY + 47, ui('ddr5DimmSub'), 'sub');
          const gpuY = memY + memH + 42;
          link(cx, memY + memH + 6, cx, gpuY - 6, true);
          txt(cx + 10, gpuY - 22, 'PCIe 4/5', 'sub', 'start');
          tag(2, gpuY, w, 58, dev, ui('gpuPcieSlot'), ui('gpuPcieSlotSub'));
          foot = ui('cpuSingleFootNarrow');
          desc = t(p.name) + ', ' + foot;
          return gpuY + 61;
        }

        const gap = 74;
        const lw = Math.round((width - gap - 4) * .60);
        const rw = width - lw - gap - 4;
        const rx = lw + gap + 2;
        const lcx = 2 + lw / 2;
        const rcx = rx + rw / 2;
        const bw = lw - 24;

        frame(2, base, lw, chipH, host, 'CPU 0', t(p.cpuShort));
        const iw = (bw - 12) / 2;
        tag(14, base + 46, iw, 48, host, ui('registers'));
        tag(14 + iw + 12, base + 46, iw, 48, host, ui('l1l2Cache'));
        tag(14, base + 108, bw, 44, host, ui('l3Shared'));
        tag(14, base + 166, bw, 44, host, ui('ddr5CtrlPcieWide'), '', 1);
        rule(lcx, base + 94, lcx, base + 108, wire);
        rule(lcx, base + 152, lcx, base + 166, wire);
        link(lcx, base + chipH + 6, lcx, memY - 6, true);
        txt(lcx + 10, memY - 22, ui('ddr5Channel'), 'sub', 'start');
        rect(2, memY, lw, memH, mix(host, 5), 7, mix(host, 36));
        const iconW = 68;
        const iconCx = 2 + 14 + iconW / 2;
        const textCx = (2 + 14 + iconW + 8 + (2 + lw - 8)) / 2;
        dimm(iconCx, memY + 36, iconW, host);
        txt(textCx, memY + 25, ui('ddr5Local'), 'b');
        txt(textCx, memY + 47, ui('ddr5DimmSub'), 'sub');

        const totalH = memY + memH - base;
        frame(rx, base, rw, totalH, dev, ui('gpuPcieHead'), 'Device');
        tag(rx + 12, base + 60, rw - 24, 62, dev, ui('discreteGpu'), ui('noCoherency'));
        tag(rx + 12, base + 144, rw - 24, 62, dev, ui('hostVramCopy'), ui('pinnedDma'));
        txt(rcx, base + totalH - 26, ui('pcieBwLimit'), 'sub');

        const ly = base + 146;
        link(2 + lw + 6, ly, rx - 6, ly, true);
        txt(2 + lw + gap / 2, ly - 16, 'PCIe 4/5', 'sub');

        foot = ui('cpuSingleFootWide');
        desc = t(p.name) + ', ' + foot;
        return memY + memH + 3;
      }

      // ARM coherent platform: Grace / Vera CPU + LPDDR5X + NVLink-C2C 900 GB/s.
      const cpuTitle = t(p.cpuShort);
      info = p.trays ? ui('cpuArmInfoRack')(t(p.cpu), fm(p.ncpu)) : ui('cpuArmInfoSingle')(t(p.cpu), fm(p.ncpu));
      const chipH = 224;
      const memY = base + chipH + 42;
      const memH = 74;

      if (narrow) {
        const w = width - 4;
        const cx = width / 2;
        const bw = w - 24;
        frame(2, base, w, chipH, host, cpuTitle, ui('armCoherentPlatform'));
        tag(14, base + 44, bw, 46, host, ui('armCoreReg'), ui('l1l2Private'));
        tag(14, base + 104, bw, 44, host, ui('l3ScfFull'));
        tag(14, base + 162, bw, 46, host, ui('lpddrCtrlFull'), '', 1);
        rule(cx, base + 90, cx, base + 104, wire);
        rule(cx, base + 148, cx, base + 162, wire);
        link(cx, base + chipH + 6, cx, memY - 6, true);
        rect(2, memY, w, memH, mix(host, 5), 7, mix(host, 36));
        const iconW = 64;
        const iconCx = 2 + 14 + iconW / 2;
        const textCx = (2 + 14 + iconW + 8 + (2 + w - 8)) / 2;
        lpddrBank(iconCx, memY + 37, iconW, host);
        txt(textCx, memY + 26, ui('lpddrSoldered'), 'b');
        txt(textCx, memY + 48, ui('lpddrSubFull'), 'sub');

        const gpuY = memY + memH + 48;
        link(cx, memY + memH + 6, cx, gpuY - 6, true, mix(dev, 80), 2);
        txt(cx + 10, gpuY - 31, 'NVLink-C2C', 'b', 'start');
        txt(cx + 10, gpuY - 15, '900 GB/s', 'sub', 'start');
        tag(2, gpuY, w, 64, dev, ui('gpuUnifiedNarrow'), ui('gpuUnifiedNarrowSub'), 1);
        foot = ui('cpuArmFoot')(t(p.cpu));
        desc = t(p.name) + ', ' + foot;
        return gpuY + 67;
      }

      const gap = 112;
      const lw = Math.round((width - gap - 4) * .58);
      const rw = width - lw - gap - 4;
      const rx = lw + gap + 2;
      const lcx = 2 + lw / 2;
      const rcx = rx + rw / 2;
      const bw = lw - 24;

      frame(2, base, lw, chipH, host, cpuTitle, ui('armCoherentCore'));
      const iw = (bw - 12) / 2;
      tag(14, base + 46, iw, 48, host, ui('armCoreRegShort'));
      tag(14 + iw + 12, base + 46, iw, 48, host, ui('l1l2Cache'));
      tag(14, base + 108, bw, 44, host, ui('l3ScfWide'));
      tag(14, base + 166, bw, 44, host, ui('lpddrCtrlWide'), '', 1);
      rule(lcx, base + 94, lcx, base + 108, wire);
      rule(lcx, base + 152, lcx, base + 166, wire);
      link(lcx, base + chipH + 6, lcx, memY - 6, true);
      txt(lcx + 10, memY - 22, ui('highBwMemCh'), 'sub', 'start');

      rect(2, memY, lw, memH, mix(host, 5), 7, mix(host, 36));
      const iconW = 68;
      const iconCx = 2 + 14 + iconW / 2;
      const textCx = (2 + 14 + iconW + 8 + (2 + lw - 8)) / 2;
      lpddrBank(iconCx, memY + 37, iconW, host);
      txt(textCx, memY + 26, ui('ramMain')('LPDDR5X'), 'b');
      txt(textCx, memY + 48, ui('lpddrSubWide'), 'sub');

      const totalH = memY + memH - base;
      frame(rx, base, rw, totalH, dev, ui('gpuUnifiedHead'), 'Coherent');
      tag(rx + 12, base + 56, rw - 24, 68, dev, ui('hwCoherent'), ui('hwCoherentSub'), 1);
      tag(rx + 12, base + 144, rw - 24, 68, dev, ui('directLpddr'), ui('directLpddrSub'));
      txt(rcx, base + totalH - 26, ui('fasterThanPcie'), 'sub');

      const ly = base + 148;
      link(2 + lw + 6, ly, rx - 6, ly, true, mix(dev, 80), 2);
      txt(2 + lw + gap / 2, ly - 18, 'NVLink-C2C', 'b');
      txt(2 + lw + gap / 2, ly + 17, '900 GB/s', 'sub');

      foot = ui('cpuArmFoot')(t(p.cpu));
      desc = t(p.name) + ', ' + foot;
      return memY + memH + 3;
    }

    // ==================== PLATE 3 · GPU MODULE (OVERVIEW) ====================
    function singleGpu() {
      const f = families[family];
      const sku = f.sku[version];
      const left = 2;
      const w = width - 4;
      const mid = width / 2;
      const compact = width < 520;
      const isDual = f.dies === 2;
      const stacks = sku.stacks || 0;
      let h = 0;

      // Top Memory Bar
      const memH = compact ? 74 : 60;
      rect(left, 3, w, memH, mix(dev, 7), 7, mix(dev, 32));
      if (isDual) {
        txt(mid, 18, sku.mem + '  ·  ' + sku.bw, 'b');
        const pitch = Math.min(46, (w - 28) / 8);
        for (let k = 0; k < 8; k++) {
          hbm(mid + (k - 3.5) * pitch, memH - 18, dev, Math.min(.88, pitch / 44));
        }
      } else if (stacks > 0) {
        if (compact) {
          txt(mid, 18, sku.mem + ' · ' + sku.bw, 'b');
          const pitch = Math.min(42, (w - 28) / stacks);
          for (let k = 0; k < stacks; k++) {
            hbm(mid + (k - (stacks - 1) / 2) * pitch, memH - 18, dev, .78);
          }
        } else {
          const pitch = Math.min(34, (w * .44) / stacks);
          const iconCenter = left + w * .26;
          for (let k = 0; k < stacks; k++) {
            hbm(iconCenter + (k - (stacks - 1) / 2) * pitch, 3 + memH / 2, dev, .76);
          }
          txt(left + w * .68, 22, sku.mem, 'b');
          txt(left + w * .68, 43, ui('bwPrefix')(sku.bw), 'sub');
        }
      } else {
        if (compact) {
          txt(mid, 18, sku.mem + ' · ' + sku.bw, 'b');
          gddrRow(mid, memH - 16, 6, w - 36, dev);
        } else {
          gddrRow(left + w * .26, 3 + memH / 2, 6, w * .40, dev);
          txt(left + w * .68, 22, sku.mem, 'b');
          txt(left + w * .68, 43, ui('bwPrefix')(sku.bw), 'sub');
        }
      }

      const bodyY = 3 + memH + 28;
      if (isDual) {
        const tightBridge = width < 460;
        const bridgeGap = tightBridge ? 104 : 160;
        const dieSpan = (w - 24 - bridgeGap) / 2;
        const leftCx = left + 12 + dieSpan / 2;
        const rightCx = left + w - 12 - dieSpan / 2;
        link(leftCx, 3 + memH + 4, leftCx, bodyY - 4, true);
        link(rightCx, 3 + memH + 4, rightCx, bodyY - 4, true);
        txt(mid, 3 + memH + 14, width < 380 ? ui('memIf') : ui('highBwMemIf'), 'sub');

        const frameH = 278;
        frame(left, bodyY, w, frameH, dev, width < 380 ? ui('dualDieShort') : ui('dualDieTitle'), t(f.archLabel));
        const dieY = bodyY + 42;
        const dieH = 44;
        const dieLabel0 = dieSpan < 116 ? 'Die 0' : 'Compute Die 0';
        const dieLabel1 = dieSpan < 116 ? 'Die 1' : 'Compute Die 1';
        tag(left + 12, dieY, dieSpan, dieH, dev, dieLabel0, '', 0, dieSurface);
        tag(left + w - 12 - dieSpan, dieY, dieSpan, dieH, dev, dieLabel1, '', 0, dieSurface);

        // NV-HBI bridge between Compute Die 0 & Die 1
        const hasRate = f.bridge.includes('10 TB/s');
        const arrowY = tightBridge && !hasRate ? dieY + 27 : dieY + 22;
        link(left + 12 + dieSpan + 6, arrowY, left + w - 12 - dieSpan - 6, arrowY, true, mix(cube, 84), 2);
        if (tightBridge) {
          txt(mid, hasRate ? dieY + 9 : dieY + 13, f.bridgeShort, 's');
          if (hasRate) txt(mid, dieY + 35, '10 TB/s', 'sub');
        } else {
          txt(mid, dieY + 9, f.bridge, 'b');
          txt(mid, dieY + 35, ui('coherentBridge'), 'sub');
        }

        tag(left + 12, dieY + 56, w - 24, 36, dev, 'L2 Cache · ' + t(sku.l2));
        const smY = dieY + 102;
        rect(left + 12, smY, w - 24, 120, mix(dev, 4), 6, mix(dev, 28));
        txt(mid, smY + 17, ui('smArrayDual')(sku.sm), 'b');
        smMarks(left + 22, smY + 30, w - 44, 64, sku.sm);
        txt(mid, smY + 106, width < 380 ? ui('smLegendShort') : ui('smLegend'), 'sub');

        const ioY = bodyY + frameH + 26;
        link(mid, bodyY + frameH + 4, mid, ioY - 4, true);
        tag(left, ioY, w, 48, host, ui('ioDual'), t(sku.io), 1);
        h = ioY + 51;
      } else {
        link(mid, 3 + memH + 4, mid, bodyY - 4, true);
        txt(mid + 12, 3 + memH + 14, ui('memIf'), 'sub', 'start');

        const frameH = 232;
        frame(left, bodyY, w, frameH, dev, width < 380 ? ui('singleDieShort')(family) : ui('singleDieTitle')(family), t(f.archLabel));
        tag(left + 12, bodyY + 42, w - 24, 36, dev, 'L2 Cache · ' + t(sku.l2));
        const smY = bodyY + 88;
        rect(left + 12, smY, w - 24, 132, mix(dev, 4), 6, mix(dev, 28));
        txt(mid, smY + 18, ui('smArraySingle')(sku.sm), 'b');
        smMarks(left + 22, smY + 32, w - 44, 72, sku.sm);
        txt(mid, smY + 116, width < 380 ? ui('smLegendShort') : ui('smLegend'), 'sub');

        const ioY = bodyY + frameH + 26;
        link(mid, bodyY + frameH + 4, mid, ioY - 4, true);
        tag(left, ioY, w, 48, host, ui('ioSingle'), t(sku.io), 1);
        h = ioY + 51;
      }

      const refs = products.filter(p => p.family === family).map(p => t(p.name));
      const relPrefix = width < 410 ? ui('gpuRelatedShort') : ui('gpuRelatedFull')(family);
      const computeTag = formatGpuCompute(sku);
      info = computeTag ? computeTag + ' · ' + relPrefix + ' ' + refs.join(ui('listSep')) : relPrefix + ' · ' + refs.join(ui('listSep'));
      foot = sku.sm + ' SM · ' + sku.mem + ' · ' + sku.bw + (computeTag ? ' · ' + computeTag : '') + ' · ' + t(sku.note);
      desc = ui('gpuDesc')(sku.name, foot, t(sku.io));
      return h;
    }

    // ==================== PLATE 4 · SM MICROARCHITECTURE (OVERVIEW) ====================
    function smDiagram() {
      const specData = coreSpecs[core];
      const w = width - 4;
      const mid = width / 2;
      const narrow = width < 520;
      const tight = width < 480;
      const hasDist = core === 'hopper' || core === 'blackwell' || core === 'rubin';
      const hasTmem = core === 'blackwell' || core === 'rubin';
      const isAmpere = core === 'ampere';
      const isVolta = core === 'volta';

      // Top bar: Global Memory | L2 Cache
      tag(2, 3, w, 38, dev, narrow ? ui('smTopNarrow') : ui('smTopWide')(t(specData.l2)));

      // Transfer bridge band (y=41..104)
      const smTop = 104;
      if (isVolta) {
        link(mid, 46, mid, smTop - 6, true, line, 1.5);
        txt(mid + 12, 74, tight ? ui('ldgStsTight') : ui('ldgStsWide'), 'sub', 'start');
      } else if (isAmpere) {
        const lx = tight ? 24 : mid - Math.min(100, w * .24);
        const rx = tight ? w - 18 : mid + Math.min(100, w * .24);
        link(lx, 46, lx, smTop - 6, true, line, 1.35);
        txt(lx + 10, 74, 'LDG / STS', 'sub', 'start');
        link(rx, 46, rx, smTop - 6, false, mix(vec, 84), 2);
        txt(rx - 10, 64, tight ? ui('cpAsyncTight') : ui('cpAsyncWide'), tight ? 's' : 'b', 'end');
        txt(rx - 10, 82, ui('cpAsyncSub'), 'sub', 'end');
      } else {
        // Hopper / Blackwell / Rubin: Hardware TMA box with generous vertical arrow clearance
        const tmaW = Math.min(280, w - 32);
        link(mid, 44, mid, 55, false, mix(dev, 80), 1.6);
        tag(mid - tmaW / 2, 57, tmaW, 32, vec, ui('tmaOverview'), '', 1);
        link(mid, 91, mid, smTop - 4, false, mix(vec, 80), 1.6);
      }

      // SM Main Frame
      const memRowH = hasTmem ? 66 : 56;
      const subCols = narrow ? 2 : 4;
      const subRows = narrow ? 2 : 1;
      const subH = narrow ? 174 : 196;
      const subGap = 8;
      const frameH = 42 + memRowH + 22 + subRows * subH + (subRows - 1) * subGap + 14;

      frame(2, smTop, w, frameH, dev, tight ? ui('smFrameShort') : ui('smFrameTitle'), specData.short);

      const memY = smTop + 40;
      const innerW = w - 24;
      const innerX = 14;

      // On-chip memory band: L1/SMEM (+ Dist SMEM on Hopper+) (+ TMEM on Blackwell/Rubin)
      if (hasTmem) {
        const tmemW = Math.round(innerW * (narrow ? .42 : .36));
        const distW = narrow ? 0 : Math.round(innerW * .22);
        const smemW = innerW - tmemW - distW - (distW ? 16 : 8);
        const smemTitle = smemW < 200 ? 'L1 / SMEM' : 'L1 Cache / Shared Memory';
        const smemDetail = smemW < 210 ? t(specData.smemShort) : t(specData.smem);
        tag(innerX, memY, smemW, memRowH, vec, smemTitle, smemDetail);
        if (distW) {
          tag(innerX + smemW + 8, memY, distW, memRowH, dev, 'Dist SMEM', ui('distClusterSub'));
        }
        const tmemX = innerX + innerW - tmemW;
        const tmemTitle = tmemW < 190 ? 'TMEM' : ui('tmemTitleFull');
        let tmemDetail;
        if (tmemW < 190) {
          tmemDetail = core === 'blackwell' ? '256 KB' : ui('tmemRubinTight');
        } else {
          tmemDetail = core === 'blackwell' ? ui('tmemBlackwellDetail') : ui('tmemRubinDetail');
        }
        tag(tmemX, memY, tmemW, memRowH, cube, tmemTitle, tmemDetail, 1);
      } else if (hasDist) {
        const distW = Math.round(innerW * (tight ? .40 : .34));
        const smemW = innerW - distW - 8;
        const smemTitle = smemW < 200 ? 'L1 / SMEM' : 'L1 Cache / Shared Memory';
        const smemDetail = smemW < 210 ? t(specData.smemShort) : t(specData.smem);
        tag(innerX, memY, smemW, memRowH, vec, smemTitle, smemDetail);
        tag(
          innerX + smemW + 8, memY, distW, memRowH, dev,
          distW < 160 ? 'Dist SMEM' : 'Distributed SMEM',
          distW < 160 ? ui('distClusterShort') : ui('distClusterFull'),
          1
        );
      } else {
        tag(
          innerX, memY, innerW, memRowH, vec,
          narrow ? 'L1 / Shared Memory' : 'L1 Cache / Shared Memory',
          narrow ? t(specData.smemShort) : t(specData.smem)
        );
      }

      // Arrows from on-chip memory into Sub-cores
      const subTop = memY + memRowH + 20;
      const subW = (innerW - (subCols - 1) * subGap) / subCols;
      for (let c = 0; c < subCols; c++) {
        const scx = innerX + c * (subW + subGap) + subW / 2;
        const isTmemCol = hasTmem && c === subCols - 1;
        link(scx, memY + memRowH + 3, scx, subTop - 3, true, isTmemCol ? mix(cube, 80) : line);
      }

      // 4 Sub-cores (Processing Blocks)
      for (let i = 0; i < 4; i++) {
        const col = i % subCols;
        const row = Math.floor(i / subCols);
        const sx = innerX + col * (subW + subGap);
        const sy = subTop + row * (subH + subGap);
        const pad = 6;
        const bw = subW - 2 * pad;

        rect(sx, sy, subW, subH, mix(ink, 3), 7, mix(dev, 36));
        rect(sx + 1, sy + 1, subW - 2, 22, mix(dev, 12), 6);
        txt(sx + subW / 2, sy + 12, 'Sub-core ' + i, 's');

        const y1 = sy + 28;
        const h1 = narrow ? 24 : 30;
        const y2 = y1 + h1 + 5;
        const h2 = narrow ? 26 : 34;
        const y3 = y2 + h2 + 6;
        const h3 = narrow ? 36 : 54;
        const y4 = y3 + h3 + 5;
        const h4 = sy + subH - pad - y4;

        rect(sx + pad, y1, bw, h1, mix(host, 10), 4, mix(host, 34));
        txt(sx + subW / 2, y1 + h1 / 2, subW < 185 ? ui('warpShort') : ui('warpFull'), 's');

        rect(sx + pad, y2, bw, h2, mix(host, 6), 4, mix(host, 28));
        let rfLabel;
        if (subW < 200) rfLabel = core === 'rubin' ? ui('rfRubinShort') : 'RF ' + t(specData.rfSub);
        else rfLabel = 'Register File · ' + t(specData.rfSub);
        txt(sx + subW / 2, y2 + h2 / 2, rfLabel, 's');

        const halfW = (bw - 4) / 2;
        rect(sx + pad, y3, halfW, h3, mix(vec, 15), 4, mix(vec, 44));
        txt(sx + pad + halfW / 2, y3 + h3 / 2 - (h3 >= 44 ? 7 : 0), 'CUDA', tight ? 's' : 'b');
        if (h3 >= 44) txt(sx + pad + halfW / 2, y3 + h3 / 2 + 8, 'FP32', 'sub');

        rect(sx + pad + halfW + 4, y3, halfW, h3, mix(cube, 18), 4, mix(cube, 48));
        txt(sx + pad + halfW + 4 + halfW / 2, y3 + h3 / 2 - (h3 >= 44 ? 7 : 0), 'Tensor', tight ? 's' : 'b');
        if (h3 >= 44) txt(sx + pad + halfW + 4 + halfW / 2, y3 + h3 / 2 + 8, specData.tensorShort.split(' ')[0], 'sub');

        rect(sx + pad, y4, bw, Math.max(18, h4), mix(dev, 8), 4, mix(dev, 28));
        let sfuLabel = specData.sfuNote;
        if (subW < 190) sfuLabel = core === 'blackwell' ? 'SFU EX2 · LD/ST' : 'SFU · LD/ST';
        txt(sx + subW / 2, y4 + Math.max(18, h4) / 2, sfuLabel, 'sub');
      }

      foot = t(specData.foot);
      desc = ui('smDesc')(specData.short, t(specData.rf), t(specData.smem), hasTmem);
      return smTop + frameH + 4;
    }

    // ==================== PLATE 4 · TABLES (PATHS / STORAGE / UNITS / ASCEND) ====================
    function lookup() {
      const specData = coreSpecs[core];
      const title = coreMenu.selectedOptions[0].textContent + ' · ' + topicMenu.selectedOptions[0].textContent;
      const rows = [];
      let labels;
      const addRow = (a, b, c) => rows.push([t(a), t(b), t(c)]);

      if (topic === 'paths') {
        labels = ui('tblPathsHeaders');
        addRow(
          'LDG / STG',
          'Global/L2 ↔ Register File',
          bi('线程级通用全局访存，经 L1 缓存或直通 L2', 'Per-thread general global memory load/store via L1 cache or bypassing directly to L2.')
        );
        if (core === 'volta') {
          addRow(
            'LDG → RF → STS',
            'Global/L2 → RF → SMEM',
            bi('搬入 Shared Memory 须经寄存器中转，占用寄存器与指令槽', 'Staging data into Shared Memory passes through the Register File, consuming registers and issue slots.')
          );
        } else if (core === 'ampere') {
          addRow(
            'cp.async',
            'Global/L2 → SMEM',
            bi('异步拷贝绕过 Register File，实现多级流水预取', 'Asynchronous copy bypasses the Register File to enable multi-stage software pipelining.')
          );
          addRow(
            'ldmatrix',
            'SMEM → Register File',
            bi('Warp 协作高速加载矩阵分块至寄存器', 'Warp-cooperative instruction for fast matrix tile loads from SMEM into registers.')
          );
        } else {
          addRow(
            bi('TMA 异步加载', 'TMA Async Load'),
            'Global/L2 ↔ SMEM',
            bi('硬件张量内存加速器接管多维坐标、步长与边界填充，释放线程算力', 'Hardware Tensor Memory Accelerator handles multidimensional coordinates, strides, and out-of-bounds padding, freeing thread compute.')
          );
          addRow(
            'Distributed SMEM',
            bi('SM A 的 SMEM ↔ SM B 的 SMEM', 'SM A SMEM ↔ SM B SMEM'),
            bi('同一 Thread Block Cluster 内跨 SM 直接访问对方共享内存', 'Direct cross-SM Shared Memory access within the same Thread Block Cluster.')
          );
        }
        if (core === 'hopper') {
          addRow(
            'WGMMA',
            'SMEM / RF → Tensor Core → RF',
            bi('4 个 Warp（Warpgroup）协作异步矩阵乘，操作数可直接源自 SMEM', 'Four-warp (warpgroup) asynchronous MMA where operands can source directly from Shared Memory.')
          );
        } else if (core === 'blackwell') {
          addRow(
            bi('tcgen05（双 CTA MMA）', 'tcgen05 (2-CTA MMA)'),
            'SMEM → Tensor Core → TMEM',
            bi('第 5 代指令支持跨 2 个 CTA 协作矩阵乘，累加结果直写 256 KB TMEM', '5th-gen instruction supporting 2-CTA cooperative MMA with accumulators written directly to 256 KB TMEM.')
          );
          addRow(
            bi('TMEM 读写', 'TMEM Load / Store'),
            'TMEM ↔ Register File',
            bi('矩阵累加留驻 TMEM，仅在后处理阶段按需搬回 RF，大幅降低寄存器溢出', 'Accumulators stay resident in TMEM and move to RF only for epilogue ops, sharply cutting register spills.')
          );
        } else if (core === 'rubin') {
          addRow(
            bi('第 6 代 Tensor 通路', '6th-Gen Tensor Pipeline'),
            'SMEM / HBM4 → Tensor Core → TMEM',
            bi('延续 Blackwell 异步张量流与 TMEM 累加路径，面向原生 NVFP4 吞吐优化', 'Continues Blackwell async tensor flow and TMEM accumulation, tuned for native NVFP4 throughput.')
          );
        } else {
          const tcDesc = core === 'volta'
            ? bi('WMMA 1–2 代矩阵乘加', '1st–2nd gen WMMA matrix multiply-accumulate.')
            : bi('MMA 3–4 代矩阵乘加，支持 2:4 稀疏', '3rd–4th gen MMA matrix multiply-accumulate with 2:4 structured sparsity.');
          addRow(
            bi('Tensor Core 矩阵乘', 'Tensor Core MMA'),
            'Register File → Tensor Core → RF',
            tcDesc
          );
        }
        addRow(
          'CUDA Core / SFU',
          'Register File ↔ CUDA / SFU',
          bi('执行 FP32/INT32 标量运算与指数/倒数等特殊函数（Softmax、LayerNorm）', 'Executes FP32/INT32 scalar ops and transcendental functions such as exp/rcp for Softmax and LayerNorm.')
        );
        foot = t(specData.foot);
      } else if (topic === 'storage') {
        labels = ui('tblStorageHeaders');
        if (core === 'rubin') {
          addRow(
            'Register File (RF)',
            bi('延续 Blackwell 架构 / 精确容量待官方白皮书', 'Continues Blackwell architecture / exact size pending official whitepaper'),
            bi('4 Sub-core 分区组织，服务高并发 Warp 上下文切换', 'Partitioned across 4 Sub-cores to sustain high-occupancy warp context switching.')
          );
          addRow(
            'L1 / Shared Memory',
            bi('延续 Blackwell 架构 / 精确容量待官方白皮书', 'Continues Blackwell architecture / exact size pending official whitepaper'),
            bi('合并可配置片上高速缓存与线程块共享内存', 'Unified configurable on-chip L1 cache and thread-block Shared Memory.')
          );
          addRow(
            'Tensor Memory (TMEM)',
            bi('延续 Blackwell TMEM 路径 / 精确容量待官方白皮书', 'Continues Blackwell TMEM path / exact size pending official whitepaper'),
            bi('专用张量累加存储，缓解大 tile 矩阵运算对 RF 的挤占', 'Dedicated tensor accumulator SRAM relieving Register File pressure during large-tile GEMMs.')
          );
          addRow(
            bi('核外 L2 Cache', 'Off-Core L2 Cache'),
            bi('大容量集中式 L2 · 精确容量待官方白皮书', 'Centralized large L2 · exact size pending official whitepaper'),
            bi('配合 8 颗 HBM4（~22 TB/s）为 224 SM 供数', 'Paired with 8× HBM4 stacks (~22 TB/s) to feed 224 SMs.')
          );
          foot = ui('tblStorageRubinFoot');
        } else {
          addRow(
            'Register File (RF)',
            bi(t(specData.rf) + '（64K × 32-bit）', t(specData.rf) + ' (64K × 32-bit)'),
            bi('4 个 Sub-core 各 64 KB，零延迟线程寄存器文件', '64 KB per Sub-core across 4 Sub-cores; zero-overhead thread register storage.')
          );
          addRow(
            'L1 / Shared Memory',
            t(specData.smem),
            bi('合并物理 SRAM 池，按 kernel 需求动态划分 L1 与 SMEM 比例', 'Unified physical SRAM pool dynamically partitioned between L1 cache and SMEM per kernel.')
          );
          addRow(
            'Tensor Memory (TMEM)',
            specData.tmem ? t(specData.tmem) : bi('无', 'None'),
            core === 'blackwell'
              ? bi('128 行 × 512 列 × 4B 专用张量累加内存，解放 RF 压力', '128 lanes × 512 cols × 4B dedicated tensor accumulator memory relieving Register File pressure.')
              : bi('矩阵累加结果暂存于 Register File', 'Matrix accumulation partial sums reside in the Register File.')
          );
          const hasCluster = core === 'hopper' || core === 'blackwell';
          addRow(
            'Distributed SMEM',
            hasCluster ? bi('Cluster 内跨 SM 共享', 'Cross-SM within Cluster') : bi('无', 'None'),
            hasCluster
              ? bi('支持相邻 SM 间片上直访，降低 L2/HBM 往返', 'Direct on-chip SMEM access across SMs in a Thread Block Cluster, reducing L2/HBM round-trips.')
              : bi('线程块间数据交换需经核外 L2 / HBM', 'Cross-block data exchange goes through off-core L2 / HBM.')
          );
          addRow(
            bi('核外共享 L2 Cache', 'Shared L2 Cache'),
            t(specData.l2),
            bi('全卡（含双 Die 统一视图）共享二级缓存，吸收跨 SM 复用', 'GPU-wide shared L2 (unified across dual dies) capturing cross-SM data reuse.')
          );
          foot = ui('tblStorageFoot');
        }
      } else if (topic === 'units') {
        labels = ui('tblUnitsHeaders');
        addRow(
          bi('SM 内部组织', 'SM Organization'),
          bi('4 个 Sub-core（Processing Block）', '4 Sub-cores (Processing Blocks)'),
          bi('每个 Sub-core 含独立 Warp Scheduler、Dispatch、RF、CUDA/Tensor 管线', 'Each Sub-core contains its own Warp Scheduler, Dispatch unit, Register File, and CUDA/Tensor pipelines.')
        );
        addRow(
          bi('Warp 调度', 'Warp Scheduling'),
          bi('4 × Warp Scheduler（32 线程/Warp）', '4 × Warp Schedulers (32 threads/warp)'),
          bi('零开销硬件线程束切换，以高并发隐藏访存与指令延迟', 'Zero-overhead hardware warp switching hides memory and instruction latency via high occupancy.')
        );
        addRow(
          'CUDA Core',
          bi('SIMT 标量浮点 / 整数管线', 'SIMT scalar FP / INT pipelines'),
          bi('FP32、INT32，数据中心大芯片（V100/A100/H100/B200）另配独立 FP64 管线', 'FP32 and INT32; datacenter dies (V100/A100/H100/B200) include dedicated FP64 pipelines.')
        );
        if (core === 'volta') {
          addRow(
            'Tensor Core',
            bi('第 1–2 代 · WMMA', '1st–2nd Gen · WMMA'),
            bi('FP16 输入 / FP32 累加（Turing 补齐 INT8 / INT4）', 'FP16 input with FP32 accumulation (Turing adds INT8 / INT4).')
          );
        } else if (core === 'ampere') {
          addRow(
            'Tensor Core',
            bi('第 3–4 代 · MMA', '3rd–4th Gen · MMA'),
            bi('TF32、BF16、FP16、FP64、INT8、INT4，支持 2:4 稀疏；Ada（4090）补齐 FP8，无原生 FP4 硬件', 'TF32, BF16, FP16, FP64, INT8, INT4 with 2:4 sparsity; Ada (4090) adds FP8 with no native FP4 silicon.')
          );
        } else if (core === 'hopper') {
          addRow(
            'Tensor Core',
            bi('第 4 代 · WGMMA + Transformer Engine', '4th Gen · WGMMA + Transformer Engine'),
            bi('FP8（E4M3 / E5M2）动态缩放、FP16、BF16、TF32、FP64、INT8', 'Dynamic-scaling FP8 (E4M3 / E5M2), FP16, BF16, TF32, FP64, INT8.')
          );
        } else if (core === 'blackwell') {
          addRow(
            'Tensor Core',
            bi('第 5 代 · tcgen05（双 CTA 协作）', '5th Gen · tcgen05 (2-CTA MMA)'),
            bi('原生 NVFP4（硬件内建 E2M1 + 每 16 数 FP8 块缩放）、MXFP4、MXFP6、FP8、BF16、FP16、TF32、FP64', 'Native NVFP4 (hardware E2M1 + per-16 FP8 block scaling), MXFP4, MXFP6, FP8, BF16, FP16, TF32, FP64.')
          );
        } else {
          addRow(
            'Tensor Core',
            bi('第 6 代 Tensor Core', '6th-Gen Tensor Core'),
            bi('面向智能体与大规模推理强化原生 NVFP4 / FP8 吞吐', 'Enhanced native NVFP4 / FP8 throughput for agentic AI and large-scale inference.')
          );
        }
        addRow(
          bi('SFU（特殊函数单元）', 'SFU (Special Function Unit)'),
          bi('每 Sub-core 独立部署', 'Dedicated per Sub-core'),
          core === 'blackwell'
            ? bi('超越函数与指数运算；Blackwell Ultra（B300）针对推理 Softmax 强化 EX2 吞吐', 'Transcendental & exponential ops; Blackwell Ultra (B300) boosts EX2 throughput for inference Softmax.')
            : bi('负责 exp、rcp、rsqrt、sin/cos 等非线性算子', 'Executes exp, rcp, rsqrt, sin/cos and other nonlinear transcendental ops.')
        );
        addRow(
          bi('LD/ST 访存单元', 'LD/ST Unit'),
          bi('合并访存 + 异步拷贝接口', 'Coalesced load/store + async copy'),
          bi('处理线程地址合并、共享内存 Bank 访问与异步搬运屏障同步', 'Handles thread address coalescing, SMEM bank access, and async transfer barrier synchronization.')
        );
        foot = ui('tblUnitsFoot');
      } else if (topic === 'precision') {
        const makeTable = (tblHeaders, tblRows, ariaLabel) => {
          const tbl = document.createElement('table');
          tbl.className = 'table table-sm';
          tbl.setAttribute('aria-label', ariaLabel);
          const headTr = tbl.createTHead().insertRow();
          const bodyEl = tbl.createTBody();
          tblHeaders.forEach((label) => {
            const th = document.createElement('th');
            th.scope = 'col';
            th.textContent = label;
            headTr.append(th);
          });
          for (const triple of tblRows) {
            const tr = bodyEl.insertRow();
            triple.forEach((cellVal) => {
              tr.insertCell().textContent = t(cellVal);
            });
          }
          return tbl;
        };
        const makeSection = (heading, tblHeaders, tblRows) => {
          const sec = document.createElement('div');
          sec.className = 'ref-section';
          const h3 = document.createElement('h3');
          h3.className = 'ref-title';
          h3.textContent = heading;
          sec.append(h3, makeTable(tblHeaders, tblRows, heading));
          return sec;
        };
        const note = document.createElement('p');
        note.className = 'ref-note';
        note.textContent = ui('tblPrecisionFormula');
        info = specData.short + ' · ' + topicMenu.selectedOptions[0].textContent;
        desc = title;
        foot = ui('tblPrecisionFoot');
        reference.replaceChildren(
          buildEstimator(),
          makeSection(ui('tblPrecisionFmtTitle'), ui('tblPrecisionFmtHeaders'), precisionFormats),
          makeSection(ui('tblNvfp4Title'), ui('tblNvfp4Headers'), nvfp4HardwareDiff),
          note
        );
        return 1;
      } else if (topic === 'tpu') {
        labels = ui('tblTpuHeaders');
        for (const triple of tpuMapping) addRow(triple[0], triple[1], triple[2]);
        foot = ui('tblTpuFoot');
      } else {
        labels = ui('tblAscendHeaders');
        for (const triple of ascendMapping) addRow(triple[0], triple[1], triple[2]);
        foot = ui('tblAscendFoot');
      }

      info = specData.short + ' · ' + topicMenu.selectedOptions[0].textContent;
      desc = title;
      const table = document.createElement('table');
      table.className = 'table table-sm';
      table.setAttribute('aria-label', title);
      const theadRow = table.createTHead().insertRow();
      const tbody = table.createTBody();
      labels.forEach((label) => {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = label;
        theadRow.append(th);
      });
      for (const items of rows) {
        const tr = tbody.insertRow();
        items.forEach((cellText) => {
          tr.insertCell().textContent = cellText;
        });
      }
      reference.replaceChildren(table);
      return 1;
    }

    function internal() {
      info = coreSpecs[core].short + ' · 4 Sub-core';
      if (topic !== 'diagram') return lookup();
      return smDiagram();
    }

    // ==================== GRID REFLOW HELPERS ====================
    function band(x, y, w, h, co, name, aside = '') {
      rect(x, y, w, h, frameFill(co, 6), 8, mix(co, 36));
      const bh = Math.min(30, Math.max(24, Math.round(h * .115)));
      rect(x + 1, y + 1, w - 2, bh, frameFill(co, 14), 7);
      txt(x + 10, y + 1 + bh / 2, name, 'b', 'start');
      if (aside) txt(x + w - 10, y + 1 + bh / 2, aside, 'sub', 'end');
      return y + bh + 1;
    }

    function box(x, y, w, h, co, name, detail = '', bold = false) {
      rect(x, y, w, h, mix(co, bold ? 16 : 8), 5, mix(co, bold ? 42 : 26));
      const showDetail = detail && h >= 38;
      const offset = showDetail ? Math.min(9.5, h * .22) : 0;
      txt(x + w / 2, y + h / 2 - offset, name, h < 26 ? 's' : 'b');
      if (showDetail) txt(x + w / 2, y + h / 2 + offset, detail, 'sub');
    }

    // ==================== GRID · PLATE 1 (SYSTEM) ====================
    function gridSystem(H) {
      const p = products[product];
      const isCoherent = p.cpuType === 'arm-coherent';
      const tight = width < 420;
      let gap;
      if (isCoherent) {
        if (tight) gap = 68;
        else if (width < 525) gap = 82;
        else gap = 98;
      } else if (tight) {
        gap = 44;
      } else if (width < 525) {
        gap = 60;
      } else {
        gap = 80;
      }
      const mid = Math.round((width - gap - 4) * .40);
      let rackH = 0;
      if (p.trays) {
        if (H >= 216) {
          rackH = 60;
          rackrow(1, p.trays);
        } else {
          rackH = 22;
          txt(width / 2, 10, ui('rackRowCompact')(p.trays.compute, p.trays.sw), 'sub');
        }
      }
      const top = 2 + rackH;
      const h = H - top - 2;

      for (const isHost of [true, false]) {
        const col = isHost ? host : dev;
        const x = isHost ? 2 : mid + gap + 2;
        const w = isHost ? mid : width - mid - gap - 4;
        const cx = x + w / 2;
        const hostName = w < 190 ? t(p.cpuShort) : t(p.cpu);
        const title = isHost ? (hostName + ' × ' + fm(p.ncpu)) : (p.family + ' × ' + (p.ngpuLabel || fm(p.ngpu)));
        let headName;
        if (isHost) headName = w < 135 ? ui('hostFrameShort') : ui('hostFrameFull');
        else headName = w < 145 ? ui('devFrameShort') : ui('devFrameFull');
        const cap = band(x, top, w, h, col, headName, w < 190 ? '' : (isHost ? hostSubLabel(p) : devSubLabel(p)));
        txt(cx, cap + Math.min(19, h * .095), title, 'b');

        const y0 = cap + Math.min(36, h * .19);
        const y1 = H - 2 - Math.min(34, h * .17);
        const yc = (y0 + y1) / 2;

        if (p.trays) {
          const cw = Math.min(156, w - 26);
          const ch = Math.max(20, Math.min(54, y1 - y0 - 8));
          for (let j = 2; j > 0; j--) {
            rect(cx - cw / 2 + 4 * j - 4, yc - ch / 2 + 3 - 3 * j, cw, ch, mix(col, 8), 4, mix(col, 46));
          }
          chip(cx - cw / 2 - 4, yc - ch / 2 + 3, cw, ch, col, isHost ? 'CPU × ' + fm(p.ncpu) : 'GPU × ' + fm(p.ngpu));
        } else {
          const count = isHost ? p.ncpu : p.ngpu;
          let cols = 2;
          if (isHost) cols = count === 1 ? 1 : 2;
          else if (count === 1) cols = 1;
          else if (count === 4) cols = 2;
          else cols = 4;
          const rows = Math.ceil(count / cols);
          let gx = 9;
          if (count === 16) gx = 4;
          else if (tight) gx = 5;
          let gy = 10;
          if (count === 16) gy = 4;
          else if (h < 180) gy = 6;
          const cw = Math.min(isHost ? 102 : 92, (w - (tight ? 14 : 22) - (cols - 1) * gx) / cols);
          const ch = Math.min(count === 16 ? 26 : 58, (y1 - y0 - (rows - 1) * gy) / rows);
          for (let i = 0; i < count; i++) {
            const xx = cx - (cols * (cw + gx) - gx) / 2 + (i % cols) * (cw + gx);
            const yy = yc - (rows * (ch + gy) - gy) / 2 + Math.floor(i / cols) * (ch + gy);
            const optional = !isHost && p.ngpuLabel === '1–4' && i > 0;
            let cellLabel;
            if (cw < 44 || count === 16) cellLabel = String(i);
            else cellLabel = (isHost ? 'CPU ' : 'GPU ') + i;
            chip(xx, yy, cw, ch, col, cellLabel, optional);
          }
        }
        let bottomNote;
        if (isHost) bottomNote = hostBottomNote(p, w < 245);
        else bottomNote = w < 260 ? t(p.scaleUpShort) : t(p.scaleUp);
        const stripH = 22;
        rect(x + 8, H - 2 - stripH - 6, w - 16, stripH, mix(col, 8), 4, mix(col, 22));
        txt(cx, H - 2 - stripH / 2 - 6, bottomNote, 'sub');
      }

      const yc = top + h * .54;
      const linkCol = isCoherent ? mix(dev, 80) : line;
      link(mid + 6, yc, mid + gap - 2, yc, true, linkCol, isCoherent ? 1.8 : 1.35);
      const pillW = Math.min(gap - 6, Math.max(54, p.hostLink.length * 7.2 + 12));
      pill(mid + gap / 2 + 2, yc - 18, pillW, 20, isCoherent ? dev : ink, p.hostLink);
      if (width < 650) {
        const suffix = width < 360 ? '' : ' · ' + t(p.scaleOut);
        foot = p.year + ' · ' + t(p.scaleUp) + suffix;
      }
    }

    // ==================== GRID · PLATE 2 (CPU & HOST) ====================
    function gridHost(H) {
      const p = products[product];
      const tight = width < 435;
      const pad = tight ? 6 : 10;

      if (p.cpuType === 'dual-x86') {
        const gap = tight ? 44 : 64;
        const w = (width - 4 - gap) / 2;
        const memH = Math.min(58, Math.max(28, Math.round(H * .19)));
        const memY = H - 2 - memH;
        const channel = Math.min(32, Math.round(.11 * H));
        const h = memY - channel - 2;

        for (let i = 0; i < 2; i++) {
          const x = 2 + i * (w + gap);
          const cx = x + w / 2;
          const ax = x + pad;
          const aw = w - 2 * pad;
          const cap = band(x, 2, w, h, host, 'CPU ' + i, w < 170 ? '' : t(p.cpuShort));
          const space = Math.max(4, Math.min(10, (h - 28) * .06));
          const row = (h + 2 - cap - 4 * space) / 3;
          const ry = cap + space;
          const dy = row + space;
          if (aw >= 152) {
            box(ax, ry, (aw - space) / 2, row, host, ui('registers'));
            box(ax + (aw + space) / 2, ry, (aw - space) / 2, row, host, aw < 192 ? ui('l1l2Short') : ui('l1l2Cache'));
          } else {
            box(ax, ry, aw, row, host, ui('regL1l2'));
          }
          for (let k = 0; k < 2; k++) rule(cx, ry + dy * k + row, cx, ry + dy * (k + 1), wire);
          box(ax, ry + dy, aw, row, host, aw > 175 ? ui('l3Shared') : ui('l3Short'));
          box(ax, ry + dy * 2, aw, row, host, aw > 145 ? ui('memCtrl') : ui('memCtrlShort'), '', true);

          link(cx, 2 + h + 3, cx, memY - 3, true);
          if (w > 180) txt(cx + 10, memY - channel / 2, ui('memChannel'), 'sub', 'start');
          rect(x, memY, w, memH, mix(host, 5), 6, mix(host, 34));
          const cy = memY + memH / 2;
          const showDetail = w > 192 && memH >= 38;
          if (w >= 166) {
            const dw = Math.min(64, (w - 108) * .60);
            const iconCx = x + 10 + dw / 2;
            const textCx = (x + 10 + dw + 6 + (x + w - 6)) / 2;
            dimm(iconCx, cy, dw, host);
            txt(textCx, cy - (showDetail ? 9 : 0), ui('ramMain')(p.ram), 'b');
            if (showDetail) txt(textCx, cy + 10, ui('cpuLocal')(i), 'sub');
          } else {
            txt(cx, cy, ui('ramMain')(p.ram), 'b');
          }
        }
        link(6 + w, 2 + h * .58, width - 6 - w, 2 + h * .58, true);
        txt(width / 2, h * .58 - 11, tight ? p.cpuInter.split(' ')[0] : p.cpuInter, 'sub');
        return;
      }

      // Single-x86 OR ARM Coherent: left CPU + local RAM, right GPU link target
      const isArm = p.cpuType === 'arm-coherent';
      let gap;
      if (isArm) gap = tight ? 74 : 106;
      else gap = tight ? 46 : 66;
      const lw = Math.round((width - 4 - gap) * .57);
      const rw = width - 4 - gap - lw;
      const rx = 2 + lw + gap;
      const memH = Math.min(58, Math.max(28, Math.round(H * .19)));
      const memY = H - 2 - memH;
      const channel = Math.min(30, Math.round(.105 * H));
      const h = memY - channel - 2;
      const lcx = 2 + lw / 2;
      const ax = 2 + pad;
      const aw = lw - 2 * pad;

      const cpuShort = isArm ? t(p.cpuShort) : ui('cpu0SingleShort');
      let asideText = '';
      if (lw >= 185) asideText = isArm ? ui('hostSubArm') : 'x86';
      const cap = band(2, 2, lw, h, host, cpuShort, asideText);
      const space = Math.max(4, Math.min(10, (h - 28) * .06));
      const row = (h + 2 - cap - 4 * space) / 3;
      const ry = cap + space;
      const dy = row + space;
      if (aw >= 158) {
        box(ax, ry, (aw - space) / 2, row, host, isArm ? ui('armCoreOnly') : ui('registers'));
        box(ax + (aw + space) / 2, ry, (aw - space) / 2, row, host, ui('l1l2Short'));
      } else {
        box(ax, ry, aw, row, host, isArm ? ui('armCoreL1l2') : ui('regL1l2'));
      }
      for (let k = 0; k < 2; k++) rule(lcx, ry + dy * k + row, lcx, ry + dy * (k + 1), wire);
      box(ax, ry + dy, aw, row, host, aw > 170 ? ui('sharedL3') : ui('l3Short'));
      box(ax, ry + dy * 2, aw, row, host, isArm ? ui('lpddrCtrlShort') : ui('ddr5CtrlShort'), '', true);

      link(lcx, 2 + h + 3, lcx, memY - 3, true);
      rect(2, memY, lw, memH, mix(host, 5), 6, mix(host, 34));
      const cy = memY + memH / 2;
      if (lw >= 180) {
        const dw = Math.min(64, (lw - 118) * .60);
        const iconCx = 2 + 12 + dw / 2;
        const textCx = (2 + 12 + dw + 6 + (2 + lw - 6)) / 2;
        if (isArm) lpddrBank(iconCx, cy, dw, host);
        else dimm(iconCx, cy, dw, host);
        txt(textCx, cy - (memH >= 38 ? 9 : 0), ui('ramMain')(p.ram), 'b');
        if (memH >= 38) txt(textCx, cy + 9, isArm ? ui('lpddrSubShort') : ui('localDimmShort'), 'sub');
      } else {
        txt(lcx, cy, ui('ramMain')(p.ram), 'b');
      }

      // Right target block (balanced card heights, centered vertically to avoid giant blank voids)
      const rCap = band(rx, 2, rw, H - 4, dev, isArm ? ui('gpuUnifiedHead') : ui('gpuPcieShort'), '');
      const rAvail = H - 4 - rCap - 16;
      const rSpace = 10;
      const rH = Math.min(68, Math.max(40, (rAvail - rSpace) / 2));
      const rStart = rCap + Math.max(10, (H - 4 - rCap - (2 * rH + rSpace)) / 2);
      box(
        rx + pad, rStart, rw - 2 * pad, rH, dev,
        isArm ? ui('hwCoherent') : ui('pcie1to4'),
        isArm ? ui('hwCoherentSubGrid') : ui('discreteVram'),
        isArm
      );
      box(
        rx + pad, rStart + rH + rSpace, rw - 2 * pad, rH, dev,
        isArm ? ui('directLpddrGrid') : ui('explicitDma'),
        isArm ? ui('directLpddrGridSub') : ui('pcieBwBound')
      );

      const ly = H * .48;
      link(2 + lw + 6, ly, rx - 6, ly, true, isArm ? mix(dev, 80) : line, isArm ? 2 : 1.35);
      const linkPillW = Math.min(gap - 8, isArm ? 86 : 62);
      pill(2 + lw + gap / 2, ly - 20, linkPillW, 20, isArm ? dev : ink, isArm ? 'NVLink-C2C' : 'PCIe 4/5');
      if (isArm) txt(2 + lw + gap / 2, ly + 16, '900 GB/s', 'sub');
    }

    // ==================== GRID · PLATE 3 (GPU MODULE) ====================
    function gridGpu(H) {
      const f = families[family];
      const sku = f.sku[version];
      const isDual = f.dies === 2;
      const stacks = sku.stacks || 0;
      const w = width - 4;
      const mid = width / 2;

      const mh = Math.min(52, Math.max(40, Math.round(H * .155)));
      const arrowGap = Math.min(24, Math.max(18, Math.round(H * .065)));
      const ay = 2 + mh + arrowGap;
      const ioH = Math.min(46, Math.max(38, Math.round(H * .14)));
      const ioGap = Math.min(22, Math.max(18, Math.round(H * .06)));
      const bottom = H - 2 - ioH - ioGap;
      const h = bottom - ay;

      // Top Memory Bar
      rect(2, 2, w, mh, mix(dev, 7), 6, mix(dev, 32));
      if (stacks > 0 && w > 350) {
        const pitch = Math.min(28, (w * .44) / stacks);
        const iconCenter = 2 + w * .26;
        for (let k = 0; k < stacks; k++) {
          hbm(iconCenter + (k - (stacks - 1) / 2) * pitch, 2 + mh / 2, dev, Math.min(.76, pitch / 36));
        }
        txt(2 + w * .70, 2 + mh / 2 - 9, sku.mem, 'b');
        txt(2 + w * .70, 2 + mh / 2 + 9, sku.bw, 'sub');
      } else {
        txt(mid, 2 + mh / 2 - 9, sku.mem, 'b');
        txt(mid, 2 + mh / 2 + 9, ui('bwPrefix')(sku.bw), 'sub');
      }

      link(mid, 2 + mh + 5, mid, ay - 5, true);
      const gpuTitle = isDual ? ui('dualDieShort') : ui('singleDieShort')(family);
      const cap = band(2, ay, w, h, dev, gpuTitle, w < 260 ? '' : t(f.archLabel));
      const pad = 10;
      const bw = w - 2 * pad;
      const space = Math.min(10, Math.max(7, Math.round(h * .038)));
      let curY = cap + space;

      if (isDual) {
        const dieH = Math.min(44, Math.max(34, Math.round(h * .21)));
        const bridgeGap = w < 360 ? 84 : 124;
        const dw = (bw - bridgeGap) / 2;
        box(2 + pad, curY, dw, dieH, dev, dw < 112 ? 'Die 0' : 'Compute Die 0');
        box(2 + pad + dw + bridgeGap, curY, dw, dieH, dev, dw < 112 ? 'Die 1' : 'Compute Die 1');
        // Cleanly separate NV-HBI label (upper third) from bidirectional bridge arrow (lower third)
        txt(mid, curY + Math.max(10, dieH * .28), w < 360 ? f.bridgeShort : f.bridge, 's');
        link(2 + pad + dw + 6, curY + dieH * .72, 2 + pad + dw + bridgeGap - 6, curY + dieH * .72, true, mix(cube, 84), 1.8);
        curY += dieH + space;
      }

      const l2H = Math.min(34, Math.max(28, Math.round((bottom - curY) * .25)));
      box(2 + pad, curY, bw, l2H, dev, 'L2 Cache · ' + t(sku.l2));
      curY += l2H + space;

      const smH = Math.max(54, bottom - space - curY);
      rect(2 + pad, curY, bw, smH, mix(dev, 4), 6, mix(dev, 28));
      const showLegend = smH >= 80;
      const titleY = curY + 15;
      txt(mid, titleY, ui('smArrayGrid')(sku.sm), 'b');
      if (smH >= 48) {
        const marksTop = titleY + 13;
        const marksBottom = showLegend ? curY + smH - 22 : curY + smH - 7;
        smMarks(2 + pad + 10, marksTop, bw - 20, Math.max(14, marksBottom - marksTop), sku.sm);
      }
      if (showLegend) txt(mid, curY + smH - 11, w < 360 ? ui('smLegendShort') : ui('smLegend'), 'sub');

      // Bottom IO Bar
      const ioY = H - 2 - ioH;
      const computeTag = formatGpuCompute(sku);
      link(mid, bottom + 5, mid, ioY - 5, true);
      box(2, ioY, w, ioH, host, t(sku.io), ioH >= 38 ? (computeTag || t(sku.note)) : '', true);
    }

    // ==================== GRID · PLATE 4 (SM MICROARCHITECTURE) ====================
    function gridCore(H) {
      const specData = coreSpecs[core];
      const w = width - 4;
      const mid = width / 2;
      const slim = width < 430;
      const hasTmem = core === 'blackwell' || core === 'rubin';
      const hasDist = core === 'hopper' || hasTmem;
      const isAmpere = core === 'ampere';

      const gmH = Math.min(32, Math.max(26, Math.round(H * .10)));
      const transH = (core === 'volta' || isAmpere) ? Math.min(36, Math.max(28, Math.round(H * .11))) : Math.min(54, Math.max(46, Math.round(H * .165)));
      const smTop = 2 + gmH + transH;
      const smH = H - smTop - 2;

      box(2, 2, w, gmH, dev, slim ? ui('smTopGridSlim') : ui('smTopGridWide'));

      // Transfer row between Global/L2 and SM (with real arrow clearance, zero 3px smudges)
      const transMid = 2 + gmH + transH / 2;
      if (core === 'volta') {
        link(mid, 2 + gmH + 5, mid, smTop - 5, true, line, 1.4);
        txt(mid + 10, transMid, ui('ldgStsTight'), 'sub', 'start');
      } else if (isAmpere) {
        const lx = mid - w * .22;
        const rx = mid + w * .22;
        link(lx, 2 + gmH + 5, lx, smTop - 5, true, line, 1.3);
        txt(lx + 8, transMid, 'LDG/STS', 'sub', 'start');
        link(rx, 2 + gmH + 5, rx, smTop - 5, false, mix(vec, 84), 1.8);
        txt(rx - 8, transMid, ui('cpAsyncTight'), 'b', 'end');
      } else {
        const tw = Math.min(220, w * .56);
        const tmaH = Math.min(26, Math.max(22, transH - 22));
        const tmaY = 2 + gmH + Math.round((transH - tmaH) / 2);
        link(mid, 2 + gmH + 3, mid, tmaY - 2, false, mix(vec, 80), 1.5);
        box(mid - tw / 2, tmaY, tw, tmaH, vec, slim ? ui('tmaGridSlim') : ui('tmaGridWide'), '', true);
        link(mid, tmaY + tmaH + 2, mid, smTop - 3, false, mix(vec, 80), 1.5);
      }

      const cap = band(2, smTop, w, smH, dev, slim ? ui('smFrameShort') : ui('smFrameTitle'), slim ? '' : specData.short);
      const pad = slim ? 6 : 9;
      const iw = w - 2 * pad;
      const ix = 2 + pad;
      const space = Math.max(6, Math.min(10, Math.round(smH * .032)));
      const memY = cap + space;
      const memH = Math.min(48, Math.max(38, Math.round((H - 2 - memY) * .22)));

      if (hasTmem) {
        const tmemW = Math.round(iw * .38);
        const distW = slim ? 0 : Math.round(iw * .20);
        const smemW = iw - tmemW - distW - (distW ? 12 : 6);
        box(ix, memY, smemW, memH, vec, 'L1 / SMEM', t(specData.smemShort));
        if (distW) box(ix + smemW + 6, memY, distW, memH, dev, 'Dist', 'Cluster');
        box(ix + iw - tmemW, memY, tmemW, memH, cube, 'TMEM', t(specData.tmemShort), true);
      } else if (hasDist) {
        const distW = Math.round(iw * .34);
        const smemW = iw - distW - 6;
        box(ix, memY, smemW, memH, vec, 'L1 / SMEM', t(specData.smemShort));
        box(ix + smemW + 6, memY, distW, memH, dev, distW < 130 ? 'Dist SMEM' : 'Distributed SMEM', 'Cluster', true);
      } else {
        box(ix, memY, iw, memH, vec, iw < 220 ? 'L1 / SMEM' : 'L1 Cache / Shared Memory', t(specData.smemShort));
      }

      const subTop = memY + memH + 18;
      const subH = H - 2 - pad - subTop;
      const gap = slim ? 4 : 6;
      const sw = (iw - 3 * gap) / 4;

      for (let i = 0; i < 4; i++) {
        const sx = ix + i * (sw + gap);
        const scx = sx + sw / 2;
        const isTmemCol = hasTmem && i === 3;
        link(scx, memY + memH + 4, scx, subTop - 4, true, isTmemCol ? mix(cube, 82) : line);

        rect(sx, subTop, sw, subH, mix(ink, 3), 5, mix(dev, 36));
        const headH = Math.min(18, Math.max(14, subH * .16));
        rect(sx + 1, subTop + 1, sw - 2, headH, mix(dev, 12), 4);
        txt(scx, subTop + headH / 2 + .5, sw < 82 ? 'SC ' + i : 'Sub-core ' + i, 's');

        const innerPad = 3;
        const bw = sw - 2 * innerPad;
        const rem = subH - headH - innerPad * 2;
        const rGap = 3;
        const showSfu = rem >= 76;
        const rowsN = showSfu ? 4 : 3;
        const rowH = (rem - (rowsN - 1) * rGap) / rowsN;
        let ry = subTop + headH + innerPad;

        rect(sx + innerPad, ry, bw, rowH, mix(host, 10), 3, mix(host, 34));
        txt(scx, ry + rowH / 2, sw < 86 ? 'Warp' : ui('warpShort'), 's');
        ry += rowH + rGap;

        rect(sx + innerPad, ry, bw, rowH, mix(host, 6), 3, mix(host, 26));
        let rfGridLabel;
        if (sw < 82) rfGridLabel = 'RF';
        else rfGridLabel = core === 'rubin' ? ui('rfRubinShort') : 'RF ' + t(specData.rfSub);
        txt(scx, ry + rowH / 2, rfGridLabel, 's');
        ry += rowH + rGap;

        const half = (bw - 3) / 2;
        rect(sx + innerPad, ry, half, rowH, mix(vec, 16), 3, mix(vec, 44));
        txt(sx + innerPad + half / 2, ry + rowH / 2, sw < 88 ? 'CU' : 'CUDA', 's');
        rect(sx + innerPad + half + 3, ry, half, rowH, mix(cube, 18), 3, mix(cube, 48));
        txt(sx + innerPad + half + 3 + half / 2, ry + rowH / 2, sw < 88 ? 'TC' : 'Tensor', 's');

        if (showSfu) {
          ry += rowH + rGap;
          rect(sx + innerPad, ry, bw, rowH, mix(dev, 8), 3, mix(dev, 28));
          txt(scx, ry + rowH / 2, sw < 86 ? 'SFU' : 'SFU · LD/ST', 'sub');
        }
      }
    }

    // ==================== COMPACT DIAGRAM (2–3 MACHINE COMPARISON) ====================
    function compactDiagram(H) {
      const left = 2;
      const ty = 2;
      const bottom = H - 2;
      const mid = width / 2;
      const tall = H >= 89;
      const normal = H >= 61;
      const skinny = width < 329;
      const labelStyle = h => (h < 26 ? 's' : 'b');

      const word = (x, y, w, h, name, color, em = false) => {
        rect(x, y, w, h, mix(color, em ? 16 : 8), 4, mix(color, em ? 46 : 28));
        txt(x + w / 2, y + h / 2, name, labelStyle(h));
      };
      const bridge = (x, w, y, label, col = line) => {
        link(x + 3, y, x + w - 3, y, true, col, col === line ? 1.35 : 1.8);
        txt(x + w / 2, y - 10, label, 'sub');
      };

      if (layer === 0) {
        const p = products[product];
        const sep = skinny ? 42 : 56;
        const w = (width - sep - 4) / 2;
        const h = H - 4;
        for (const isHost of [true, false]) {
          const co = isHost ? host : dev;
          const x = isHost ? left : left + w + sep;
          const cx = x + w / 2;
          const label = isHost ? (t(p.cpuShort) + ' × ' + fm(p.ncpu)) : (p.family + ' × ' + (p.ngpuLabel || fm(p.ngpu)));
          const descText = isHost ? hostBottomNote(p, true) : t(p.scaleUpShort);
          rect(x, ty, w, h, mix(co, 7), 6, mix(co, 36));
          if (tall) txt(cx, ty + 11, isHost ? 'Host' : 'Device', 'sub');
          let labelOffset = h * .29;
          if (tall) labelOffset = 28;
          else if (normal) labelOffset = 13;
          txt(cx, ty + labelOffset, label, skinny ? 's' : 'b');
          if (normal) {
            const y0 = ty + (tall ? 41 : 22);
            const y1 = bottom - 20;
            const count = isHost ? p.ncpu : p.ngpu;
            const cols = Math.min(8, count);
            const gap = 3;
            const cw = Math.min(26, (w - 14 - (cols - 1) * gap) / cols);
            const ch = Math.min(28, Math.max(8, y1 - y0));
            for (let i = 0; i < cols; i++) {
              const xx = cx - (cols * (cw + gap) - gap) / 2 + i * (cw + gap);
              const yy = (y0 + y1 - ch) / 2;
              rect(xx, yy, cw, ch, mix(co, 22), 3, mix(co, 54));
            }
          }
          txt(cx, bottom - (normal ? 10 : h * .25), descText, 'sub');
        }
        const isCoherent = p.cpuType === 'arm-coherent';
        bridge(left + w, sep, H / 2 + 5, isCoherent ? 'C2C' : p.hostLink, isCoherent ? mix(dev, 80) : line);
      } else if (layer === 3) {
        const p = products[product];
        if (p.cpuType === 'dual-x86') {
          const gap = 46;
          const w = (width - gap - 4) / 2;
          const dy = normal ? 3 : 2;
          for (let k = 0; k < 2; k++) {
            const x = left + k * (w + gap);
            const cx = x + w / 2;
            const a = normal ? ty + Math.min(21, H * .24) : ty;
            if (normal) txt(cx, (a + ty) / 2, 'CPU ' + k + ' · ' + t(p.cpuShort), 'b');
            const ch = (bottom - a - dy) * .5;
            word(x, a, w, ch, ui('compactRegCache'), host);
            word(x, a + ch + dy, w, ch, ui('compactMcTo')(p.ram), host, true);
          }
          bridge(left + w, gap, H / 2 + 5, p.cpuInter.split(' ')[0]);
        } else {
          const isArm = p.cpuType === 'arm-coherent';
          const gap = isArm ? 66 : 52;
          const lw = Math.round((width - gap - 4) * .58);
          const rw = width - gap - 4 - lw;
          const dy = normal ? 3 : 2;
          const a = normal ? ty + Math.min(21, H * .24) : ty;
          if (normal) txt(left + lw / 2, (a + ty) / 2, t(p.cpuShort), 'b');
          const ch = (bottom - a - dy) * .5;
          word(left, a, lw, ch, isArm ? ui('compactArmCache') : ui('compactX86Cache'), host);
          word(left, a + ch + dy, lw, ch, ui('compactCtrlTo')(p.ram), host, true);
          word(left + lw + gap, ty, rw, bottom - ty, isArm ? ui('gpuUnifiedHead') : ui('gpuPcieShort'), dev, isArm);
          bridge(left + lw, gap, H / 2 + 5, isArm ? 'NVLink-C2C' : 'PCIe 4/5', isArm ? mix(dev, 80) : line);
        }
      } else if (layer === 1) {
        const f = families[family];
        const sku = f.sku[version];
        const isDual = f.dies === 2;
        const top = ty + Math.min(H * .34, 22);
        rect(left, ty, width - 4, bottom - ty, dieSurface, 5, mix(dev, 36));
        txt(mid, (ty + top) / 2, sku.mem + ' · ' + sku.bw, skinny ? 's' : 'b');
        const midY = top + (bottom - top - 4) * .48;
        if (isDual) {
          const bGap = skinny ? 52 : 74;
          const dw = (width - 12 - bGap) / 2;
          word(left + 4, top, dw, midY - top - 2, dw < 95 ? 'Die 0' : 'Compute Die 0', dev);
          word(left + 4 + dw + bGap, top, dw, midY - top - 2, dw < 95 ? 'Die 1' : 'Compute Die 1', dev);
          bridge(left + 4 + dw, bGap, (top + midY) / 2, f.bridgeShort, mix(cube, 82));
        } else {
          word(left + 4, top, width - 12, midY - top - 2, 'L2 ' + t(sku.l2) + ' · ' + sku.sm + ' SM', dev);
        }
        word(left + 4, midY + 2, width - 12, bottom - midY - 4, t(sku.io), host, true);
      } else {
        const specData = coreSpecs[core];
        const hasTmem = core === 'blackwell' || core === 'rubin';
        const infoH = normal ? Math.min(21, H * .26) : 0;
        if (normal) txt(mid, ty + infoH * .45, specData.short + ' · 4 Sub-core · ' + t(specData.tag), 'sub');
        const h = (H - 4 - infoH - 4) / 2;
        const lineOf = (start, items) => {
          const gap = skinny ? 9 : 13;
          const w = (width - 4 - gap * (items.length - 1)) / items.length;
          items.forEach(([label, co, em], i) => {
            const x = left + i * (w + gap);
            word(x, start, w, h, label, co, !!em);
            if (i + 1 < items.length) link(x + w + 2, start + h / 2, x + w + gap - 2, start + h / 2);
          });
        };
        const y = ty + infoH;
        lineOf(y, [['HBM/L2', dev], ['L1/SMEM', vec], ['RF', host], ['CUDA+SFU', vec, true]]);
        let moveLabel = 'TMA';
        if (core === 'volta') moveLabel = 'LDG/STS';
        else if (core === 'ampere') moveLabel = 'cp.async';
        const accLabel = hasTmem ? 'TMEM' : ui('rfAccCompact');
        lineOf(y + h + 4, [['HBM/L2', dev], [moveLabel, vec, core !== 'volta'], ['SMEM', vec], ['Tensor', cube, true], [accLabel, hasTmem ? cube : host, hasTmem]]);
      }
    }

    let lastWidth = 0;
    let lastHeight = 0;

    function render() {
      if (!root.clientWidth) return;
      lastWidth = figure.clientWidth;
      lastHeight = figure.clientHeight;
      body = '';
      width = Math.max(284, lastWidth);
      const tableView = layer === 2 && topic !== 'diagram';
      svg.hidden = tableView;
      svg.style.display = tableView ? 'none' : 'block';
      reference.hidden = !tableView;
      const grid = getComputedStyle(root).getPropertyValue('--grid-view').trim() === '1';
      let h = [overview, singleGpu, internal, hostMemory][layer]();

      if (grid && !tableView && lastWidth && lastHeight) {
        body = '';
        const compact = lastHeight < [144, 159, 194, 138][layer] && document.body.hasAttribute('data-many') && !document.body.hasAttribute('data-focus');
        const minH = [220, 310, 320, 224][layer];
        const fit = compact ? Math.max(1, 280 / lastWidth, 44 / lastHeight) : Math.max(1, 310 / lastWidth, minH / lastHeight);
        width = Math.round(lastWidth * fit);
        h = Math.round(lastHeight * fit);
        let maxFont = 15;
        if (width < 420) maxFont = 12;
        else if (width < 560) maxFont = 13;
        const type = Math.min(maxFont, Math.max(11.5, Math.round(h / (layer === 2 || layer === 1 ? 24 : 17))));
        svg.style.setProperty('--diagram-type', type + 'px');
        svg.style.setProperty('--diagram-small', Math.max(10.5, type - 1.5) + 'px');
        if (compact) compactDiagram(h);
        else [gridSystem, gridGpu, gridCore, gridHost][layer](h);
      }

      svg.setAttribute('viewBox', '0 0 ' + width + ' ' + h);
      svg.setAttribute('height', String(h));
      svg.setAttribute('aria-label', desc);
      svg.innerHTML = body;
      get('[data-meta]').textContent = info;
      get('[data-foot]').textContent = foot;
      renderTerms(tableView, grid);
      renderOfficialFigure();
      if (tableView && grid && reference.offsetHeight) reference.scrollTop = 0;
    }

    function renderOfficialFigure() {
      const A = window.NVAtlas;
      if (!A?.figureForAtlas || !figToggle || !officialSlot) return;
      const figId = A.figureForAtlas({
        layer: layerKey,
        product: products[product],
        family,
        core,
        topic
      });
      activeFigId = figId;
      const hasFig = Boolean(figId && A.getFigure?.(figId));
      const pinned = root.classList.contains('expanded');
      figToggle.hidden = !hasFig || pinned;
      if (hasFig) {
        figToggle.textContent = currentLang === 'en' ? 'Official Fig' : '官方原图';
        figToggle.title = currentLang === 'en' ? 'Open official vendor architecture diagram' : '查看官方高清架构原图';
      }
      const showInline = hasFig && pinned && (layerKey === 'gpu' || layerKey === 'core' || layerKey === 'system');
      officialSlot.hidden = !showInline;
      if (showInline) {
        officialSlot.replaceChildren(A.ui.officialFigure(figId, { showCallouts: true, showSource: true }));
      } else {
        officialSlot.replaceChildren();
      }
    }

    if (figToggle) {
      figToggle.addEventListener('click', () => {
        if (activeFigId) window.NVAtlas?.ui?.openLightbox?.(activeFigId);
      });
    }

    function renderTerms(tableView, grid) {
      const text = tableView ? '' : svg.textContent;
      const found = (window.NV_GLOSSARY || []).filter(item =>
        (!item.layers || item.layers.includes(layerKey)) && item.match.test(text));
      const pinned = root.classList.contains('expanded');
      const show = found.length > 0 && (pinned || termsOpen);
      termsToggle.hidden = found.length === 0 || pinned;
      termsToggle.setAttribute('aria-expanded', String(show));
      termsToggle.textContent = show ? ui('termsHide') : ui('termsShow') + ' ' + found.length;
      terms.hidden = !show;
      if (grid && show && !pinned) svg.style.display = 'none';
      terms.innerHTML = show ? found.map(item => {
        const name = currentLang === 'en' && item.termEn ? item.termEn : item.term;
        return '<div><dt>' + esc(name) + '</dt><dd>' + esc(item[currentLang]) + '</dd></div>';
      }).join('') : '';
    }

    termsToggle.addEventListener('click', () => {
      termsOpen = !termsOpen;
      render();
    });

    function refresh() {
      if (sys) product = Number(sys.value);
      if (spec) {
        const dash = spec.value.lastIndexOf('-');
        family = spec.value.slice(0, dash);
        version = Number(spec.value.slice(dash + 1));
      }
      if (coreMenu) {
        core = coreMenu.value;
        topic = topicMenu.value;
      }
      render();
    }

    const ro = new ResizeObserver(() => {
      if (!root.clientWidth) return;
      const grid = getComputedStyle(root).getPropertyValue('--grid-view').trim() === '1';
      if (figure.clientWidth !== lastWidth || (grid && topic === 'diagram' && lastHeight !== figure.clientHeight)) {
        render();
      }
    });
    ro.observe(figure);
    return { refresh, populateOptions, disconnect: () => ro.disconnect() };
  }

  // ==================== SHARED ACCESSIBLE PICKER ====================
  const picker = document.getElementById('picker');
  const list = document.getElementById('choice-list');
  const pickerHeading = picker.querySelector('.picker-heading');
  let popup = null, highlight = 0, search = '', lastSearch = 0;

  function describeField(field) {
    const selected = field.selectedOptions[0];
    return field.closest('.cpu') ? selected.parentElement.label : selected.textContent;
  }
  function closePicker(restore = false) {
    if (!popup) return;
    const { button } = popup;
    popup = null;
    picker.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-activedescendant');
    if (restore && button.isConnected) button.focus({ preventScroll: true });
  }
  function placePicker() {
    if (!popup) return;
    const rect = popup.button.getBoundingClientRect();
    const pad = 9;
    const width = Math.min(340, innerWidth - 2 * pad);
    const below = innerHeight - rect.bottom - pad;
    const above = rect.top - pad;
    const up = below < Math.min(375, above);
    const room = Math.max(130, Math.min(480, (up ? above : below) - 6, innerHeight - 18));
    picker.style.width = width + 'px';
    picker.style.maxHeight = room + 'px';
    picker.style.left = Math.min(innerWidth - width - pad, Math.max(pad, rect.left)) + 'px';
    picker.style.top = Math.max(pad, up ? rect.top - picker.offsetHeight - 6 : rect.bottom + 6) + 'px';
  }
  function markItem(index, scroll = true) {
    const options = popup.items;
    if (!options.length) return;
    options[highlight]?.classList.remove('highlight');
    highlight = Math.min(options.length - 1, Math.max(0, index));
    const item = options[highlight];
    item.classList.add('highlight');
    popup.button.setAttribute('aria-activedescendant', item.id);
    if (scroll) {
      const y = item.offsetTop - list.offsetTop;
      if (y < list.scrollTop) list.scrollTop = y;
      if (y + item.offsetHeight > list.scrollTop + list.clientHeight) {
        list.scrollTop = y + item.offsetHeight - list.clientHeight;
      }
    }
  }
  function pick(item) {
    const { field } = popup;
    closePicker(true);
    field.value = item.dataset.value;
    field.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function showOptions(field, button) {
    if (popup?.button === button) {
      closePicker();
      return;
    }
    closePicker();
    const options = [...field.options];
    const matches = options.filter(o => o.classList.contains('compatible'));
    const other = options.filter(o => !o.classList.contains('compatible'));
    if (matches.length) other.sort((a, b) => Number(b.selected) - Number(a.selected));
    const label = field.getAttribute('aria-label');
    const machineName = field.closest('.machine').querySelector('.system select').selectedOptions[0].text;
    pickerHeading.textContent = matches.length ? ui('pickerMatched')(machineName, matches.length) : label;
    list.setAttribute('aria-label', label);
    list.replaceChildren();
    const items = [];

    function append(option) {
      const item = document.createElement('div');
      const selected = option.selected;
      const compatible = option.classList.contains('compatible');
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(selected));
      item.classList.toggle('compatible', compatible);
      item.dataset.value = option.value;
      item.id = 'choice-' + items.length;
      const name = document.createElement('span');
      name.textContent = option.text;
      if (field.closest('.cpu')) {
        const detail = document.createElement('small');
        detail.textContent = option.parentElement.label;
        name.append(detail);
      }
      item.append(name);
      const status = document.createElement('span');
      status.className = 'state';
      if (selected) {
        status.textContent = matches.length && !compatible ? ui('pickerCustom') : ui('pickerSelected');
      } else {
        status.textContent = compatible ? ui('pickerMatch') : '';
      }
      item.append(status);
      items.push(item);
      list.append(item);
    }

    matches.forEach(append);
    if (matches.length && other.length) {
      const separator = document.createElement('div');
      separator.className = 'other-options';
      separator.textContent = ui('pickerOther');
      list.append(separator);
    }
    other.forEach(append);
    popup = { field, button, items };
    button.setAttribute('aria-expanded', 'true');
    picker.hidden = false;
    placePicker();
    list.scrollTop = 0;
    highlight = 0;
    search = '';
    markItem(Math.max(0, items.findIndex(item => item.dataset.value === field.value)));
  }

  function initChoice(field) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    button.setAttribute('role', 'combobox');
    button.setAttribute('aria-haspopup', 'listbox');
    button.setAttribute('aria-controls', 'choice-list');
    button.setAttribute('aria-expanded', 'false');
    const content = document.createElement('span');
    button.append(content);
    field.hidden = true;
    field.after(button);

    button.addEventListener('click', () => showOptions(field, button));
    button.addEventListener('keydown', (event) => {
      const k = event.key;
      if (event.ctrlKey || event.metaKey) return;
      if (k === 'Tab') { closePicker(); return; }
      if (k === 'Escape' && popup) {
        event.stopPropagation();
        event.preventDefault();
        closePicker(true);
        return;
      }
      if (!['Enter', ' ', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'].includes(k) && k.length !== 1) return;
      event.preventDefault();
      if (popup?.button !== button) {
        showOptions(field, button);
        if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(k)) return;
      }
      if (k === 'Enter' || k === ' ') {
        pick(popup.items[highlight]);
        return;
      }
      const to = {
        ArrowDown: highlight + 1,
        ArrowUp: highlight - 1,
        Home: 0,
        End: popup.items.length - 1,
        PageDown: highlight + 6,
        PageUp: highlight - 6
      };
      if (k in to) {
        markItem(to[k]);
        return;
      }
      if (performance.now() - lastSearch > 700) search = '';
      search += k.toLowerCase();
      lastSearch = performance.now();
      const index = popup.items.findIndex(el => el.firstChild.textContent.toLowerCase().includes(search));
      if (index >= 0) markItem(index);
    });

    return () => {
      const option = field.selectedOptions[0];
      const text = describeField(field);
      const custom = field.querySelector('option.compatible') && !option.classList.contains('compatible');
      button.classList.toggle('custom', !!custom);
      button.title = field.getAttribute('aria-label') + ' · ' + option.text + (custom ? ui('pickerCustomSuffix') : '');
      button.setAttribute('aria-label', button.title);
      content.textContent = text;
    };
  }

  list.addEventListener('pointermove', (e) => {
    const item = e.target.closest('[role=option]');
    if (item && popup && e.pointerType !== 'touch') markItem(popup.items.indexOf(item), false);
  });
  list.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  list.addEventListener('click', (e) => {
    const item = e.target.closest('[role=option]');
    if (popup && item) pick(item);
  });
  document.addEventListener('pointerdown', (e) => {
    if (popup && !picker.contains(e.target) && !popup.button.contains(e.target)) closePicker();
  });
  document.addEventListener('focusin', (e) => {
    if (popup && !picker.contains(e.target) && e.target !== popup.button) closePicker();
  });
  addEventListener('resize', () => closePicker());
  addEventListener('scroll', (e) => {
    if (!popup || picker.contains(e.target)) return;
    const r = popup.button.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= innerHeight) closePicker();
    else placePicker();
  }, { capture: true, passive: true });

  // ==================== MACHINES, COMPARISON & REVEAL ====================
  const main = document.querySelector('main');
  const template = main.querySelector('.machine').cloneNode(true);
  const machines = [];
  const maxMachines = 3;
  const storageKey = 'nvidia-hardware.machines.v1';
  const addButton = document.getElementById('compare-add');
  const removeButton = document.getElementById('compare-remove');
  const goBack = document.getElementById('back-to-compare');
  const desktop = matchMedia('(min-width:640px) and (min-height:540px)');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');

  const forming = new Map();
  const fieldsByShape = new Map();
  const ease = (x) => {
    const clamped = Math.max(0, Math.min(1, x));
    return clamped * clamped * (3 - 2 * clamped);
  };
  let filterSerial = 0;

  function arrivalMap(index) {
    if (fieldsByShape.has(index)) return fieldsByShape.get(index);
    const map = document.createElement('canvas');
    const w = map.width = 300;
    const h = map.height = 220;
    const ctx = map.getContext('2d');
    const image = ctx.createImageData(w, h);
    const values = new Float32Array(w * h);
    let seed = 9247 + index * 827;
    const random = () => (((seed = Math.imul(1664525, seed) + 1013904223 >>> 0)) / 4294967296);

    for (const [n, amplitude] of [[4, .16], [8, .087], [17, .048], [36, .025], [78, .017], [160, .012]]) {
      const stride = n + 1;
      const lattice = Float32Array.from({ length: stride * stride }, () => random() - .5);
      for (let y = 0; y < h; y++) {
        const v = y * n / h;
        const iy = Math.floor(v);
        const fy = ease(v - iy);
        for (let x = 0; x < w; x++) {
          const u = x * n / w;
          const ix = Math.floor(u);
          const fx = ease(u - ix);
          const i = iy * stride + ix;
          const a = lattice[i] + fx * (lattice[i + 1] - lattice[i]);
          const b = lattice[i + stride] + fx * (lattice[i + stride + 1] - lattice[i + stride]);
          values[y * w + x] += amplitude * (a + fy * (b - a));
        }
      }
    }
    const flip = index % 2;
    const shift = random() * .17;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const v = flip ? 1 - y / h : y / h;
        const i = y * w + x;
        const fold = values[i];
        const px = u + fold * .54;
        const py = v + fold * .38;
        const island = Math.min(
          Math.hypot(px - .19, py - .39 - shift),
          .085 + Math.hypot(px - .49, py - .18),
          .03 + Math.hypot(px - .63, py - .77),
          .065 + Math.hypot(px - .85, py - .32)
        );
        const rim = Math.max(0, 1 - 8 * Math.min(u, 1 - u, v, 1 - v));
        const arrival = .135 + .415 * u + .415 * island + fold + .073 * rim + (random() - .5) * .038;
        values[i] = Math.min(.89, Math.max(.11, arrival));
        image.data[4 * i + 3] = Math.round(255 * (1 - values[i]));
      }
    }
    ctx.putImageData(image, 0, 0);
    const field = { url: map.toDataURL(), at: (u, v) => values[Math.floor(v * h) * w + Math.floor(u * w)] };
    fieldsByShape.set(index, field);
    return field;
  }

  function dissolve(defs, panel, field) {
    const id = 'coalescence-' + (++filterSerial);
    const filter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
    filter.id = id;
    filter.setAttribute('x', '0');
    filter.setAttribute('y', '0');
    filter.setAttribute('width', '100%');
    filter.setAttribute('height', '100%');
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    filter.innerHTML =
      '<feImage preserveAspectRatio="none" href="' + field.url + '"/>' +
      '<feComponentTransfer result="coverage"><feFuncA type="linear" slope="4.6" intercept="-4.6"/></feComponentTransfer>' +
      '<feComposite in="SourceGraphic" in2="coverage" operator="in" result="surface"/>' +
      '<feComposite in="surface" in2="coverage" operator="out" result="rim"/>' +
      '<feFlood flood-color="#9be08a" flood-opacity=".8"/>' +
      '<feComposite in2="rim" operator="in"/>' +
      '<feComposite in2="surface" operator="over"/>';
    defs.append(filter);
    panel.style.filter = 'url(#' + id + ')';
    return filter.querySelector('feFuncA');
  }

  function gather(panel, field, box, duration, delay, subtle) {
    const r = panel.getBoundingClientRect();
    const grains = [];
    const x0 = r.left - box.left;
    const y0 = r.top - box.top;
    const rand = Math.random;
    const count = Math.min(1800, Math.round(r.width * r.height / (subtle ? 620 : 110)));
    const scale = Math.min(1.4, Math.max(.52, Math.min(r.width, r.height) / 355));
    const phase = rand() * 6.28;
    for (let j = 0; j < count; j++) {
      const u = rand();
      const v = rand();
      const t = field.at(u, v);
      const flow = phase + u * 3.2 + v * 4.6 + Math.sin(6 * u - 3 * v) + (rand() - .5) * 1.9;
      const reach = scale * (24 + rand() ** 1.4 * 180) * (subtle ? .25 : 1);
      const radius = .47 + rand() ** 4 * 1.5;
      const depth = rand() ** 6;
      grains.push({
        x: x0 + r.width * u, y: y0 + r.height * v,
        dx: reach * Math.cos(flow), dy: reach * Math.sin(flow),
        arc: (.26 + rand() * .47) * Math.sin(phase + v * 6.4), r: radius, depth,
        alpha: (.52 + .47 * rand()) * (subtle ? .35 : 1), tone: Math.floor(rand() * 4),
        born: t * .27 + rand() * .12 - .115, land: t + .03 + rand() * .07
      });
    }
    return { panel, grains, delay, duration };
  }

  const glints = ['#9be08a', '#6bc49f', '#d4f3da', '#e5f0eb'].map((color) => {
    const c = document.createElement('canvas');
    c.width = c.height = 24;
    const g = c.getContext('2d');
    const shade = g.createRadialGradient(12, 12, 0, 12, 12, 12);
    for (const [stop, a] of [[0, 'ff'], [.22, 'ee'], [.44, '92'], [.73, '28'], [1, '00']]) {
      shade.addColorStop(stop, color + a);
    }
    g.fillStyle = shade;
    g.fillRect(0, 0, 24, 24);
    return c;
  });

  function drift(ctx, grains, time) {
    for (const g of grains) {
      const t = (time - g.born) / (g.land - g.born);
      if (t <= 0 || t >= 1) continue;
      const remain = (1 - t) * (1 - t) * (1 + t);
      const curl = 4 * t * (1 - t) * g.arc * remain;
      const x = g.x + g.dx * remain - g.dy * curl;
      const y = g.y + g.dy * remain + g.dx * curl;
      const blur = 1 + g.depth * 3.8 * remain;
      const size = g.r * blur * 1.78;
      ctx.globalAlpha = g.alpha * ease(t * 3.7) * ease((1 - t) * 4.2) / blur;
      ctx.drawImage(glints[g.tone], x - size, y - size, size * 2, size * 2);
    }
  }

  function settle(node) {
    const state = forming.get(node);
    if (!state) return;
    forming.delete(node);
    cancelAnimationFrame(state.frame);
    state.canvas.remove();
    state.defs.remove();
    for (const panel of node.querySelectorAll('.plate')) {
      panel.style.removeProperty('filter');
      panel.style.removeProperty('--presence');
    }
    node.style.removeProperty('--fork');
    node.style.removeProperty('--link');
    delete node.dataset.reveal;
  }

  function reveal(node, phase) {
    settle(node);
    if (quiet.matches || document.hidden || catalog.open || document.body.hasAttribute('data-focus')) return;
    const subtle = phase === 'change';
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    defs.setAttribute('aria-hidden', 'true');
    defs.setAttribute('width', '0');
    defs.setAttribute('height', '0');
    defs.style.position = 'absolute';
    canvas.className = 'motes';
    canvas.setAttribute('aria-hidden', 'true');
    const state = { canvas, defs, frame: 0 };
    forming.set(node, state);
    node.dataset.reveal = phase;
    let started, parts, previous;

    function paint(now) {
      if (!node.isConnected || node.hidden || quiet.matches || document.hidden || catalog.open) {
        settle(node);
        return;
      }
      if (!parts) {
        const box = node.getBoundingClientRect();
        if (!box.width || !box.height) {
          settle(node);
          return;
        }
        const dpr = Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(2500000 / (box.width * box.height)));
        canvas.width = Math.round(box.width * dpr);
        canvas.height = Math.round(box.height * dpr);
        ctx.scale(dpr, dpr);
        node.append(defs, canvas);
        const step = subtle ? 95 : (desktop.matches ? 420 : 210);
        const duration = subtle ? 520 : (desktop.matches ? 1750 : 1400);
        parts = Array.from(node.querySelectorAll('.plate'), (panel, i) => {
          const field = arrivalMap(i);
          const part = gather(panel, field, box, duration, [0, step, step, 2 * step][i], subtle);
          if (!subtle) part.transfer = dissolve(defs, panel, field);
          return part;
        });
        started = now;
      }
      const elapsed = now - started;
      if (elapsed >= parts[3].delay + parts[3].duration) {
        settle(node);
        return;
      }
      if (previous === undefined || now - previous >= 14) {
        previous = now;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const { panel, transfer, delay, duration, grains } of parts) {
          const t = (elapsed - delay) / duration;
          if (t < 0) continue;
          if (transfer) {
            panel.style.setProperty('--presence', ease(t / .48));
            transfer.setAttribute('intercept', String((t - 1) * 4.6 + .5));
          }
          if (t <= 1) drift(ctx, grains, t);
        }
        if (!subtle) {
          node.style.setProperty('--fork', ease((elapsed - 920) / 460));
          node.style.setProperty('--link', ease((elapsed - 1350) / 460));
        }
      }
      state.frame = requestAnimationFrame(paint);
    }
    state.frame = requestAnimationFrame(paint);
  }

  function settleAll() {
    for (const node of forming.keys()) settle(node);
  }
  quiet.addEventListener('change', settleAll);
  document.addEventListener('visibilitychange', settleAll);
  addEventListener('resize', settleAll);

  let solo = null;

  function syncUrlState() {
    if (!machines.length) return;
    if (window.NVAtlas && !window.NVAtlas._isClassicActive()) return;
    const params = new URLSearchParams(location.search);
    const [sysF, , gpuF, coreF, topicF] = machines[0].fields;
    params.set('m', sysF.value);
    params.set('gpu', gpuF.value);
    params.set('core', coreF.value);
    params.set('topic', topicF.value);
    if (document.body.dataset.focus) params.set('focus', document.body.dataset.focus);
    else params.delete('focus');
    const searchStr = params.toString();
    history.replaceState(null, '', location.pathname + (searchStr ? '?' + searchStr : '') + location.hash);
  }

  function saveAll() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(machines.map(m => m.fields.map(f => f.value))));
    } catch { /* Optional storage. */ }
    syncUrlState();
  }
  function setIfKnown(field, value) {
    if ([...field.options].some(o => o.value === value)) field.value = value;
  }

  function addMachine(saved) {
    if (machines.length === maxMachines) return;
    closePicker();
    const node = machines.length ? template.cloneNode(true) : main.querySelector('.machine');
    if (machines.length) main.append(node);
    const panels = [...node.querySelectorAll('.plate')];
    node.addEventListener('pointerdown', () => settle(node), { capture: true });
    node.addEventListener('focusin', () => settle(node));
    const views = panels.map((panel) => {
      panel.append(document.getElementById('diagram').content.cloneNode(true));
      panel.querySelector('.atl-head').append(document.getElementById('zoom').content.cloneNode(true));
      panel.querySelector('.zoom').addEventListener('click', () => {
        enlarge(panel.classList.contains('expanded') ? null : panel);
      });
      return mount(panel);
    });
    const fields = [...node.querySelectorAll('select')];
    const [system, cpu, gpu, core] = fields;
    const choices = fields.map(initChoice);

    const preferred = preferredSequence.find(id => !machines.some(m => Number(m.fields[0].value) === id));
    system.value = String(preferred !== undefined ? preferred : defaultProductIndex);
    if (saved) setIfKnown(system, saved[0]);

    function sync(link) {
      const p = products[Number(system.value)];
      const compatible = [
        [cpu, opt => opt.value === system.value],
        [gpu, opt => opt.value.startsWith(p.family + '-')],
        [core, opt => p.coreCompat.includes(opt.value)]
      ];
      for (const [field, test] of compatible) {
        for (const o of field.options) o.classList.toggle('compatible', test(o));
        if (link) {
          const match = [...field.options].find(test);
          if (match) field.value = match.value;
        }
      }
    }
    const machine = { node, panels, views, fields, choices, sync };
    applyMachineChrome(node, machines.length);
    sync(true);
    if (saved) fields.slice(1).forEach((field, i) => setIfKnown(field, saved[i + 1]));

    function update(changed) {
      if (changed && changed !== system) {
        choices[fields.indexOf(changed)]();
        const panelIdx = panels.indexOf(changed.closest('.plate'));
        views[panelIdx].refresh();
        if (changed === gpu && views[3]) views[3].refresh();
      } else {
        choices.forEach(draw => draw());
        node.setAttribute('aria-label', system.selectedOptions[0].text);
        views.forEach(v => v.refresh());
      }
    }

    for (const field of fields) {
      field.addEventListener('change', () => {
        if (field === system) sync(true);
        update(field);
        saveAll();
        if (field === system) reveal(node, 'change');
      });
    }
    node.querySelector('.discard').addEventListener('click', () => removeMachine(machine));
    node.querySelector('.isolate').addEventListener('click', () => isolate(machine));
    machines.push(machine);
    update();
    reveal(node, 'enter');
  }

  onCatalogSelect = (productIndex) => {
    const target = solo || machines[0];
    if (!target) return;
    const sysField = target.fields[0];
    sysField.value = String(productIndex);
    sysField.dispatchEvent(new Event('change', { bubbles: true }));
  };
  window.__nvCurrentProduct = () => {
    const target = solo || machines[0];
    return target ? Number(target.fields[0].value) : defaultProductIndex;
  };

  function applyMachineChrome(node, index) {
    node.querySelector('.isolate').textContent = ui('isolate');
    const discard = node.querySelector('.discard');
    discard.title = ui('discard');
    discard.setAttribute('aria-label', ui('discardNth')(index + 1));

    const sysPlate = node.querySelector('.plate.system');
    sysPlate.querySelector('h2').textContent = ui('plateSystemTitle');
    sysPlate.querySelector('.field > span').textContent = ui('plateSystemField');
    sysPlate.querySelector('select').setAttribute('aria-label', ui('plateSystemAria'));

    const cpuPlate = node.querySelector('.plate.cpu');
    cpuPlate.querySelector('h2').textContent = ui('plateCpuTitle');
    cpuPlate.querySelector('.field > span').textContent = ui('plateCpuField');
    cpuPlate.querySelector('select').setAttribute('aria-label', ui('plateCpuAria'));

    const gpuPlate = node.querySelector('.plate.gpu');
    gpuPlate.querySelector('h2').textContent = ui('plateGpuTitle');
    gpuPlate.querySelector('.field > span').textContent = ui('plateGpuField');
    gpuPlate.querySelector('select').setAttribute('aria-label', ui('plateGpuAria'));

    const corePlate = node.querySelector('.plate.core');
    const coreH2 = corePlate.querySelector('h2');
    coreH2.replaceChildren(document.createTextNode(ui('plateCoreTitle')));
    const coreSub = document.createElement('span');
    coreSub.textContent = ui('plateCoreSub');
    coreH2.append(coreSub);
    const coreFieldSpans = corePlate.querySelectorAll('.field > span');
    coreFieldSpans[0].textContent = ui('plateCoreArchField');
    coreFieldSpans[1].textContent = ui('plateCoreTopicField');
    corePlate.querySelector('[data-core]').setAttribute('aria-label', ui('plateCoreArchAria'));
    corePlate.querySelector('[data-topic]').setAttribute('aria-label', ui('plateCoreTopicAria'));

    node.querySelector('.host-branch').title = ui('branchHost');
    node.querySelector('.device-branch').title = ui('branchDevice');
    node.querySelector('.die-branch').title = ui('branchDie');
  }

  function updateZoomButton(panel, active) {
    const toggle = panel.querySelector('.zoom');
    if (!toggle) return;
    const h2 = panel.querySelector('h2');
    const title = h2.firstChild ? h2.firstChild.textContent.trim() : h2.textContent.trim();
    toggle.title = active ? ui('zoomOverviewTitle') : ui('zoomExpandTitle')(title);
    toggle.setAttribute('aria-label', toggle.title);
    toggle.setAttribute('aria-expanded', String(active));
    toggle.querySelector('span').textContent = active ? ui('zoomOverview') : ui('zoomExpand');
  }

  function refreshLayout() {
    const count = machines.length;
    document.body.dataset.count = String(count);
    document.body.toggleAttribute('data-solo', !!solo);
    document.body.toggleAttribute('data-many', !solo && count > 1);
    main.style.setProperty('--rows', solo ? 1 : count);
    document.getElementById('compare-count').textContent = count + ' / ' + maxMachines;
    addButton.disabled = count === maxMachines;
    removeButton.disabled = count <= 1;
    goBack.hidden = !solo;
    machines.forEach(({ node, panels, fields }, i) => {
      const suffix = i ? '-' + (i + 1) : '';
      node.hidden = !!solo && solo.node !== node;
      node.querySelector('.row-index').textContent = '0' + (i + 1);
      node.querySelector('.discard').setAttribute('aria-label', ui('discardNth')(i + 1));
      for (const panel of panels) {
        const id = panel.id.split('-')[0] + suffix;
        panel.id = id;
        panel.querySelector('h2').id = id + '-title';
        panel.setAttribute('aria-labelledby', id + '-title');
      }
      fields.forEach((field) => {
        field.id = field.id.replace(/-\d+$/, '') + suffix;
      });
    });
    enlarge(null);
  }

  function isolate(machine) {
    settleAll();
    solo = machine;
    refreshLayout();
    if (machine) {
      reveal(machine.node, 'enter');
      goBack.focus({ preventScroll: true });
    }
  }

  function removeMachine(machine) {
    if (machines.length === 1 || !machine) return;
    settleAll();
    closePicker();
    machine.views.forEach(v => v.disconnect());
    machine.node.remove();
    machines.splice(machines.indexOf(machine), 1);
    if (solo === machine) solo = null;
    refreshLayout();
    saveAll();
  }

  function enlarge(section) {
    if (section) settleAll();
    closePicker();
    if (section) document.body.dataset.focus = section.id;
    else delete document.body.dataset.focus;
    for (const { panels, node, views } of machines) {
      node.classList.toggle('has-expanded', !!section && node.contains(section));
      panels.forEach((panel, i) => {
        const active = section === panel;
        panel.classList.toggle('expanded', active);
        updateZoomButton(panel, active);
        if (!section || active) views[i].refresh();
      });
    }
    window.scrollTo(0, 0);
    if (machines.length) syncUrlState();
  }

  addButton.addEventListener('click', () => {
    settleAll();
    addMachine();
    refreshLayout();
    saveAll();
    if (!desktop.matches) machines.at(-1).node.scrollIntoView({ block: 'start' });
  });
  removeButton.addEventListener('click', () => removeMachine(machines.at(-1)));
  goBack.addEventListener('click', () => isolate(null));

  const fullscreen = document.getElementById('full');
  function updateFullscreenLabel() {
    if (!fullscreen) return;
    const label = document.fullscreenElement ? ui('fullscreenExit') : ui('fullscreenEnter');
    fullscreen.querySelector('span').textContent = label;
    fullscreen.title = label;
    fullscreen.setAttribute('aria-label', label);
    fullscreen.setAttribute('aria-pressed', String(!!document.fullscreenElement));
  }
  if (document.fullscreenEnabled) {
    fullscreen.hidden = false;
    fullscreen.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        fullscreen.hidden = true;
      }
    });
    document.addEventListener('fullscreenchange', updateFullscreenLabel);
  }

  const langBtn = document.getElementById('lang-toggle');
  const anchors = [...document.querySelectorAll('nav#atlas-nav a')];

  function applyStaticChrome() {
    document.documentElement.lang = ui('htmlLang');
    document.documentElement.dataset.lang = currentLang;
    document.title = ui('pageTitle');
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.content = ui('metaDescription');

    document.querySelector('header h1').innerHTML = ui('h1Html');
    document.querySelector('header > span').textContent = ui('headerSub');
    document.querySelector('.toolbar').setAttribute('aria-label', ui('toolbarLabel'));
    goBack.querySelector('span').textContent = ui('backToCompare');
    document.querySelector('.compare-control').setAttribute('aria-label', ui('compareGroupLabel'));
    document.querySelector('.compare-label span').textContent = ui('compareLabel');
    removeButton.title = ui('compareRemove');
    removeButton.setAttribute('aria-label', ui('compareRemove'));
    document.getElementById('compare-count').setAttribute('aria-label', ui('compareCountLabel'));
    addButton.title = ui('compareAdd');
    addButton.setAttribute('aria-label', ui('compareAdd'));

    const catalogOpen = document.getElementById('catalog-open');
    catalogOpen.title = ui('catalogBtn');
    catalogOpen.setAttribute('aria-label', ui('catalogBtn'));
    catalogOpen.querySelector('span').textContent = ui('catalogBtn');

    langBtn.querySelector('span').textContent = ui('langBtnText');
    langBtn.title = ui('langBtnLabel');
    langBtn.setAttribute('aria-label', ui('langBtnLabel'));

    themeBtn.querySelector('span.to-light').textContent = ui('themeLight');
    themeBtn.querySelector('span.to-dark').textContent = ui('themeDark');
    applyScheme(getStoredScheme());

    const motionBtn = document.getElementById('motion');
    motionBtn.setAttribute('aria-label', ui('motionLabel'));
    motionBtn.querySelector('span').textContent = ui('motionText');

    updateFullscreenLabel();

    const navEl = document.querySelector('nav#atlas-nav');
    navEl.setAttribute('aria-label', ui('navLabel'));
    const navTexts = ui('navItems');
    anchors.forEach((a, i) => {
      if (navTexts[i]) a.textContent = navTexts[i];
    });

    document.getElementById('catalog-title').textContent = ui('catalogTitle');
    document.getElementById('catalog-close').setAttribute('aria-label', ui('catalogClose'));
    catalog.querySelector('.catalog-scroll').setAttribute('aria-label', ui('catalogRegion'));
    const ths = catalog.querySelectorAll('thead th');
    const hdrs = ui('catalogHeaders');
    ths.forEach((th, i) => {
      if (hdrs[i]) th.textContent = hdrs[i];
    });
    catalog.querySelector('p').textContent = ui('catalogFoot');
    renderCatalogRows();

    const footerLink = document.querySelector('footer a[data-top]');
    if (footerLink) footerLink.textContent = ui('backToTop');
    document.querySelectorAll('.sister-atlas, .sister-foot').forEach((el) => {
      el.textContent = ui('sisterAtlasText');
      el.href = ui('sisterAtlasUrl');
    });
  }

  function setLanguage(nextLang, { persist = false, syncUrl = false } = {}) {
    currentLang = nextLang === 'en' ? 'en' : 'zh';
    if (persist) {
      try { localStorage.setItem(langKey, currentLang); } catch { /* Optional storage. */ }
    }
    if (syncUrl) {
      const params = new URLSearchParams(location.search);
      if (params.has('lang') || (window.NVAtlas && !window.NVAtlas._isClassicActive())) {
        params.set('lang', currentLang);
        const searchStr = params.toString();
        history.replaceState(null, '', location.pathname + (searchStr ? '?' + searchStr : '') + location.hash);
      }
    }
    closePicker();
    applyStaticChrome();
    machines.forEach((machine, i) => {
      applyMachineChrome(machine.node, i);
      machine.views.forEach(v => v.populateOptions());
      machine.sync(false);
      machine.choices.forEach(draw => draw());
      machine.node.setAttribute('aria-label', machine.fields[0].selectedOptions[0].text);
      machine.panels.forEach((panel, idx) => {
        updateZoomButton(panel, panel.classList.contains('expanded'));
        if (!document.body.dataset.focus || panel.classList.contains('expanded')) {
          machine.views[idx].refresh();
        }
      });
    });
    window.NVAtlas?._onClassicLangChange?.(currentLang);
  }

  langBtn.addEventListener('click', () => {
    setLanguage(currentLang === 'zh' ? 'en' : 'zh', { persist: true, syncUrl: true });
  });
  window.addEventListener('storage', (event) => {
    if (event.key === langKey) {
      const stored = getStoredLang();
      if (stored && stored !== currentLang) setLanguage(stored);
    }
  });

  let savedMachines;
  try {
    savedMachines = JSON.parse(localStorage.getItem(storageKey));
  } catch { /* Default to GB200 NVL72. */ }
  const bootParams = new URLSearchParams(location.search);
  const urlM = bootParams.get('m');
  const urlGpu = bootParams.get('gpu');
  const urlCore = bootParams.get('core');
  const urlTopic = bootParams.get('topic');
  const urlFocus = bootParams.get('focus');
  const hasUrlState = !!(urlM || urlGpu || urlCore || urlTopic);

  applyStaticChrome();
  if (hasUrlState) {
    const baseIdx = urlM !== null && /^\d+$/.test(urlM) && products[Number(urlM)] ? urlM : String(defaultProductIndex);
    addMachine([baseIdx, baseIdx, urlGpu || '', urlCore || '', urlTopic || '']);
  } else if (Array.isArray(savedMachines)) {
    savedMachines.filter(Array.isArray).slice(0, maxMachines).forEach(addMachine);
  }
  if (!machines.length) addMachine();
  refreshLayout();
  if (urlFocus) {
    const focusPanel = document.getElementById(urlFocus);
    if (focusPanel && focusPanel.classList.contains('plate')) enlarge(focusPanel);
  }

  desktop.addEventListener('change', () => enlarge(null));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || catalog.open) return;
    if (popup) {
      closePicker(true);
      return;
    }
    if (document.body.dataset.focus) {
      const btn = document.querySelector('.expanded .zoom');
      enlarge(null);
      btn.focus({ preventScroll: true });
    } else if (solo) {
      const btn = solo.node.querySelector('.isolate');
      isolate(null);
      btn.focus({ preventScroll: true });
    }
  });

  function markSection() {
    let active = 0;
    const current = solo || machines.filter(m => m.node.getBoundingClientRect().top <= 135).at(-1) || machines[0];
    const sections = current.panels;
    sections.forEach((el, i) => {
      if (el.getBoundingClientRect().top <= 120) active = i;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      active = sections.length - 1;
    }
    anchors.forEach((a, i) => {
      a.href = '#' + sections[i].id;
      if (i === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', markSection, { passive: true });
  addEventListener('resize', markSection);
  markSection();

  window.NVAtlas?._bindClassicAtlas?.({
    getLang: () => currentLang,
    setLang: (lang, opts) => setLanguage(lang, opts),
    getHardwareData: () => ({ products, families, coreSpecs }),
    clearFocus: () => {
      if (document.body.dataset.focus) enlarge(null);
    },
    onShow: () => {
      machines.forEach((m) => m.views.forEach((v) => v.refresh()));
      markSection();
    },
    applyAtlasParams: ({ m, gpu, core, topic, focus } = {}) => {
      const target = solo || machines[0];
      if (!target) return;
      const [sysF, , gpuF, coreF, topicF] = target.fields;
      if (m !== undefined && m !== null && products[Number(m)]) {
        sysF.value = String(m);
        sysF.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (gpu) {
        setIfKnown(gpuF, String(gpu));
        gpuF.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (core) {
        setIfKnown(coreF, String(core));
        coreF.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (topic) {
        setIfKnown(topicF, String(topic));
        topicF.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (focus) {
        const panel = document.getElementById(String(focus));
        if (panel && panel.classList.contains('plate')) enlarge(panel);
      }
    }
  });
})();
