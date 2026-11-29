// 第五道门 · 致敬 Drehmal：日落时飞越整座岛（沙漠、雪山、丛林、红岩）→ 神殿前，石像守卫醒来 → 传说级的武器（金色）→ 读台子上的书 → 高台边上看整座岛。
import * as THREE from 'three';
import { W, H, L, clamp, E, prog, env } from '../util.js';
import { mixPreset } from '../world.js';
import * as F from '../fx.js';
import * as O from '../overlay.js';
import * as HUD from '../hud.js';
import { itemMesh } from '../voxel.js';
import { sample } from '../motion.js';
import * as D from '../levels/drehmal.js';
import { levelWorld, levelSim, playFrame, hud, toast, card, actionBar, flash, areaTitle, spline, once, eyeOf } from './kit.js';
import { doorShot } from './hub.js';

const LEAD = 1.6;
const sim = () => levelSim(D);
const SKY = () => once('dr:sky', () => ({ ...mixPreset('cine_dusk', 'cine_gold', 0.55), fogNear: 90, fogFar: 330, disc: 1, glow: 1.2 }));

function world() {
  return levelWorld(D, {
    preset: SKY(), focus: [0, 10, -6], shadowSpan: 60, clouds: true, cloudY: 86, glowMax: 8000,
    extra(S) {
      const st = S.st;
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshLambertMaterial({ color: '#2a5a8a', transparent: true, opacity: 0.92 }));
      sea.rotation.x = -Math.PI / 2; sea.position.y = 0.4; sea.receiveShadow = true; st.add(sea);
      const deep = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshLambertMaterial({ color: '#163454' })); deep.rotation.x = -Math.PI / 2; deep.position.y = -3; st.add(deep);
      // 祭坛上的传说级武器（金色、慢慢转）+ 光柱
      S.sword = itemMesh('sword', 'sword_sun', 0.9); S.sword.position.set(...D.SWORD); st.add(S.sword);
      S.swordGlow = F.makeOrb('#ffd36a', 1.6); S.swordGlow.position.set(...D.SWORD); S.swordGlow.visible = true; st.add(S.swordGlow);
      S.beam = F.makePillar('#ffe8a0', 80, 1.0); st.add(S.beam);
      S.altarLight = new THREE.PointLight('#ffd890', 8, 16, 1.3); S.altarLight.position.set(0.5, 14, -14); st.add(S.altarLight);
      S.golemLight = new THREE.PointLight('#5ff0ff', 0, 12, 1.4); st.add(S.golemLight);
      { const f = new THREE.PointLight('#ffe8c0', 6, 18, 1.2); f.position.set(0.5, 15, -4); st.add(f); }
      // 粒子：金色的光尘（神殿）、海鸟一样的白点（远处）、书页翻开的光
      S.glow.emit(0, 400, 200, F.P.wander([[-12, 11, -20], [13, 20, 6]], 0.08), ['#ffe8a0', '#fff6d0'], 101);
      S.glow.emit(0, 400, 120, F.P.wander([[-90, 20, -90], [90, 45, 90]], 0.25), ['#ffffff'], 102);
    },
  });
}

function T() {
  const G = sim();
  return once('dr:T', () => { G.mobs[0].barFrom = G.marks.wake; return { fly1: G.marks.fly1, wake: G.marks.wake, take: G.marks.take, read: G.marks.read, die: G.golem.deadAt }; });
}
// 飞越：从海上东南方进来，绕岛半圈（看过沙漠、红岩、丛林、雪山），最后落到高台南边、接上第一人称
function cut(t, s) {
  const TT = T(), t0 = s.start + LEAD; if (t >= TT.fly1) return null;
  const G = sim(), e = eyeOf(G.me, TT.fly1), u = E.inOutSine(clamp((t - t0) / (TT.fly1 - t0)));
  const P = [[110, 60, 90], [-40, 55, 95], [-105, 48, 0], [-60, 52, -95], [40, 46, -90], [62, 40, 16], [14, 24, 22], e.pos];
  const Q = [[0, 8, 0], [0, 10, 0], [-10, 6, 0], [0, 14, -30], [10, 10, -6], [0, 12, -8], [0.5, 13, -10], e.tgt];
  return { pos: spline(P, u), tgt: spline(Q, u), fov: 58 };
}

export const scene = {
  trans: 'cut', bars: () => 0, tone: false, glow: 0.16, satGuard: false, look: () => 'contrast(1.05) saturate(1.05)',
  bloom: () => ({ strength: 0.6, radius: 0.5, threshold: 0.8 }),
  subLift: () => 120,
  frame(t, s) {
    if (t < s.start + LEAD) return doorShot(4, t, s.start - 0.2, s.start + LEAD);
    const S = world(), G = sim(), TT = T(), st = S.st;
    st.setPreset(SKY());
    const taken = t >= TT.take + 0.2;
    S.sword.visible = !taken; S.sword.rotation.y = t * 0.9; S.sword.position.y = D.SWORD[1] + 0.1 * Math.sin(t * 2);
    S.swordGlow.visible = !taken; S.swordGlow.scale.setScalar(1.6 + 0.2 * Math.sin(t * 3));
    F.pillarAt(S.beam, t, 0, 1000, [D.BEAM[0], 11, D.BEAM[2]], taken ? 0.25 : 0.45);
    const gs = sample(G.golem, Math.min(t, G.golem.deadAt)); S.golemLight.position.set(gs.x, gs.y + 3.5, gs.z); S.golemLight.intensity = 4 + 7 * env(t, TT.wake, TT.die + 0.5, 0.2, 0.4);
    if (!S.burst) {
      S.burst = true;
      S.fx.add(TT.wake, [gs.x, 11.5, gs.z], { n: 70, speed: 3, gravity: 9, size: 0.14, colors: ['#9a9890', '#6a6a66', '#5ff0ff'], seed: 103, life: 1.1, up: 1.3 });
      S.glow.emit(TT.wake, 0.8, 60, F.P.burst([gs.x, 14.5, gs.z], 4, 1, 0.14), ['#5ff0ff', '#ffffff'], 104);
      S.glow.emit(TT.take, 1.6, 160, F.P.spiral([0.5, 11, -12.5], 1.4, 4, 0.16), ['#ffd36a', '#fff2b0', '#ffffff'], 105);
      S.glow.emit(TT.read + 0.1, 1.4, 60, F.P.rise([D.LECTERN[0] + 0.5, 12, D.LECTERN[2] + 0.5], 0.5, 1.6, 0.1), ['#fff0c0', '#ffd890'], 106);
    }
    playFrame(S, G, t, {
      cut: tt => cut(tt, s),
      items: { sword_sun: itemMesh('sword', 'sword_sun', 0.66) },
      mobOpt: () => ({ aggro: TT.wake }),
      shake: tt => 0.08 * env(tt, TT.wake, TT.wake + 0.5, 0.02, 0.45),
    });
    return st;
  },
  overlay(g, t, s, st) {
    if (t < s.start + LEAD) { flash(g, t, s.start + LEAD - 0.01, 0.5, '255,255,255', 0.9); return; }
    const G = sim(), TT = T(), inFly = t < TT.fly1;
    flash(g, t, s.start + LEAD, 0.5, '255,240,220', 0.85);
    flash(g, t, TT.take, 0.8, '255,230,160', 0.4);
    flash(g, t, TT.die, 0.7, '220,250,255', 0.35);
    if (inFly) {
      const bar = 96 * (1 - prog(t, TT.fly1 - 0.6, 0.6)); g.fillStyle = '#000'; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);
      // 地貌的名字（飞过的时候）
      [['沙漠', [-55, 8, 10]], ['红岩', [-30, 14, 50]], ['雪山', [5, 26, -50]], ['丛林', [50, 10, -10]]].forEach(([n, p]) => { const v = new THREE.Vector3(...p).project(st.camera); if (v.z > 1 || Math.abs(v.x) > 0.85 || Math.abs(v.y) > 0.8) return; const a = clamp(1 - Math.hypot(v.x, v.y) * 0.9); g.save(); g.globalAlpha = a; O.txt(g, n, (v.x + 1) / 2 * W, (1 - v.y) / 2 * H, { size: 44, family: O.FONT.serif, weight: 900, color: '#fff6dc', align: 'center', shadowBlur: 16, shadowColor: 'rgba(0,0,0,0.75)' }); g.restore(); });
    } else hud(g, t, G, st, { level: t > TT.die ? 12 : 10 });
    areaTitle(g, t, L('D01').start - 0.1, L('D02').start + 0.4, 'Drehmal', '第五道门 · 一整座手工搭的岛 · 生存 RPG 地图', { color: '#ffc080' });
    card(g, t, L('D02').start + 0.2, L('D02').end + 0.6, 'DREHMAL · PRIMORDIAL', '12 公里 × 12 公里 · 25 种以上自定义生物群系 · 主线任务');
    card(g, t, L('D03').start + 0.3, L('D03').end + 0.6, '敌人守在固定的地方', '地图里藏着传说级的武器');
    card(g, t, L('D05').start + 0.2, L('D05').end + 0.6, '作者之一 Keeko100 的说法', '玩起来像《塞尔达传说：旷野之息》');
    card(g, t, L('D06').start + 0.2, L('D06').end + 0.6, 'DREHMAL: APOTHEOSIS · 2023', '十几个人做了三年多 · 主线整个重写', { y: 120 });
    // 书页（台子上的书：原创的残页）
    { const a = env(t, TT.read + 0.15, TT.read + 2.9, 0.3, 0.4); if (a > 0) { const w = 640, h = 380, x = W / 2 - w / 2, y = 150; g.save(); g.globalAlpha = a;
      g.fillStyle = '#e8dcc0'; g.fillRect(x, y, w, h); g.fillStyle = '#c8b890'; g.fillRect(x + w / 2 - 2, y, 4, h); g.strokeStyle = '#6a4a2a'; g.lineWidth = 6; g.strokeRect(x, y, w, h);
      HUD.mcText(g, '岛屿编年 · 残页', x + 40, y + 60, { size: 30, color: '#4a2a10', shadow: false });
      ['据说这座岛起初', '只是一片荒海。', '后来海上亮起了', '第一座灯塔……'].forEach((ln, i) => HUD.mcText(g, ln.slice(0, Math.max(0, Math.floor((t - TT.read - 0.3) / 0.04) - i * 7)), x + 40, y + 130 + i * 50, { size: 28, color: '#3a2a1a', shadow: false }));
      g.restore(); } }
    actionBar(g, t, TT.wake, '神殿守卫醒了！', '#5ff0ff', 1.8);
    toast(g, t, TT.take + 0.4, '获得传说级武器！', '日冕之剑', 'sprite:sword:sword_sun', { color: '#ffaa00' });
  },
  cues(s) {
    const G = sim(), TT = T(), out = [];
    out.push({ t: s.start + 0.1, sfx: 'whoosh' }, { t: s.start + LEAD, sfx: 'shatter' }, { t: s.start + LEAD + 0.2, sfx: 'swell' }, { t: TT.fly1 - 0.4, sfx: 'whoosh' });
    out.push({ t: TT.wake, sfx: 'braam' }, { t: TT.wake + 0.05, sfx: 'break' });
    for (const [tt] of G.hits) out.push({ t: tt, sfx: 'hit' });
    out.push({ t: TT.die, sfx: 'boom' }, { t: TT.die + 0.9, sfx: 'confetti' }, { t: TT.take, sfx: 'rise' }, { t: TT.take + 0.4, sfx: 'equip' }, { t: TT.read, sfx: 'chest' });
    out.push({ t: s.start + LEAD, sfx: 'score', name: 'melody' }, { t: TT.wake, sfx: 'score', name: 'mid' }, { t: TT.take + 0.5, sfx: 'score', name: 'sparkle' });
    return out;
  },
};
