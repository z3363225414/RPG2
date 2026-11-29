// 第二道门 · 致敬 Super Hostile（CTM）：熔岩洞窟大厅里的胜利纪念碑（空着最后一格）→ 熔岩湖上的桥、刷怪笼冒出怪 → 尽头拿到最后一块羊毛 →
// 过场：羊毛飞回纪念碑，最后一格填上，金光冲天、"纪念碑完成"。
import * as THREE from 'three';
import { W, H, L, clamp, E, prog, env } from '../util.js';
import { mixPreset } from '../world.js';
import * as F from '../fx.js';
import * as O from '../overlay.js';
import * as HUD from '../hud.js';
import { blockMesh } from '../voxel.js';
import { sample } from '../motion.js';
import * as C from '../levels/ctm.js';
import { levelWorld, levelSim, playFrame, hud, toast, card, actionBar, flash, areaTitle, spline, once } from './kit.js';
import { doorShot } from './hub.js';

const LEAD = 1.6;
const sim = () => levelSim(C);
const SKY = () => once('ctm:sky', () => ({ ...mixPreset('red', 'cine_end', 0.25), hemiSky: '#ff9a60', hemiGround: '#401008', hemiI: 0.9, exposure: 1.25, fogNear: 14, fogFar: 70, stars: 0, sunI: 0.6 }));

function world() {
  return levelWorld(C, {
    preset: SKY(), focus: [0, 0, -18], shadowSpan: 30, glowMax: 8000,
    extra(S) {
      const st = S.st;
      // 岩浆的光：几盏橙色点光沿着湖面
      for (const [x, y, z, i] of [[-5, 1.5, -14, 9], [6, 1.5, -20, 9], [-5, 1.5, -27, 9], [6, 1.5, -33, 9], [-8, 4, -18, 6], [9, 4, -27, 6]]) { const p = new THREE.PointLight('#ff7a2a', i, 16, 1.3); p.position.set(x, y, z); st.add(p); }
      for (const [x, y, z, c, i] of [[0.5, 4, -2, '#ffcf80', 6], [-4, 5, -5, '#ffe0a0', 5], [0.5, 4, -41, '#c080ff', 8]]) { const p = new THREE.PointLight(c, i, 14, 1.4); p.position.set(x, y, z); st.add(p); }
      // 台座上的紫色羊毛（拿起来之前慢慢转）
      S.wool = blockMesh('wool_purple', 0.5); S.wool.position.set(...C.PEDESTAL); st.add(S.wool);
      S.woolGlow = F.makeOrb('#d090ff', 1.3); S.woolGlow.position.set(...C.PEDESTAL); S.woolGlow.visible = true; st.add(S.woolGlow);
      // 纪念碑上最后一格（填上的那一刻弹一下）
      S.slot = blockMesh('wool_purple', 1); S.slot.position.set(C.LAST[0] + 0.5, C.LAST[1] + 0.5, C.LAST[2] + 0.5); st.add(S.slot);
      S.flyWool = blockMesh('wool_purple', 0.5); st.add(S.flyWool);
      S.beam = F.makePillar('#ffd36a', 30, 0.45); S.beam.position.set(-5.2, 7, -5.5); st.add(S.beam);
      S.ring = F.makeRing('#ffd36a'); st.add(S.ring);
      S.monLight = new THREE.PointLight('#ffe0a0', 0, 20, 1.2); S.monLight.position.set(-4, 4.5, -5.5); st.add(S.monLight);
      // 粒子：岩浆湖面往上飘的火星、岩浆瀑布溅起来的火星、刷怪笼里的火苗
      S.glow.emit(0, 400, 260, F.P.wander([[-10, 0.6, -40], [11, 7, -10]], 0.07), ['#ff9a30', '#ffd060', '#ff5a20'], 41);
      S.glow.emit(0, 400, 180, (i, u, r, o, dt) => { const k = ((dt * 0.5) + r[0]) % 1; o[0] = -9 + r[1] * 19; o[1] = 0.6 + k * 9; o[2] = -40 + r[2] * 30; return [0.08 * (1 - k), 1 - k]; }, ['#ffb040', '#ff7020'], 42);
      for (const [x, z] of C.FALLS) S.glow.emit(0, 400, 50, (i, u, r, o, dt) => { const k = ((dt * 0.9) + r[0]) % 1; o[0] = x + 0.5 + (r[1] - 0.5) * 2.5 * k; o[1] = 1 + k * 2.2 * Math.sin(k * Math.PI); o[2] = z + 0.5 + (r[2] - 0.5) * 2.5 * k; return [0.12, 1 - k]; }, ['#ffd060', '#ff8020'], 43 + x);
      for (const [x, y, z] of C.SPAWNERS) S.glow.emit(0, 400, 14, F.P.flame([x + 0.5, y + 0.3, z + 0.5], 0.12), ['#ff7020', '#ffb040'], 50 + z);
    },
  });
}

function T() {
  const G = sim();
  return once('ctm:T', () => ({ pick: G.marks.pick, cutIn: G.marks.cutIn, fill: G.marks.fill, spawn: G.spawn, whirl: G.marks.whirl }));
}
// 过场镜头：羊毛从洞口飞回大厅、塞进纪念碑；填上以后镜头慢慢后拉，看金光柱
function cut(t) {
  const TT = T(); if (t < TT.cutIn) return null;
  const u = clamp((t - TT.cutIn) / (TT.fill + 3 - TT.cutIn));
  return { pos: spline([[2.5, 2.4, -6.5], [0.5, 3.4, -5.2], [-1.6, 4.4, -4.6], [0.2, 5.6, -2.0]], E.inOutSine(u)), tgt: spline([[-1, 2.6, -9], [-6, 4.5, -6], [-6, 4.6, -5.5], [-6, 6, -5.5]], E.inOutSine(u)), fov: 60 };
}

export const scene = {
  trans: 'cut', bars: () => 0, tone: false, glow: 0.14, satGuard: false, look: () => 'contrast(1.06)',
  bloom: t => (t >= T().cutIn ? { strength: 0.45, radius: 0.4, threshold: 0.85 } : { strength: 0.8, radius: 0.5, threshold: 0.7 }),
  subLift: () => 120,
  frame(t, s) {
    if (t < s.start + LEAD) return doorShot(1, t, s.start - 0.2, s.start + LEAD);
    const S = world(), G = sim(), TT = T(), st = S.st;
    st.setPreset(SKY());
    // 台座上的羊毛：转、上下浮；拿起来以后消失
    const picked = t >= TT.pick + 0.15;
    S.wool.visible = !picked; S.woolGlow.visible = !picked || (t >= TT.cutIn && t < TT.fill);
    S.wool.rotation.y = t * 1.4; S.wool.position.y = C.PEDESTAL[1] + 0.12 * Math.sin(t * 2.2);
    // 飞回纪念碑
    const fu = clamp((t - TT.cutIn - 0.3) / (TT.fill - TT.cutIn - 0.3));
    S.flyWool.visible = t >= TT.cutIn + 0.3 && t < TT.fill;
    if (S.flyWool.visible) { const p = spline([[0.5, 2.6, -9.5], [0, 4.5, -7], [-3, 5.5, -5.6], [C.LAST[0] + 0.9, C.LAST[1] + 0.5, C.LAST[2] + 0.5]], E.inOutCubic(fu)); S.flyWool.position.set(...p); S.flyWool.rotation.set(t * 3, t * 4, 0); S.woolGlow.position.set(...p); }
    const fk = clamp((t - TT.fill) / 0.35);
    S.slot.visible = t >= TT.fill; S.slot.scale.setScalar(1 + 0.4 * Math.sin(fk * Math.PI) * (1 - fk));
    F.pillarAt(S.beam, t, TT.fill + 0.1, 5, [-5.2, 7.5, -5.5], 0.35);
    F.ringAt(S.ring, t, TT.fill, 0.9, [C.LAST[0] + 1.1, C.LAST[1] + 0.5, C.LAST[2] + 0.5], 0.3, 4, 0.9);
    if (S.ring.visible) S.ring.rotation.set(0, Math.PI / 2, 0);
    S.monLight.intensity = 5 * env(t, TT.fill, TT.fill + 6, 0.1, 1.5);
    if (!S.burst) {
      S.burst = true;
      for (const [id, tt] of Object.entries(TT.spawn)) { const m = sample(G[id], tt); S.fx.add(tt, [m.x, m.y + 0.8, m.z], { n: 60, speed: 2.2, gravity: -0.6, size: 0.12, colors: ['#ff7020', '#ffd060', '#401008'], seed: 60 + id.length + id.charCodeAt(1), life: 1.0, up: 0.6 }); }
      S.glow.emit(TT.pick, 0.8, 60, F.P.burst(C.PEDESTAL, 3, 1, 0.14), ['#d090ff', '#ffffff'], 70);
      S.glow.emit(TT.fill, 1.4, 140, F.P.burst([C.LAST[0] + 1, C.LAST[1] + 0.5, C.LAST[2] + 0.5], 5, 2, 0.1), ['#ffd36a', '#ffffff', '#d090ff', '#7fe8ff'], 71);
      S.glow.emit(TT.fill + 0.2, 6, 120, F.P.spiral([-4.6, 0.5, -5.5], 2.0, 9, 0.1), ['#ffd36a', '#fff2b0'], 72);
      // 剑气横扫（打骷髅的最后一下）
      const sk = sample(G.s1, TT.whirl); S.glow.emit(TT.whirl, 0.55, 120, (i, u, r, o, dt) => { const th = (i / 120) * 6.283 * 0.9 + u * 9, rad = 1.3 + r[0] * 1.1; o[0] = sk.x + Math.cos(th) * rad; o[1] = sk.y + 0.9 + (r[1] - 0.5) * 0.5; o[2] = sk.z + Math.sin(th) * rad; return [0.16, 1 - u]; }, ['#ffd36a', '#ffffff'], 73);
    }
    playFrame(S, G, t, {
      cut,
      mobOpt: m => ({ from: TT.spawn[m.id], rise: TT.spawn[m.id] }),
      shake: tt => 0.1 * env(tt, TT.fill, TT.fill + 0.5, 0.02, 0.45),
    });
    // 拿到羊毛后，手里换成羊毛（举在快捷栏的第二格：HUD 画），剑还在手上
    return st;
  },
  overlay(g, t, s, st) {
    if (t < s.start + LEAD) { flash(g, t, s.start + LEAD - 0.01, 0.5, '255,255,255', 0.9); return; }
    const G = sim(), TT = T(), inCut = t >= TT.cutIn;
    flash(g, t, s.start + LEAD, 0.5, '255,240,220', 0.85);
    flash(g, t, TT.fill, 0.6, '255,236,180', 0.25);
    flash(g, t, TT.whirl, 0.4, '255,214,110', 0.25);
    const n = t >= TT.fill ? 16 : 15;
    if (!inCut) {
      hud(g, t, G, st, { level: 2, slots: [{ icon: 'sprite:apple:apple', n: 5 }, ...(t >= TT.pick + 0.3 ? [{ icon: 'tile:wool_purple', n: 1 }] : [])] });
      HUD.scoreboard(g, '胜利纪念碑', [], [['羊毛：', `${n}/16`], ['目标：', t < TT.pick ? '找到紫色羊毛' : '带回纪念碑']], { alpha: 0.95 });
    } else {
      const bar = 96 * E.outCubic(prog(t, TT.cutIn, 0.6)); g.fillStyle = '#000'; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);
      const a = env(t, TT.fill + 0.4, s.end + 1, 0.5, 0.3);
      if (a > 0) { g.save(); g.globalAlpha = a; O.kicker(g, '胜利纪念碑', W / 2, 250, 1, { size: 28, spacing: 14, color: '#ffd36a', family: O.FONT.serif, weight: 600 }); O.txt(g, '纪念碑完成！', W / 2, 340, { size: 86, family: O.FONT.serif, weight: 900, color: '#fff6dc', spacing: 10, align: 'center', shadowBlur: 24, shadowColor: 'rgba(255,190,60,0.6)' }); HUD.mcText(g, '羊毛 16 / 16', W / 2, 400, { size: 30, color: '#ffff55', align: 'center' }); g.restore(); }
    }
    areaTitle(g, t, L('C02').start - 0.2, L('C03').start + 0.6, 'Super Hostile', '第二道门 · VECHS · CTM 地图系列', { color: '#ff9a50', shadow: 'rgba(255,120,40,0.55)' });
    card(g, t, L('C03').start + 0.3, L('C03').end + 0.5, '胜利纪念碑', '16 种颜色的羊毛 · 老图里还有铁、金、钻石块');
    card(g, t, L('C04').start + 0.3, L('C04').end + 0.8, 'SUPER HOSTILE · 超级敌对', '羊毛藏在刷怪笼和岩浆中间');
    card(g, t, L('C05').start + 0.2, L('C06').end + 0.4, 'CTM · COMPLETE THE MONUMENT', '按作者自己的说法：这个类型是他的系列开创的');
    card(g, t, L('C07').start + 0.2, L('C07').end + 0.6, '系列的第一张 · 烈焰之海', 'Beta 版时代：比正式版的我的世界还早', { y: 120 });
    actionBar(g, t, TT.spawn.z1 + 0.1, '刷怪笼启动了！', '#ff5555', 1.6);
    actionBar(g, t, TT.whirl - 0.4, '技能：旋风斩', '#ffd36a', 1.6);
    toast(g, t, TT.pick + 0.3, '获得物品！', '紫色羊毛（最后一块）', 'tile:wool_purple', { color: '#ff77ff' });
  },
  cues(s) {
    const G = sim(), TT = T(), out = [];
    out.push({ t: s.start + 0.1, sfx: 'whoosh' }, { t: s.start + LEAD, sfx: 'shatter' });
    for (const tt of Object.values(TT.spawn)) out.push({ t: tt, sfx: 'break' });
    for (const [tt] of G.hits) out.push({ t: tt, sfx: 'hit' });
    for (const m of G.mobs) if (G[m.id].deadAt < Infinity) out.push({ t: G[m.id].deadAt + 0.9, sfx: 'pop' });
    for (const sh of G.shots) out.push({ t: sh.t, sfx: 'whoosh' });
    out.push({ t: TT.whirl - 0.12, sfx: 'whoosh' }, { t: TT.whirl, sfx: 'boom' }, { t: TT.pick, sfx: 'equip' }, { t: TT.cutIn + 0.3, sfx: 'riser' }, { t: TT.fill, sfx: 'place' }, { t: TT.fill + 0.05, sfx: 'boom' }, { t: TT.fill + 0.1, sfx: 'confetti' }, { t: TT.fill + 0.5, sfx: 'ding' });
    out.push({ t: s.start + LEAD, sfx: 'score', name: 'mid' }, { t: TT.fill, sfx: 'score', name: 'sparkle' });
    return out;
  },
};
void W; void H;
