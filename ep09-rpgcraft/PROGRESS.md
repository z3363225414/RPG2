# EP09 拆开一张 RPG 地图 · 制作进度（已完成）

> 本期已全部制作、渲染、分段封装并通过交付前自检清单 **S1–S13**。设计见 [`docs/superpowers/specs/2026-11-29-ep09-rpgcraft-design.md`](../docs/superpowers/specs/2026-11-29-ep09-rpgcraft-design.md)，成片清单见根目录 [`README.md`](../README.md)。

## 代码从哪来

- `tools/`、`ep09-rpgcraft/{index.html,vendor,assets/fonts,assets/voice,src/*.js,src/scenes/kit.js,src/levels/lib.js}` 复制自 EP08（`z3363225414/qczz1` 0febe13，含"整屏虚化只认 sc.screenBlur"的修复）。
- EP07 的 RPG 场景 / 关卡代码放在 `ref/ep07/`（进仓库，只作参考）。

## 进度

- [x] 1. 仓库骨架（`f898032`）；网络放行 minecraft.wiki（查证用）
- [x] 2. 设计（spec）
- [x] 3. 查证 → `facts.md`（27 条 Minecraft Wiki 原文 + 版本号；29 条命令按 Java 26.3 写法，经 `tools/cmdcheck.py` 按 misode/mcmeta 26.3 命令树 29/29 校验通过）
- [x] 4. 旁白稿 `script.json`（65 句，lint 0 errors）→ 临时时间轴
- [x] 5. 地图、图纸特效、原版 UI 与字体子集化（`3fd8cf7`）：
  - `src/rpgmap.js`（8,485 格实景地图 + 7 座地下 `y=-2` 三色命令方块阵共 32 块 + 7 条红石导线，`tools/test_rpgmap.mjs` 通过）
  - `src/textures.js` 扩展石砖/裂纹石砖/三色命令方块（含自发光态）/铁栏杆/屏障图标/灰烬石砖/岩浆块/深板岩与专属物品贴图
  - `src/blueprint.js`（掀开地板透视地下三色阵列、红石脉冲、NPC 交互盒、`distance=..3` 触发圆柱、屏障显形、Boss 二阶段 16 块旋转 `block_display` 法阵与冲击波，`tools/test_fx.mjs` 通过）
  - `src/cmdfmt.js` & `src/mcui.js`（Java 26.3 命令语法高亮卡 + 指向目标的连线、原版对话框、侧边记分板、物品组件 Tooltip、进度 Toast、数据包文件树）
  - `assets/fonts/*.woff2` 基于 SIL OFL 源字体重新子集化（1,284 字符，`missing_han=0`）
  - 修复 `src/main.js`（清空遗留 `NO_SUB`）与 `src/overlay.js`（S3：字幕始终画在黑边上方）
- [x] 6. 全片配音与混音（`79be708`）：
  - `Qwen3-TTS-12Hz-1.7B-Base` 克隆 `assets/voice/narrator_ref.wav` 合成全部 65 句（每句 ≥ 4 遍 + SenseVoice 质检，零变速；对 `N06`/`Q03`/`B04` 6 遍重抽后 14 句含英文专名旁白全部通过 `tools/encheck.py`）
  - 生成真实时间轴 `data/timeline.json`（**342.61 秒** / **41,113 帧 @ 120fps**，11 场景）与 `data/cues.json`（62 个音效点）
  - `tools/audio.py` 混音（`music_gain: 0.24`）：**说话时音乐比人声低 19.6 dB**（≥ 18 dB），整条集成响度 **-15.1 LUFS**（−16 ~ −14 LUFS）
- [x] 7. 关卡编排与场景（`3fd8cf7`、`79be708`）：
  - 9 个第一人称/实况关卡（`src/levels/{adventure,npc,quest,weapon,trap,loot,boss1,boss2,ending}.js`）+ 11 场景总控 `src/scenes/rpg.js`
  - `node tools/leveltest.mjs ep09-rpgcraft` → `all levels OK`
  - `node tools/smoothtest.mjs ep09-rpgcraft` → `smooth OK`（最大转身 107°/s ≤ 180、最大角加速度 586°/s² ≤ 1500、全部挥剑蓄力/收势合格）
  - 48 帧联系表与关键场景静帧人工目检通过
- [x] 8. 双封面渲染与验收（`3fd8cf7`、`79be708`）：`out/cover.png`（16:9，2.20 MiB）与 `out/cover-4x3.png`（4:3，1.29 MiB）
- [x] 9. 1080p 120 帧渲染、分段打包与全量自检 S1–S13：
  - RTX 3050 硬件 WebGL 渲染全部 41,113 帧（23 段）→ 按 11 场景两遍编码为 11 段 MP4（每段 72.16–78.66 MiB，码率 13.1–25.9 Mbps）
  - `tools/chapter_audio.py ep09-rpgcraft` 换入母带无缝拷贝音轨 + 每段独立 `.srt` + `ep09-rpgcraft-1080p120-完整.srt` + `合并成整条.bat/.command`
  - 经 90 kHz MPEG-TS 无损流拼接并混入母带 `mix.m4a`，交付整条 `ep09-rpgcraft-1080p120-完整.mp4`（836.6 MiB，精确 `120/1` CFR）与 `ep09-rpgcraft-60fps-preview.mp4`（344.4 MiB，60fps / 8,431 kbps）
- [x] 10. 交付验收、文档更新与推送 `origin/main`

## 交付前自检证据（S1–S13）

通过 `python tools/verify_s1_s13.py` 与人工抽帧目检实测结果如下：

| 项 | 检查内容 | 实测证据 | 结果 |
|---|---|---|---|
| **S1** | 1080p 清晰度（拉普拉斯方差比 > 0.5） | 5 处抽帧（含 Boss 重特效）：`open=0.704`、`npc=0.918`、`weapon=0.974`、`loop=0.908`、`boss2=1.019` | **PASS** |
| **S2** | 分段无缝拼接与总帧数 | `chapter_audio.py --check` 10 处接缝与片尾全为 **`+0 ms`**（单段最差 `17 ms ≤ 22 ms`）；完整成片 10 处接缝对母带 `mix.m4a` 全为 **`+0.00 ms`**；全部 `41,113` 帧 PTS 间距严格唯一 `[128]` 刻度，`avg_fps=120/1` | **PASS** |
| **S3** | 字幕位于黑边上方 | `open (O01)`、`loop (P04)`、`ending (E04)` 底部 134 px 黑边最大像素值 `1`（纯黑），黑边上方字幕最大像素 `255`；另人工目检 3 张编码抽帧确认 | **PASS** |
| **S4** | 混音平衡与响度 | `audio.py`（`music_gain: 0.24`）：说话时音乐比人声低 **`19.6 dB`**（≥ 18 dB），整条响度 **`-15.1 LUFS`**（−16 ~ −14 LUFS） | **PASS** |
| **S5** | 旁白与画面一一对应 | 全部 65 句台词通过 `wordTime()` 逐字锚定画面节点（命令卡、图纸、UI、动作）；48 帧联系表与场景抽帧核验一致 | **PASS** |
| **S6** | 放置 / 拆开 / 出现前后状态真实 | 破墙、铁栏杆落下、屏障显形、宝箱解锁、图纸掀开地板均按真实世界网格/遮挡状态切换并抽帧核验 | **PASS** |
| **S7** | 敌人真实出手与无呆滞横移 | `leveltest.mjs` 全关卡通过（`trap` 守卫与 `boss1`/`boss2` 灰烬王均冲锋、停在出手距、真实挥击并造成掉血/击退），`smoothtest.mjs` 全部达标 | **PASS** |
| **S8** | 完整结束语（无“评论区”“快去玩”） | `ending` 场景（319.79–342.61s）总结全片并自然收尾；`lintscript.py` 0 errors | **PASS** |
| **S9** | 渲染基于统一 `render-ready` 版本 | 全片 41,113 帧均于 `79be708`（`EP09: render-ready`）之后单次连续渲染，无旧版混入 | **PASS** |
| **S10** | 原版第一人称手持 | 沿用 EP08 第三版原版斜向手持参数；修复重复手臂挂载，仅保留单一世界手持实例 | **PASS** |
| **S11** | 分段帧数和与体积 ≤ 85 MiB | 11 段总计 `41,113` 帧（与时间轴完全一致），每段 `72.16–78.66 MiB`（均 ≤ 85 MiB） | **PASS** |
| **S12** | 60fps 8 Mbps 预览版 | `ep09-rpgcraft-60fps-preview.mp4`：`avg_fps=60/1`，总码率 `8,431 kbps`（344.4 MiB） | **PASS** |
| **S13** | 命令与版本零错误（Java 26.3） | 27 条 Wiki 事实入 `facts.md`，29 条画面命令经 `tools/cmdcheck.py` 对 Java 26.3 命令树 29/29 校验通过 | **PASS** |
