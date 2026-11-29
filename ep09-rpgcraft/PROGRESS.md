# EP09 拆开一张 RPG 地图 · 制作进度（断点续做用）

> 新会话（或定时任务唤醒）先读这里，从第一个没打勾的步骤接着做。每完成一步：更新本文件 → 提交 → `git push origin main`。设计：`docs/superpowers/specs/2026-11-29-ep09-rpgcraft-design.md`。

## 代码从哪来

- `tools/`、`ep09-rpgcraft/{index.html,vendor,assets/fonts,assets/voice,src/*.js,src/scenes/kit.js,src/levels/lib.js}` 复制自 EP08（`z3363225414/qczz1` 0febe13，含"整屏虚化只认 sc.screenBlur"的修复）。
- EP07 的 RPG 场景 / 关卡代码放在 `.superpowers/ref-ep07/`（不进仓库，只作参考；没有就从 `z3363225414/rpgsc` 的 `ep07-rpgmaps/src/` 拿）。

## 进度

- [x] 1. 仓库骨架（f898032）；网络放行 minecraft.wiki（查证用）
- [x] 2. 设计（spec）
- [ ] 3. 查证 → `facts.md`（Minecraft Wiki 原文 + 版本号；命令按 Java 26.3 写法，能用 misode/mcmeta 的 26.3 命令树校验的都校验）
- [ ] 4. 旁白稿 `script.json`（lint 0 错）→ 临时时间轴
- [ ] 5. 并发：会话 A 地图（`src/rpgmap.js`）、会话 B 图纸模式与 UI（`src/blueprint.js`、`src/scenes/craftkit.js`）
- [ ] 6. 配音（4 个云端会话）→ 真时间轴 → 混音（音乐低 ≥ 18 dB）
- [ ] 7. 关卡编排（`src/levels/*.js`）+ 场景（`src/scenes/rpg.js`）→ leveltest / smoothtest / 联系表
- [ ] 8. 封面两张 → `EP09: render-ready`
- [ ] 9. 120 帧分段渲染（16 个云端会话）→ 收尾脚本（拼接、切段、自检 S1–S13）→ 提交成片
- [ ] 10. 预览（60 帧 8 Mbps）发用户；README / publish.md；归档会话；删定时任务

## 环境（新会话要先装好）

同 EP08（`z3363225414/qczz1` 的 `ep08-bedwars/PROGRESS.md` 末尾"环境"）：sherpa-onnx、torch CPU、qwen-tts、Qwen3-TTS-12Hz-1.7B-Base 放 `models/`、SenseVoice；字体源软链到 `/home/user/fontsrc`。
