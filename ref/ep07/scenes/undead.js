// 第四道门 · 致敬《亡灵战争》：黄昏的城墙。城外的亡灵大军（三十个，脚本驱动）像潮水一样压过来，回头是亮灯的城镇；
// 亡灵从城垛爬上来，在墙上打三只；命令方块计数（1205）、剧情对话自动播放；最后一道光之剑波横扫战场，大军化成光点。
import * as THREE from 'three';
import { W, H, L, clamp, E, prog, env, rng } from '../util.js';
import { mixPreset } from '../world.js';
import * as F from '../fx.js';
import * as O from '../overlay.js';
import * as HUD from '../hud.js';
import { makeMob } from '../mobs.js';
import { makePlayer } from '../entities.js';
import { itemMesh } from '../voxel.js';
import { sample } from '../motion.js';
import * as U from '../levels/undead.js';
import { levelWorld, levelSim, playFrame, hud, toast, card, actionBar, flash, areaTitle, dialog, poseAgent, at, once } from './kit.js';
import { doorShot } from './hub.js';

const LEAD = 1.6;
const sim = () => levelSim(U);
const SKY = () => once('ud:sky', () => ({ ...mixPreset('cine_dusk', 'cine_end', 0.45), fogNear: 30, fogFar: 140, horizon: '#8a4060', exposure: 1.15, disc: 0, glow: 0.5 }));
const N = 45;

function world() {
  return levelWorld(U, {
    preset: SKY(), focus: [0, 0, -10], shadowSpan: 36, glowMax: 9000,
    extra(S) {
      const st = S.st, r = rng(17);
      // 城里窗户的暖光、城墙上的灯
      const winMat = new THREE.MeshBasicMaterial({ color: '#ffb860', toneMapped: false });
      for (const [k, type] of U.CELLS) { if (type !== 'glass') continue; const [x, y, z] = k.split(',').map(Number); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), winMat); pl.position.set(x + 0.5, y + 0.5, z - 0.02); pl.rotation.y = Math.PI; st.add(pl); }
      for (const [x, y, z, c, i] of [[0.5, 9, 2, '#ffc070', 7], [-12, 9, 2, '#ffc070', 5], [13, 9, 2, '#ffc070', 5], [0.5, 4, 14, '#ffb060', 6], [-18, 4, 20, '#ffb060', 5], [18, 4, 20, '#ffb060', 5]]) { const p = new THREE.PointLight(c, i, 16, 1.4); p.position.set(x, y, z); st.add(p); }
      // 大军的紫色光（远处一片）
      S.hordeLight = new THREE.PointLight('#a040ff', 6, 60, 1.2); S.hordeLight.position.set(0, 6, -30); st.add(S.hordeLight);
      // 亡灵大军：三十个（僵尸 / 骷髅），站成散乱的几排
      S.horde = []; const eyeMat = new THREE.MeshBasicMaterial({ color: '#ff3030', toneMapped: false });
      for (let i = 0; i < N; i++) {
        const kind = i % 3 === 2 ? 'skeleton' : 'zombie', P = makeMob(kind); st.add(P);
        for (const sx of [-1.6, 1.6]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.02), eyeMat); e.position.set(sx * 0.9 / 16, 4.6 * 0.9 / 16, 4.1 * 0.9 / 16); P.head.add(e); }
        const row = Math.floor(i / 9), x0 = -19 + (i % 9) * 4.8 + (r() - 0.5) * 2.5, z0 = -16 - row * 6 - r() * 4;
        S.horde.push({ P, kind, x0, z0, sp: 4.6 + r() * 2.0, seed: i * 1.7, stop: -2.2 - r() * 3.5, lane: (r() - 0.5) * 1.2 });
      }
      // 卫兵（玩家模型、拿铁剑）
      S.guards = ['g1', 'g2'].map((id, k) => { const P = makePlayer({ classic: ['steve_red', 'alex_blue'][k] }); P.hold(itemMesh('sword', 'sword_iron', 0.5)); st.add(P); return { id, P }; });
      // 光之剑波：一道巨大的金色弧光（贴地往前推）
      S.wave = F.makeCrescent('#ffe8a0'); S.wave.scale.set(30, 7, 1); st.add(S.wave);
      S.waveLight = new THREE.PointLight('#ffe0a0', 0, 40, 1.1); st.add(S.waveLight);
      // 粒子：紫色的雾气（地面）、飘起来的灰烬、城墙上的火把
      S.glow.emit(0, 400, 420, F.P.wander([[-30, 0.4, -60], [30, 3, -3]], 0.22), ['#6a2a9a', '#8a40c0', '#3a1a5a'], 91);
      // 跟着大军前锋往前推的紫色尘雾（"海啸"）
      S.glow.emit(0, 400, 360, (i, u, r, o, dt) => { const TT = T(), h = S.horde[i % N], p = hordeAt(h, dt, TT); if (dt >= (h.dieAt ?? 1e9)) return null; o[0] = p.x + (r[0] - 0.5) * 4; o[1] = 0.3 + r[1] * 2.6 * (0.5 + 0.5 * Math.sin(dt * 2 + r[2] * 6)); o[2] = p.z + 1 - r[3] * 3; return [0.45 + r[2] * 0.4, 0.8]; }, ['#c070ff', '#ff70d0', '#9a50ff'], 96);
      S.glow.emit(0, 400, 160, F.P.drift([[-30, 1, -40], [30, 18, 30]], -0.6, 0.06), ['#ff9a60', '#ffd0a0'], 92);
      for (let x = U.WALL.x0; x <= U.WALL.x1; x += 6) S.glow.emit(0, 400, 8, F.P.flame([x + 0.5, 9.0, 2.5], 0.1), ['#ffb040', '#ffd060'], 93 + x);
    },
  });
}

function T() {
  const G = sim();
  return once('ud:T', () => ({ charge: G.marks.charge, dialog: G.marks.dialog, wave: G.marks.wave, rise: G.rise }));
}
// 大军里第 i 个在 t 时刻的位置：冲锋前慢慢晃，冲锋后往城墙跑，到墙根停下挤成一片
function hordeAt(h, t, TT) {
  const tc = TT.charge, s0 = L('U01').start - 2, pre = Math.max(s0, Math.min(t, tc)), walked0 = (pre - s0) * 0.35;
  let z = h.z0 + walked0, moving = t < tc ? 0.35 : h.sp;
  if (t >= tc) z = Math.min(h.stop, h.z0 + walked0 + (t - tc) * h.sp);
  if (z >= h.stop - 0.01) moving = 0;
  return { x: h.x0 + h.lane * Math.sin(t * 0.7 + h.seed), z, moving, walked: z - h.z0 };
}

export const scene = {
  trans: 'cut', bars: () => 0, tone: false, glow: 0.14, satGuard: false, look: () => 'contrast(1.06)',
  bloom: () => ({ strength: 0.7, radius: 0.5, threshold: 0.74 }),
  subLift: () => 120,
  frame(t, s) {
    if (t < s.start + LEAD) return doorShot(3, t, s.start - 0.2, s.start + LEAD);
    const S = world(), G = sim(), TT = T(), st = S.st;
    st.setPreset(SKY());
    // 光之剑波：从墙前 2 格往北推出去（每秒 32 格），扫到谁谁就化成光
    const wz = t >= TT.wave ? -2 - (t - TT.wave) * 32 : 99;
    S.wave.visible = t >= TT.wave && t < TT.wave + 2.4; if (S.wave.visible) { S.wave.position.set(0.5, 3.5, wz); S.wave.material.opacity = 0.95 * (1 - clamp((t - TT.wave - 1.6) / 0.8)); S.wave.material.rotation = 0; }
    S.waveLight.position.set(0.5, 4, wz); S.waveLight.intensity = S.wave.visible ? 12 : 0;
    S.hordeLight.intensity = 10 * (t < TT.wave + 0.8 ? 1 : 1 - clamp((t - TT.wave - 0.8) / 1.2));
    { const front = Math.max(...S.horde.map(h => hordeAt(h, t, TT).z)); S.hordeLight.position.set(0, 5, front - 4); }
    if (!S.burst) {
      S.burst = true;
      S.horde.forEach((h, i) => { const p = hordeAt(h, TT.wave + 5, TT); h.dieAt = TT.wave + Math.max(0, (-2 - p.z) / 32); S.glow.emit(h.dieAt, 1.2, 26, F.P.rise([p.x, 0.5, p.z], 0.6, 3, 0.14), ['#ffe8a0', '#ffffff', '#c8a0ff'], 900 + i); });
      for (const [id, tt] of Object.entries(TT.rise)) { const m = sample(G[id], tt + 1.3); S.fx.add(tt, [m.x, 6.2, m.z - 0.8], { n: 30, speed: 1.6, gravity: 8, size: 0.1, colors: ['#8a8a8a', '#5a5a5a', '#6a2a9a'], seed: 94 + id.charCodeAt(1), life: 0.9, up: 1.0 }); }
      S.glow.emit(TT.wave, 0.8, 140, F.P.burst([0.5, 8, -1], 8, 1, 0.12), ['#ffe8a0', '#ffffff', '#ffd36a'], 95);
    }
    S.horde.forEach((h, i) => {
      const p = hordeAt(h, t, TT), gone = t >= h.dieAt;
      h.P.group.visible = !gone; if (gone) return;
      at(h.P, p.x, 1, p.z, 0); const sw = Math.sin(p.walked * 2.2 + h.seed) * 0.7 * (p.moving > 1 ? 1 : 0.4);
      h.P.legR.rotation.set(sw, 0, 0); h.P.legL.rotation.set(-sw, 0, 0);
      if (h.kind === 'zombie') { h.P.armR.rotation.set(-1.45 + 0.15 * Math.sin(t * 2.3 + h.seed), 0, 0.05); h.P.armL.rotation.set(-1.45 + 0.15 * Math.sin(t * 2.1 + h.seed), 0, -0.05); }
      else { h.P.armR.rotation.set(-sw * 0.6, 0, 0.05); h.P.armL.rotation.set(sw * 0.6, 0, -0.05); }
      h.P.body.rotation.set(0.12 + (p.moving > 1 ? 0.18 : 0), 0, 0.08 * Math.sin(p.walked * 1.3 + h.seed));
      h.P.head.rotation.set(-0.25 + 0.1 * Math.sin(t + h.seed), 0.3 * Math.sin(t * 0.6 + h.seed), 0);
      // 挤在墙根的往上扒
      if (p.moving === 0 && t > TT.charge) { h.P.armR.rotation.x = -2.6 + 0.3 * Math.sin(t * 5 + h.seed); h.P.armL.rotation.x = -2.6 + 0.3 * Math.sin(t * 5.3 + h.seed); }
    });
    S.guards.forEach(({ id, P }) => poseAgent(P, G[id], t, { seed: id.charCodeAt(1), cheer: clamp((t - TT.wave - 0.8) / 0.5) }));
    playFrame(S, G, t, { mobOpt: m => ({ rise: TT.rise[m.id], from: TT.rise[m.id] }), shake: tt => 0.04 * env(tt, TT.charge, TT.charge + 3, 0.5, 1) + 0.16 * env(tt, TT.wave, TT.wave + 0.7, 0.02, 0.6) });
    return st;
  },
  overlay(g, t, s, st) {
    if (t < s.start + LEAD) { flash(g, t, s.start + LEAD - 0.01, 0.5, '255,255,255', 0.9); return; }
    const G = sim(), TT = T();
    flash(g, t, s.start + LEAD, 0.5, '255,230,240', 0.85);
    flash(g, t, TT.wave, 0.7, '255,240,200', 0.3);
    hud(g, t, G, st, { level: 7 });
    areaTitle(g, t, L('U01').start - 0.1, L('U02').end + 0.3, '亡灵战争', '第四道门 · UEL 团队 · 线性战斗 RPG 地图', { color: '#c890ff', shadow: 'rgba(160,80,255,0.55)' });
    card(g, t, L('U03').start + 0.3, L('U03').end + 0.4, '亡灵战争 · 剧情（按百科的介绍）', '人类和亡灵开战 · 主角布莱克拿到神器，成了人类的救世主');
    // 命令方块计数：一路跳到 1205（其中一千一百多个放剧情）
    { const a = env(t, L('U05').start, L('U05').end + 0.8, 0.3, 0.4); if (a > 0) { const n = Math.round(1205 * E.outCubic(clamp((t - L('U05').start - 0.2) / 2.2))), x = 70, y = 360;
      g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(8,10,16,0.72)'; g.fillRect(x - 30, y - 70, 560, 210); g.fillStyle = '#c47a46'; g.fillRect(x - 30, y - 70, 4, 210);
      O.pixelIcon(g, 'tile:cmd', x + 40, y + 20, 80); O.txt(g, String(n), x + 120, y + 52, { size: 96, family: O.FONT.serif, weight: 900, color: '#ffd9a0', shadow: false });
      HUD.mcText(g, '个命令方块 · 一千一百多个是剧情电路', x + 120, y + 112, { size: 24, color: '#ffffff' }); g.restore(); } }
    dialog(g, t, TT.dialog, L('U06').end + 0.6, '守城队长', '顶住！身后就是我们的家，一步都不许退！');
    card(g, t, L('U07').start + 0.2, L('U07').end + 0.6, '亡灵战争：弥赛亚 · 2022', '重制版 · 团队又花了三年', { y: 120 });
    actionBar(g, t, TT.charge + 0.3, '⚠ 亡灵大军来袭！', '#ff5555', 2.4);
    actionBar(g, t, TT.wave - 0.4, '技能：辉光剑波', '#ffe8a0', 2.0);
    toast(g, t, TT.wave + 1.4, '守住了！', '亡灵大军已被击退', 'tile:bricks', { color: '#55ff55' });
  },
  cues(s) {
    const G = sim(), TT = T(), out = [];
    out.push({ t: s.start + 0.1, sfx: 'whoosh' }, { t: s.start + LEAD, sfx: 'shatter' }, { t: TT.charge, sfx: 'braam' }, { t: TT.charge + 0.3, sfx: 'riser' });
    for (const tt of Object.values(TT.rise)) out.push({ t: tt, sfx: 'break' });
    for (const [tt] of G.hits) out.push({ t: tt, sfx: 'hit' });
    for (const m of G.mobs) if (G[m.id].deadAt < Infinity) out.push({ t: G[m.id].deadAt + 0.9, sfx: 'pop' });
    for (let k = 0; k < 6; k++) out.push({ t: L('U05').start + 0.2 + k * 0.33, sfx: 'click' });
    out.push({ t: TT.wave - 0.3, sfx: 'rise' }, { t: TT.wave, sfx: 'boom' }, { t: TT.wave + 0.05, sfx: 'shatter' }, { t: TT.wave + 1.4, sfx: 'confetti' });
    out.push({ t: s.start + LEAD, sfx: 'score', name: 'mid' }, { t: TT.wave + 0.6, sfx: 'score', name: 'finale' });
    return out;
  },
};
void W; void H; void prog;
