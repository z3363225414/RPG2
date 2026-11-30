# EP09 · 拆开一张 RPG 地图（《我的世界小游戏起源》第九期）

一张原创 RPG 冒险地图《灰烬王冠》的第一人称实况通关，每个环节实时切换「**图纸模式**」掀开地板，直视地下三色命令方块阵列与红石导线，逐条拆解背后的原版机制、**Java 26.3** 真实命令与引入版本。

- **分辨率 / 帧率**：`1920×1080` · 精确 `120 fps`（`120/1` CFR，共 `41,113` 帧，总长 `5:42.61`）
- **配音**：`Qwen3-TTS-12Hz-1.7B-Base` 零样本克隆播音员参考音（65 句，每句 ≥ 4 遍 + SenseVoice / `encheck.py` 质检，零变速）
- **混音**：说话时背景音乐低于人声 `19.6 dB`（≥ 18 dB），集成响度 `-15.1 LUFS`
- **命令校验**：27 条 Minecraft Wiki 查证事实（[`ep09-rpgcraft/facts.md`](ep09-rpgcraft/facts.md)），29 条画面命令通过 Java 26.3 命令树校验（`29/29`）
- **自检门禁**：交付前自检清单 **S1–S13** 全部实测通过（详见 [`ep09-rpgcraft/PROGRESS.md`](ep09-rpgcraft/PROGRESS.md)）

---

## 成片与封面（全部位于 `ep09-rpgcraft/out/`）

为满足 GitHub 单文件 < 100 MiB 限制并保持 1080p 120 帧高码率（`13.1–25.9 Mbps`），全片按 11 个场景切分为 **11 段无损音轨接缝成片**（每段均 ≤ 85 MiB），每段均配有同名 `.srt` 字幕：

| 段号 | 场景 | 拆解主题 | 时间段 | 时长 | 帧数 | 平均码率 | 大小 | 文件 |
|---:|---|---|---|---:|---:|---:|---:|---|
| 1 | `open` | 开场总览 · 灰烬王冠 | 0:00.00–0:26.42 | 26.42s | 3,170 | 23.9 Mbps | 75.42 MiB | `ep09-rpgcraft-1080p120-第1段.mp4` |
| 2 | `adventure` | 冒险模式与 `can_break` 组件 | 0:26.42–0:57.66 | 31.24s | 3,749 | 21.0 Mbps | 78.14 MiB | `ep09-rpgcraft-1080p120-第2段.mp4` |
| 3 | `npc` | 铁匠 NPC · `interaction` 与 `/dialog` | 0:57.66–1:46.78 | 49.12s | 5,895 | 13.1 Mbps | 76.72 MiB | `ep09-rpgcraft-1080p120-第3段.mp4` |
| 4 | `quest` | 记分板任务与状态机 | 1:46.78–2:12.25 | 25.47s | 3,056 | 24.0 Mbps | 72.95 MiB | `ep09-rpgcraft-1080p120-第4段.mp4` |
| 5 | `weapon` | 1.20.5 物品数据组件自定义武器 | 2:12.25–2:40.05 | 27.80s | 3,336 | 22.4 Mbps | 74.14 MiB | `ep09-rpgcraft-1080p120-第5段.mp4` |
| 6 | `trap` | 地牢机关、目标选择器与屏障方块 | 2:40.05–3:10.75 | 30.70s | 3,684 | 21.5 Mbps | 78.65 MiB | `ep09-rpgcraft-1080p120-第6段.mp4` |
| 7 | `loot` | 战利品表与锁箱组件 | 3:10.75–3:40.24 | 29.49s | 3,539 | 21.2 Mbps | 74.53 MiB | `ep09-rpgcraft-1080p120-第7段.mp4` |
| 8 | `loop` | 三色命令方块、数据包与 `minecraft:tick` | 3:40.24–4:14.33 | 34.09s | 4,091 | 19.0 Mbps | 77.30 MiB | `ep09-rpgcraft-1080p120-第8段.mp4` |
| 9 | `boss1` | Boss 一阶段 · `/bossbar` 与 `/execute store` | 4:14.33–4:47.06 | 32.72s | 3,927 | 19.9 Mbps | 77.70 MiB | `ep09-rpgcraft-1080p120-第9段.mp4` |
| 10 | `boss2` | Boss 二阶段 · `block_display` 法阵与 `/damage` | 4:47.06–5:19.79 | 32.73s | 3,928 | 20.2 Mbps | 78.66 MiB | `ep09-rpgcraft-1080p120-第10段.mp4` |
| 11 | `ending` | 尾声总结与全图图纸收尾 | 5:19.79–5:42.61 | 22.81s | 2,738 | 25.9 Mbps | 72.16 MiB | `ep09-rpgcraft-1080p120-第11段.mp4` |

### 配套文件

- **横版封面（16:9）**：[`ep09-rpgcraft/out/cover.png`](ep09-rpgcraft/out/cover.png)（`1920×1080`，2.20 MiB）
- **4:3 封面**：[`ep09-rpgcraft/out/cover-4x3.png`](ep09-rpgcraft/out/cover-4x3.png)（`1440×1080`，1.29 MiB）
- **整条字幕**：[`ep09-rpgcraft/out/ep09-rpgcraft-1080p120-完整.srt`](ep09-rpgcraft/out/ep09-rpgcraft-1080p120-完整.srt)（含每段独立 `.srt`）
- **一键无损拼接助手**：
  - Windows：双击 [`ep09-rpgcraft/out/合并成整条.bat`](ep09-rpgcraft/out/合并成整条.bat)
  - macOS / Linux：运行 [`ep09-rpgcraft/out/合并成整条.command`](ep09-rpgcraft/out/合并成整条.command)

> 所有分段音轨均由母带 `ep09-rpgcraft/assets/audio/mix.m4a` 在 AAC 帧边界无损拷贝切分，直接 `ffmpeg -f concat -c copy` 合并后 10 处接缝音频偏移均为 **`+0 ms`**。如需精确恒定 `120/1` 容器帧率，可运行 `tools/render_ep09_win.py --skip-render`（经 90 kHz MPEG-TS 中间流拼接并混入母带 `mix.m4a`）。

---

## 目录说明

- `ep09-rpgcraft/src/`：Three.js 3D 地图（`rpgmap.js`）、图纸特效（`blueprint.js`）、原版 UI（`mcui.js`）、命令高亮（`cmdfmt.js`）、9 个关卡脚本（`levels/`）与场景总控（`scenes/rpg.js`）
- `ep09-rpgcraft/data/`：真实逐字时间轴（`timeline.json` / `timeline.js`）、62 个音效触发点（`cues.json`）、65 句克隆旁白 FLAC（`tts/`）
- `ep09-rpgcraft/assets/`：母带混音 `audio/mix.m4a`、子集化中英像素/衬线字体 `fonts/*.woff2`、播音员参考音 `voice/narrator_ref.wav`
- `tools/`：配音、质检、混音、渲染、无缝分章与 S1–S13 自动验证脚本（`verify_s1_s13.py`）
