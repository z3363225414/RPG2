# EP09 拆开一张 RPG 地图 · 制作进度（断点续做用）

> 新会话（或定时任务唤醒）先读这里，从第一个没打勾的步骤接着做。每完成一步：更新本文件 → 提交 → `git push origin main`。设计：`docs/superpowers/specs/2026-11-29-ep09-rpgcraft-design.md`。

## 代码从哪来

- `tools/`、`ep09-rpgcraft/{index.html,vendor,assets/fonts,assets/voice,src/*.js,src/scenes/kit.js,src/levels/lib.js}` 复制自 EP08（`z3363225414/qczz1` 0febe13，含"整屏虚化只认 sc.screenBlur"的修复）。
- EP07 的 RPG 场景 / 关卡代码放在 `.superpowers/ref-ep07/`和 `ref/ep07/`（进仓库，只作参考）。

## 进度

- [x] 1. 仓库骨架（f898032）；网络放行 minecraft.wiki（查证用）
- [x] 2. 设计（spec）
- [x] 3. 查证 → `facts.md`（Minecraft Wiki 原文 + 版本号；命令按 Java 26.3 写法，能用 misode/mcmeta 的 26.3 命令树校验的都校验）
- [x] 4. 旁白稿 `script.json`（lint 0 错）→ 临时时间轴
- [ ] 5. 并发（10:16–10:18 开出）：
  - 地图会话 `session_01Gwq2xJYu4b48tnanUDFkyD`（tag ep09-build）：`src/rpgmap.js`、textures.js 追加、`scenes/dev_map.js`、`tools/test_rpgmap.mjs`
  - 特效 / UI 会话 `session_01Gwq2xGqwSQYzyLQ8wp4yyJ`（tag ep09-build）：`src/blueprint.js`、`src/mcui.js`、`scenes/dev_fx.js`
  - 预览：`DEV=<名字> node tools/render.mjs ep09-rpgcraft stills 1,5`（scenes.js 的 ?dev= 钩子）
  - 画面上的命令：`commands.txt`，`tools/cmdcheck.py` 按 26.3 命令树 29/29 通过
- [ ] 6. 配音：批 1 本机（O01–N03），批 2–5 云端（tag ep09-tts：01Gwq2xJvjTyk6HdgTyhFs3Z、01Gwq2xHCvz7dsWYsMEXywGy、01Gwq2xHgvyRcPofK2h1zSLc、01Gwq2xJjWHGq5LoR5jL41jx），都推 `data/tts/`；齐了本机不带 --only 跑 tts.py→ 真时间轴 → 混音（音乐低 ≥ 18 dB）
- [ ] 7. 关卡编排（`src/levels/*.js`）+ 场景（`src/scenes/rpg.js`）→ leveltest / smoothtest / 联系表
- [ ] 8. 封面两张 → `EP09: render-ready`
- [ ] 9. 120 帧分段渲染（16 个云端会话）→ 收尾脚本（拼接、切段、自检 S1–S13）→ 提交成片
- [ ] 10. 预览（60 帧 8 Mbps）发用户；README / publish.md；归档会话；删定时任务

## 环境（新会话要先装好）

同 EP08（`z3363225414/qczz1` 的 `ep08-bedwars/PROGRESS.md` 末尾"环境"）：sherpa-onnx、torch CPU、qwen-tts、Qwen3-TTS-12Hz-1.7B-Base 放 `models/`、SenseVoice；字体源软链到 `/home/user/fontsrc`。

定时任务：`trig_01GBRFaZMU1ggJiqUPB1D17Y`（EP09 自动续做，每小时；全部完成后删）。
