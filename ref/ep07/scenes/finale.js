// 结尾：回到地图大厅，五道门全亮（光柱冲天）→ 镜头绕着中间的台子慢慢升起 → 片尾名单从台子上升起来（只写 facts.md 里核实过的名字）→ 系列标题。
import { W, H, L, TL, clamp, E, prog, env } from '../util.js';
import * as O from '../overlay.js';
import * as HUD from '../hud.js';
import { hubWorld, hubDoors, THEME } from './hub.js';
import { flash, spline } from './kit.js';

// 片尾名单（facts.md"制作人员名单（已核实）"）
export const CREDITS = [
  ["Herobrine's Mansion", 'Hypixel', '2016 重制：Hypixel & Xiantis', THEME.mansion.color],
  ['Super Hostile 系列', 'Vechs', 'CTM · 完成纪念碑', THEME.ctm.color],
  ['盘灵古域', '水狼阳介 · MayorTW · 红石口袋', '东方玄幻 RPG', THEME.xianshan.color],
  ['亡灵战争 系列', 'UEL · zwh007', '线性战斗 RPG', THEME.undead.color],
  ['Drehmal', 'Keeko100 等 · Drehmal 团队', '生存 RPG · 一整座岛', THEME.drehmal.color],
];

export const finaleScene = {
  trans: 'cut', bars: () => 0.7, tone: false, glow: 0.16, satGuard: false, look: () => 'contrast(1.05)',
  // 2026-11-29 修：有宽银幕黑边的场景字幕也抬高 120（以前贴在最底下 1016 像素、压在黑边里，手机铺满屏幕时被裁掉——用户反馈“人声 10 秒就响了，字幕 13 秒才出来”）
  subLift: () => 120,
  bloom: () => ({ strength: 0.55, radius: 0.5, threshold: 0.82 }),
  frame(t, s) {
    const S = hubWorld(), st = S.st;
    hubDoors(S, t, 5, s.start + 0.2);
    S.glow.update(t);
    const u = E.inOutSine(clamp((t - s.start) / (s.end - s.start)));
    const pos = spline([[0.5, 2.8, 8.5], [2.5, 7, 14], [0.5, 16, 20], [0.5, 26, 24]], u), tgt = spline([[0.5, 4, -8], [0.5, 5, -6], [0.5, 4, -2], [0.5, 3, 0]], u);
    st.camera.rotation.order = 'YXZ'; st.camera.position.set(...pos); st.camera.lookAt(...tgt); st.camera.updateMatrixWorld();
    if (st.camera.fov !== 60) { st.camera.fov = 60; st.camera.updateProjectionMatrix(); }
    st.focus.set(0, 0, 0); st.placeSun();
    S.core.scale.setScalar(2.4 + 1.4 * E.outCubic(prog(t, L('F04').start, 1.2)) + 0.25 * Math.sin(t * 2.2));
    if (S.hand) S.hand.group.visible = false;
    return st;
  },
  overlay(g, t, s) {
    flash(g, t, s.start, 0.6, '255,255,255', 0.8);
    flash(g, t, s.start + 0.25, 0.8, '255,240,200', 0.35);
    // 片尾名单：从下往上滚（F04 开始）
    const c0 = L('F04').start - 0.2, dur = s.end - c0 - 2.6;
    const a = env(t, c0, s.end - 2.4, 0.6, 0.6);
    if (a > 0) {
      g.save(); g.globalAlpha = a;
      g.fillStyle = 'rgba(6,6,12,0.55)'; g.fillRect(W / 2 - 520, 0, 1040, H);
      const y0 = H + 40 - (t - c0) / dur * (CREDITS.length * 170 + 260);
      O.kicker(g, '片尾名单 · 做地图的人', W / 2, y0, 1, { size: 34, spacing: 14, color: '#ffd36a', family: O.FONT.serif, weight: 600 });
      CREDITS.forEach(([map, who, sub, col], i) => {
        const y = y0 + 140 + i * 170;
        O.txt(g, map, W / 2, y, { size: 44, family: O.FONT.serif, weight: 900, color: col, align: 'center', shadowBlur: 14, shadowColor: 'rgba(0,0,0,0.8)' });
        O.txt(g, who, W / 2, y + 56, { size: 36, family: O.FONT.serif, weight: 600, color: '#fff6dc', align: 'center', shadow: false });
        HUD.mcText(g, sub, W / 2, y + 98, { size: 24, color: '#bfb4a0', align: 'center' });
      });
      g.restore();
    }
    // 最后：系列标题
    const tb = s.end - 2.4;
    if (t >= tb) {
      g.fillStyle = `rgba(0,0,0,${prog(t, tb, 0.8)})`; g.fillRect(0, 0, W, H);
      O.kicker(g, '我的世界小游戏起源 · 第七期 · RPG 名图巡礼', W / 2, H / 2 - 10, env(t, tb + 0.4, TL.duration + 1, 0.6, 0.3), { size: 30, spacing: 12, color: O.COL.brass, family: O.FONT.serif, weight: 600 });
      O.kicker(g, '下期见', W / 2, H / 2 + 50, env(t, tb + 0.8, TL.duration + 1, 0.6, 0.3), { size: 24, spacing: 14, color: O.COL.bone, family: O.FONT.serif, weight: 600 });
    }
  },
  cues(s) {
    const out = [{ t: s.start, sfx: 'shatter' }, { t: s.start + 0.2, sfx: 'swell' }];
    for (let k = 0; k < 5; k++) out.push({ t: s.start + 0.3 + k * 0.18, sfx: 'ding' });
    out.push({ t: L('F04').start - 0.2, sfx: 'rise' }, { t: s.start, sfx: 'score', name: 'finale' });
    return out;
  },
};
