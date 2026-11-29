# rpg2 仓库：我的世界小游戏起源 EP09《拆开一张 RPG 地图》

这个仓库只放第九期。新会话打开后**先读**：

1. `ep09-rpgcraft/PROGRESS.md`：做到哪一步、下一步做什么、断了怎么接（**以它为准**）
2. `FEEDBACK.md`：用户每次的要求、避雷清单（第一节表格必读；**EP09 的要求和"交付前自检清单"在最后**）
3. `docs/superpowers/specs/2026-11-29-ep09-rpgcraft-design.md`（设计）、`docs/superpowers/plans/2026-11-29-ep09-rpgcraft.md`（计划）
4. `README.md`：成品在哪（`ep09-rpgcraft/out/`）

## 用户的硬性要求（EP09，2026-11-29）

- 题材：**我的世界 RPG**，**不要讲得笼统，要比较细的内容**；搭配**高质量特效、高帧率（120）、高画质（1080p，原图清晰）**。
- **按 EP07（rpgsc）/ EP08（qczz1）同样的要求**：史实 / 规则查证（`facts.md` 出处 + 置信度，查不实的不讲）；旁白只用调好的那套（Qwen3-TTS Base 克隆 `narrator_ref.wav`，每句 4 遍挑最好，lint、encheck，**绝不变速**）；多会话配音和渲染；每一步提交推送；不推广服务器 / 地图。
- 成品只放 `ep09-rpgcraft/out/`：分段成片（每段 ≤ 90 MB）+ 两张封面 + 每段字幕 + 整条字幕 + `合并成整条.bat/.command`（音轨无缝，`tools/chapter_audio.py`）。
- **做完先按 FEEDBACK 最后的"交付前自检清单"逐条自检（EP07 / EP08 出过的问题），没问题才把成片存进仓库、再发预览**。
- 额度用完前推送；定时任务自动续做（全部完成后删掉）；用户授权自主决定，不用再问。

## 工作习惯

- 每做完一小步：更新 `ep09-rpgcraft/PROGRESS.md` → commit → `git push origin main`。
- 用户提了新要求：先记进 `FEEDBACK.md`（新开一节），再改。
- **渲染期间不要往 main 推改画面的东西**（渲染会话推段前会 pull）。
- 模型放 `models/`（不进仓库）。引擎来自 EP08（`z3363225414/qczz1`，提交 0febe13），RPG 特效参考 EP07（`.superpowers/ref-ep07/`，不进仓库）。前几期仓库只读。
