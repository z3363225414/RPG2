// EP09《拆开一张 RPG 地图》· 2D 招牌图纸模式叠加层 + 原版风格游戏内 UI（对话框 / 记分板 / 物品提示框 / Boss 血条 / 命令卡片）。
import { W, H, clamp, lerp, E, prog, env } from './util.js';
import * as O from './overlay.js';
import * as HUD from './hud.js';
import { tokenizeCommand, wrapCommand } from './cmdfmt.js';

export { tokenizeCommand, wrapCommand };
const MONO = '"Consolas", "Cascadia Mono", "Courier New", "NotoSC", monospace';

// ---------------------------------------------------------------- 1. 蓝图图纸模式滤镜 + 网格扫光（严禁模糊，100% 锐利）
export function drawBlueprintOverlay(g, t, alpha, sweep = 1, bar = 0) {
  if (alpha <= 0.01) return;
  g.save();
  // 轻柔蓝图基调染色（不挡 3D 细节）
  g.globalAlpha = alpha * 0.24;
  g.fillStyle = '#072244';
  g.fillRect(0, 0, W, H);

  // 精密蓝图正交网格（60px 主格 + 十字准星点）
  const step = 60;
  g.globalAlpha = alpha * 0.16;
  g.strokeStyle = '#56ccff';
  g.lineWidth = 1;
  g.beginPath();
  for (let x = step; x < W; x += step) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); }
  for (let y = step; y < H; y += step) { g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); }
  g.stroke();

  // 扫光束（进入图纸模式时从左向右扫过）
  if (sweep > 0 && sweep < 1) {
    const sx = sweep * (W + 260) - 130;
    const gr = g.createLinearGradient(sx - 120, 0, sx + 12, 0);
    gr.addColorStop(0, 'rgba(80,225,255,0)');
    gr.addColorStop(0.85, 'rgba(80,225,255,0.22)');
    gr.addColorStop(1, 'rgba(200,250,255,0.85)');
    g.globalAlpha = alpha;
    g.fillStyle = gr;
    g.fillRect(sx - 120, 0, 132, H);
  }

  // 四角工程取景角标 + 左上“图纸模式”状态条（避开宽银幕上下黑边）
  g.globalAlpha = alpha * 0.85;
  g.strokeStyle = '#62dcff';
  g.lineWidth = 2.5;
  const m = 28, my = bar > 0 ? bar + 16 : 28, Lc = 28;
  for (const [cx, cy, dx, dy] of [[m, my, 1, 1], [W - m, my, -1, 1], [m, H - my, 1, -1], [W - m, H - my, -1, -1]]) {
    g.beginPath(); g.moveTo(cx + dx * Lc, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + dy * Lc); g.stroke();
  }
  const pillY = bar > 0 ? bar + 20 : 36;
  O.rrect(g, 48, pillY, 306, 40, 6);
  g.fillStyle = 'rgba(6, 20, 40, 0.82)'; g.fill();
  g.strokeStyle = 'rgba(98, 220, 255, 0.72)'; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = '#52f0ff';
  g.beginPath(); g.arc(68, pillY + 20, 5.5, 0, Math.PI * 2); g.fill();
  O.txt(g, '图纸模式 · JAVA 26.3', 84, pillY + 29, { size: 22, family: O.FONT.sans, weight: 700, color: '#c8f4ff', shadow: false });
  g.restore();
}

// ---------------------------------------------------------------- 2. 命令卡片（等宽字体 + 语法高亮 + 逐字打出 + 光标 + 版本徽章 + 3D 引线）
export function drawCommandCard(g, t, cfg) {
  const { t0, t1, cmd, title, badge, note, x = 56, y = 104, maxCols = 58, target = null, accent = '#4ce2ff', typeDur = 1.1, prefix = '/' } = cfg;
  const a = env(t, t0, t1, 0.25, 0.3);
  if (a <= 0.01) return;

  const lines = Array.isArray(cmd) ? cmd.flatMap(c => wrapCommand(c, maxCols)) : wrapCommand(cmd, maxCols);
  const fullLen = lines.reduce((s, l) => s + l.length, 0);
  const typed = Math.floor(clamp((t - t0 - 0.12) / Math.max(0.25, typeDur), 0, 1) * fullLen);

  const fontSize = 23;
  const lineH = 34;
  const padX = 24, headH = 48, footH = note ? 36 : 14;
  g.save();
  g.font = `600 ${fontSize}px ${MONO}`;
  const maxTextW = Math.max(
    460,
    ...lines.map(l => g.measureText(l).width),
    O.measure(g, (title || '') + (badge ? '   ' + badge : ''), 22, O.FONT.sans, 700) + 70,
    note ? O.measure(g, note, 20, O.FONT.sans, 500) + 16 : 0
  );
  const w = Math.min(1120, Math.ceil(maxTextW + padX * 2 + 24));
  const h = headH + lines.length * lineH + footH + 14;
  const slide = (1 - E.outCubic(prog(t, t0, 0.32))) * -22;
  const cx = x + slide, cy = y;

  g.globalAlpha = a;

  // 引线：从命令卡片边缘连到画面里的 3D 目标点
  if (target && target[0] >= 0 && target[0] <= W && target[1] >= 0 && target[1] <= H) {
    const lk = E.outCubic(prog(t, t0 + 0.18, 0.38));
    const ax = target[0] > cx + w / 2 ? cx + w : cx;
    const ay = cy + h * 0.52;
    const midX = lerp(ax, target[0], 0.55);
    const px = lerp(ax, target[0], lk), py = lerp(ay, target[1], lk);
    g.save();
    g.strokeStyle = accent;
    g.lineWidth = 2.5;
    g.shadowColor = accent; g.shadowBlur = 10;
    g.beginPath();
    g.moveTo(ax, ay);
    if (lk < 0.5) g.lineTo(lerp(ax, midX, lk * 2), ay);
    else { g.lineTo(midX, ay); g.lineTo(lerp(midX, target[0], (lk - 0.5) * 2), lerp(ay, target[1], (lk - 0.5) * 2)); }
    g.stroke();
    if (lk > 0.85) {
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(target[0], target[1], 5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = accent; g.lineWidth = 2;
      g.beginPath(); g.arc(target[0], target[1], 11 + 3 * Math.sin(t * 8), 0, Math.PI * 2); g.stroke();
    }
    g.restore();
  }

  // 卡片底板
  g.shadowColor = 'rgba(0, 10, 26, 0.65)'; g.shadowBlur = 26; g.shadowOffsetY = 8;
  O.rrect(g, cx, cy, w, h, 12);
  g.fillStyle = 'rgba(7, 16, 32, 0.90)';
  g.fill();
  g.shadowColor = 'transparent';
  g.lineWidth = 1.6; g.strokeStyle = 'rgba(92, 214, 255, 0.45)'; g.stroke();
  // 左侧霓虹强调竖条
  g.save(); O.rrect(g, cx, cy, w, h, 12); g.clip();
  g.fillStyle = accent; g.fillRect(cx, cy, 5, h);
  g.fillStyle = 'rgba(20, 48, 86, 0.55)'; g.fillRect(cx + 5, cy, w - 5, headH);
  g.restore();

  // 标题 + 版本号徽章
  O.txt(g, title || '原版命令', cx + padX, cy + 32, { size: 22, family: O.FONT.sans, weight: 700, color: '#d8f2ff', shadow: false });
  if (badge) {
    const bw = O.measure(g, badge, 19, O.FONT.sans, 700) + 24;
    const bx = cx + w - padX - bw, by = cy + 10;
    O.rrect(g, bx, by, bw, 28, 14);
    g.fillStyle = 'rgba(255, 200, 72, 0.20)'; g.fill();
    g.strokeStyle = 'rgba(255, 210, 90, 0.85)'; g.lineWidth = 1.4; g.stroke();
    O.txt(g, badge, bx + bw / 2, by + 20, { size: 19, family: O.FONT.sans, weight: 700, color: '#ffe07a', align: 'center', shadow: false });
  }

  // 逐字语法高亮正文
  g.font = `600 ${fontSize}px ${MONO}`;
  g.textBaseline = 'alphabetic';
  let rem = typed;
  let cursorPos = null;
  lines.forEach((line, li) => {
    const ly = cy + headH + 30 + li * lineH;
    let tx = cx + padX;
    if (li === 0 && prefix) {
      g.fillStyle = '#52c8ff';
      g.fillText(prefix, tx, ly);
      tx += g.measureText(prefix).width;
    }
    if (rem <= 0) return;
    const tokens = tokenizeCommand(line);
    for (const tk of tokens) {
      if (rem <= 0) break;
      const take = tk.text.slice(0, rem);
      rem -= take.length;
      g.fillStyle = tk.color;
      g.fillText(take, tx, ly);
      tx += g.measureText(take).width;
    }
    cursorPos = [tx + 2, ly - fontSize + 4];
  });
  // 闪烁光标
  if (cursorPos && Math.floor(t * 4) % 2 === 0) {
    g.fillStyle = '#70f2ff';
    g.fillRect(cursorPos[0], cursorPos[1], 10, fontSize);
  }

  // 底部中文说明一行
  if (note) {
    O.txt(g, note, cx + padX, cy + h - 14, { size: 20, family: O.FONT.sans, weight: 500, color: '#9ec4e6', shadow: false });
  }
  g.restore();
}

// ---------------------------------------------------------------- 3. 原版风格对话框（Java 1.21.6 /dialog）
export function drawDialog(g, t, cfg) {
  const { t0, t1, speaker = '村长', body = '', options = ['接受任务：讨伐灰烬王', '稍后再来'], hoverAt = t0 + 1.2, clickAt = t0 + 2.2, cx = W / 2, w = 740, y = 260 } = cfg;
  const a = env(t, t0, t1, 0.22, 0.28);
  if (a <= 0.01) return;

  const h = 320, x = Math.round(cx - w / 2);
  const sc = 0.92 + 0.08 * E.outBack(prog(t, t0, 0.28));
  g.save();
  g.globalAlpha = a;
  g.translate(cx, y + h / 2); g.scale(sc, sc); g.translate(-cx, -(y + h / 2));

  // 原版深色石板弹窗 + 像素边框
  g.fillStyle = 'rgba(18, 18, 24, 0.92)'; g.fillRect(x, y, w, h);
  g.strokeStyle = '#6e7280'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle = 'rgba(42, 44, 56, 0.95)'; g.fillRect(x + 4, y + 4, w - 8, 56);
  HUD.mcText(g, speaker, cx, y + 42, { size: 30, color: '#ffd866', align: 'center' });

  // 对话正文（逐行展示）
  const lines = Array.isArray(body) ? body : [body];
  lines.forEach((ln, i) => {
    HUD.mcText(g, ln, cx, y + 108 + i * 38, { size: 25, color: '#f0f0f0', align: 'center' });
  });

  // 选项按钮（悬停 + 点击高亮）
  const isHot = t >= hoverAt;
  const isClicked = t >= clickAt && t < clickAt + 0.35;
  const bw = Math.min(540, w - 80);
  options.forEach((opt, i) => {
    const by = y + 206 + i * 62;
    const hot = i === 0 && isHot;
    HUD.button(g, cx, by, bw, opt, { h: 48, size: 24, hot });
    if (i === 0 && isClicked) {
      g.fillStyle = 'rgba(255, 255, 160, 0.35)';
      g.fillRect(cx - bw / 2, by - 24, bw, 48);
    }
  });
  g.restore();
}

// ---------------------------------------------------------------- 4. 原版右侧记分板（任务进度）
export function drawQuestSidebar(g, t, cfg) {
  const { alpha = 1, title = '任务', rows = [] } = cfg;
  if (alpha <= 0.01) return;
  const lh = 34, wBox = 330, hBox = (rows.length + 1) * lh + 24;
  const x0 = W - wBox - 28, y0 = 260;
  g.save();
  g.globalAlpha = alpha;
  g.fillStyle = 'rgba(0, 0, 0, 0.56)'; g.fillRect(x0, y0, wBox, lh + 12);
  g.fillStyle = 'rgba(0, 0, 0, 0.40)'; g.fillRect(x0, y0 + lh + 12, wBox, hBox - lh - 12);
  HUD.mcText(g, title, x0 + wBox / 2, y0 + lh - 1, { size: 28, color: '#ffff55', align: 'center' });
  rows.forEach((r, i) => {
    const ry = y0 + lh * 2 + 12 + i * lh;
    HUD.mcText(g, r.label, x0 + 14, ry, { size: 24, color: r.color || '#ffffff' });
    HUD.mcText(g, String(r.score), x0 + wBox - 14, ry, { size: 24, color: '#ff5555', align: 'right' });
  });
  g.restore();
}

// ---------------------------------------------------------------- 5. 原版紫框物品提示框（数据组件演示：破墙镐 / 余烬之刃）
export function drawItemTooltip(g, t, cfg) {
  const { t0, t1, name, nameColor = '#ffaa00', icon, glint = false, lines = [], x = 1120, y = 250 } = cfg;
  const a = env(t, t0, t1, 0.22, 0.28);
  if (a <= 0.01) return;

  const lh = 32;
  const w = 540;
  const h = 74 + lines.length * lh + 24;
  g.save();
  g.globalAlpha = a;
  // 原版深紫黑背景 + 渐变紫内框
  g.fillStyle = 'rgba(16, 0, 16, 0.94)'; g.fillRect(x, y, w, h);
  const gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, '#5000ff'); gr.addColorStop(1, '#28007f');
  g.strokeStyle = gr; g.lineWidth = 4; g.strokeRect(x + 4, y + 4, w - 8, h - 8);
  g.strokeStyle = '#100010'; g.lineWidth = 3; g.strokeRect(x, y, w, h);

  // 物品图标（带附魔光泽扫光效果）
  if (icon) {
    O.pixelIcon(g, icon, x + 46, y + 44, 52);
    if (glint) {
      g.save();
      g.beginPath(); g.rect(x + 18, y + 16, 56, 56); g.clip();
      const gx = x + 18 + (((t * 90) % 110) - 30);
      const gg = g.createLinearGradient(gx, y + 16, gx + 28, y + 72);
      gg.addColorStop(0, 'rgba(190,110,255,0)');
      gg.addColorStop(0.5, 'rgba(210,140,255,0.72)');
      gg.addColorStop(1, 'rgba(190,110,255,0)');
      g.fillStyle = gg; g.fillRect(x + 18, y + 16, 56, 56);
      g.restore();
    }
  }
  HUD.mcText(g, name, x + (icon ? 86 : 22), y + 52, { size: 30, color: nameColor });
  lines.forEach((ln, i) => {
    const ly = y + 92 + i * lh;
    if (Array.isArray(ln)) HUD.mcText(g, ln, x + 22, ly, { size: 23 });
    else HUD.mcText(g, ln.text, x + 22, ly, { size: 23, color: ln.color || '#aaaaaa' });
  });
  g.restore();
}

// ---------------------------------------------------------------- 6. 原版 /bossbar（红色分格血条 + 300/300 同步标注）
export function drawBossBar(g, t, cfg) {
  const { alpha = 1, name = '灰烬王', hp = 300, maxHp = 300, color = '#d62828', back = '#441014', notches = 10, showValue = false } = cfg;
  if (alpha <= 0.01) return;
  const w = 740, h = 18, x = Math.round((W - w) / 2), y = 70;
  const frac = clamp(hp / Math.max(1, maxHp));
  g.save();
  g.globalAlpha = alpha;
  HUD.mcText(g, showValue ? `${name}  (${Math.round(hp)}/${maxHp})` : name, W / 2, y - 14, { size: 30, color: '#ffffff', align: 'center' });
  g.fillStyle = '#0e0808'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  g.fillStyle = back; g.fillRect(x, y, w, h);
  g.fillStyle = color; g.fillRect(x, y, w * frac, h);
  g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x, y, w * frac, 5);
  // 原版分格线（notched_10）
  g.fillStyle = 'rgba(0,0,0,0.65)';
  for (let i = 1; i < notches; i++) g.fillRect(Math.round(x + (w * i) / notches), y, 3, h);
  g.restore();
}

// ---------------------------------------------------------------- 7. 漂浮文本展示实体（text_display）名牌
export function drawFloatingNameplate(g, p, text, alpha = 1) {
  if (!p || alpha <= 0.01) return;
  g.save();
  g.globalAlpha = alpha;
  const tw = O.measure(g, text, 24, O.FONT.pixel) + 28;
  g.fillStyle = 'rgba(0, 0, 0, 0.56)';
  g.fillRect(p[0] - tw / 2, p[1] - 32, tw, 36);
  HUD.mcText(g, text, p[0], p[1] - 6, { size: 24, color: '#ffe678', align: 'center' });
  g.restore();
}

// ---------------------------------------------------------------- 8. 20 TPS / 50 ms 循环刻示波条（loop 场景专属，自动避开上黑边）
export function drawTickMeter(g, t, alpha = 1, y = 160) {
  if (alpha <= 0.01) return;
  const w = 520, h = 84, x = W - w - 56;
  const tickIdx = Math.floor(t * 20) % 20;
  g.save();
  g.globalAlpha = alpha;
  O.rrect(g, x, y, w, h, 10);
  g.fillStyle = 'rgba(8, 18, 36, 0.88)'; g.fill();
  g.strokeStyle = 'rgba(176, 128, 255, 0.65)'; g.lineWidth = 1.6; g.stroke();
  O.txt(g, '#minecraft:tick · 每秒 20 刻（50 ms / 刻）', x + 18, y + 30, { size: 20, family: O.FONT.sans, weight: 700, color: '#dcb8ff', shadow: false });
  const bw = (w - 36) / 20;
  for (let i = 0; i < 20; i++) {
    const active = i === tickIdx;
    const recent = ((tickIdx - i + 20) % 20) < 4;
    g.fillStyle = active ? '#70f4ff' : recent ? 'rgba(168, 120, 255, 0.72)' : 'rgba(90, 120, 165, 0.28)';
    g.fillRect(x + 18 + i * bw + 2, y + 44, bw - 4, active ? 26 : 18);
  }
  g.restore();
}
