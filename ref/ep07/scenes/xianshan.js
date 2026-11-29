// 第三道门 · 致敬《盘灵古域》：云海上的仙山古城。选种族菜单（选中战神族 → 抗火光环）→ 穿过牌坊进皇城广场，两只小妖 →
// 东南西北四道光柱依次亮起（青龙、朱雀、白虎、玄武）→ 头顶的结界闪烁，白虎之影从西边扑来。
import * as THREE from 'three';
import { W, H, L, clamp, E, prog, env } from '../util.js';
import { mixPreset, mistLayer } from '../world.js';
import * as F from '../fx.js';
import * as O from '../overlay.js';
import * as HUD from '../hud.js';
import { sample } from '../motion.js';
import * as X from '../levels/xianshan.js';
import { levelWorld, levelSim, playFrame, hud, toast, card, actionBar, flash, areaTitle, once } from './kit.js';
import { doorShot } from './hub.js';

const LEAD = 1.6;
const sim = () => levelSim(X);
const SKY = () => once('xs:sky', () => ({ ...mixPreset('cine_gold', 'cine_morning', 0.4), fogNear: 60, fogFar: 260, bottom: '#f2e6d8' }));

function world() {
  return levelWorld(X, {
    preset: SKY(), focus: [0, 0, -10], shadowSpan: 34, clouds: true, cloudY: 40, glowMax: 8000,
    extra(S) {
      const st = S.st;
      S.mists = [mistLayer({ y: -9, opacity: 0.95, repeat: 6, speed: 0.004, color: '#fff6ec' }), mistLayer({ y: -5, opacity: 0.5, repeat: 4, speed: -0.006, color: '#ffe8d0' })];
      S.mists.forEach(m => st.add(m.mesh));
      // 四道光柱（亮起来时冲上天）+ 每根柱子的点光
      S.pillars = X.PILLARS.map(p => { const m = F.makePillar(p.color, 60, 1.7); st.add(m); const l = new THREE.PointLight(p.color, 0, 18, 1.3); l.position.set(p.x + 0.5, p.y + 1, p.z + 0.5); st.add(l); return { p, m, l }; });
      // 结界：一个半透明的大圆罩（六边形的光纹用线框）
      const dome = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd36a', wireframe: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      dome.position.set(0.5, 0, -10); st.add(dome); S.dome = dome;
      // 战神族的火焰光环（围着我的脚转），白虎的冷光
      S.tigerLight = new THREE.PointLight('#bfe8ff', 0, 14, 1.3); st.add(S.tigerLight);
      // 粒子：飘落的花瓣、仙气（金色光点）、香炉的烟
      S.glow.emit(0, 400, 220, F.P.drift([[-20, 1, -30], [21, 16, 16]], 1.0, 0.12), ['#ffb7d5', '#ff9ec4', '#ffd6e6'], 81);
      S.glow.emit(0, 400, 140, F.P.wander([[-20, 1, -30], [21, 10, 16]], 0.08), ['#ffe8a0', '#fff6d0'], 82);
      S.glow.emit(0, 400, 40, F.P.flame([1, 2.6, -10], 0.14), ['#fff0d0', '#ffd090'], 83);
    },
  });
}

const chaseT = a => { const k = a.tasks.find(q => q.kind === 'chase'); return k && k.t0 !== undefined ? k.t0 : k ? k.t : 0; };
function T() {
  const G = sim();
  return once('xs:T', () => ({ menu0: G.marks.menu0, pick: G.marks.pick, fire: G.marks.fire, menu1: G.marks.menu1, pillar: G.pillarAt, barrier: G.marks.barrier, tigerIn: G.marks.tigerIn, tigerDie: G.tiger.deadAt }));
}

export const scene = {
  trans: 'cut', bars: () => 0, tone: false, glow: 0.14, satGuard: false, look: () => 'contrast(1.04)',
  bloom: () => ({ strength: 0.55, radius: 0.45, threshold: 0.82 }),
  subLift: () => 120,
  frame(t, s) {
    if (t < s.start + LEAD) return doorShot(2, t, s.start - 0.2, s.start + LEAD);
    const S = world(), G = sim(), TT = T(), st = S.st;
    if (!S.bossSet) { S.bossSet = true; G.mobs.find(m => m.id === 'tiger').barFrom = TT.tigerIn; }
    st.setPreset(SKY());
    S.mists.forEach(m => m.update(t));
    S.pillars.forEach(({ p, m, l }) => { const t0 = TT.pillar[p.dir]; F.pillarAt(m, t, t0, 400, [p.x + 0.5, p.y - 1, p.z + 0.5], 0.8 * (1 - 0.2 * Math.sin(t * 2 + p.x))); if (m.visible) m.scale.set(1, Math.max(0.01, E.outCubic(clamp((t - t0) / 0.7))), 1); l.intensity = t >= t0 ? 7 + 2 * Math.sin(t * 3) : 0; });
    S.dome.material.opacity = 0.18 * env(t, TT.barrier, s.end + 1, 0.3, 0.2) * (0.6 + 0.4 * Math.sin(t * 9) * Math.sin(t * 3.7)) + 0.05 * env(t, TT.pillar.north, s.end + 1, 1, 0.2);
    S.dome.rotation.y = t * 0.05;
    const tg = sample(G.tiger, Math.min(t, G.tiger.deadAt)); S.tigerLight.position.set(tg.x, tg.y + 2.5, tg.z); S.tigerLight.intensity = 6 * env(t, TT.tigerIn, TT.tigerDie + 0.6, 0.3, 0.4);
    if (!S.burst) {
      S.burst = true;
      const me = t0 => sample(G.me, t0);
      // 选中战神族：脚下一圈火焰，往上卷（抗火）
      S.glow.emit(TT.fire, 3.2, 160, (i, u, r, o, dt) => { const p = me(TT.fire + dt), th = r[0] * 6.283 + dt * 3, rad = 0.9 + r[1] * 0.5, k = (dt * 1.4 + r[2]) % 1; o[0] = p.x + Math.cos(th) * rad; o[1] = p.y + 0.1 + k * 2.2; o[2] = p.z + Math.sin(th) * rad; return [0.16 * (1 - k), (1 - k) * Math.min(1, (3.2 - dt) / 0.8)]; }, ['#ff7020', '#ffb040', '#ffd060'], 84);
      // 小妖现身（紫烟）、白虎从西边光柱里扑出来（白光）
      for (const id of ['y1', 'y2']) { const t0 = chaseT(G[id]); const m = sample(G[id], t0); S.fx.add(t0, [m.x, m.y + 0.8, m.z], { n: 50, speed: 1.6, gravity: -0.8, size: 0.12, colors: ['#8a4ad8', '#d0a0ff', '#2a1040'], seed: 85 + id.charCodeAt(1), life: 1.0 }); }
      S.glow.emit(TT.tigerIn, 1.2, 160, F.P.burst([-12, 2.5, -10], 6, 1, 0.2), ['#ffffff', '#bfe8ff', '#7fe8ff'], 86);
    }
    playFrame(S, G, t, {
      mobOpt: m => (m.id === 'tiger' ? { from: TT.tigerIn } : m.kind === 'minion' ? { from: chaseT(G[m.id]) } : {}),
      shake: tt => 0.06 * env(tt, TT.tigerIn, TT.tigerIn + 0.5, 0.02, 0.4),
    });
    // 白虎的尾巴甩一甩
    if (S.models.tiger && S.models.tiger.tail) S.models.tiger.tail.rotation.set(-0.5 + 0.2 * Math.sin(t * 3), 0.5 * Math.sin(t * 2.2), 0);
    return st;
  },
  overlay(g, t, s, st) {
    if (t < s.start + LEAD) { flash(g, t, s.start + LEAD - 0.01, 0.5, '255,255,255', 0.9); return; }
    const G = sim(), TT = T();
    flash(g, t, s.start + LEAD, 0.5, '255,250,230', 0.85);
    flash(g, t, TT.fire, 0.6, '255,140,40', 0.3);
    flash(g, t, TT.tigerIn, 0.5, '230,245,255', 0.4);
    flash(g, t, TT.tigerDie, 0.8, '255,248,220', 0.5);
    for (const [, t0] of Object.entries(TT.pillar)) flash(g, t, t0, 0.4, '255,240,200', 0.18);
    hud(g, t, G, st, { level: t > TT.tigerDie ? 6 : 4 });
    // 战神族的状态图标（抗火）
    if (t >= TT.fire) { const a = clamp((t - TT.fire) / 0.4); g.save(); g.globalAlpha = a; O.pixelIcon(g, 'tile:netherrack', W - 70, 330, 44); HUD.mcText(g, '抗火', W - 120, 340, { size: 26, color: '#ffaa40', align: 'right' }); g.restore(); }
    raceMenu(g, t, TT);
    areaTitle(g, t, L('X01').start - 0.1, L('X02').start + 0.2, '盘灵古域', '第三道门 · 东方玄幻 RPG 地图', { color: '#ffd36a' });
    card(g, t, L('X05').start + 0.2, L('X06').end + 0.4, '盘灵古域 · 按百科的介绍', '中间人族皇城 · 东 龙鳞之森 · 南 焱砂大漠 · 西 虎爪山脉 · 北 玄水湖泊');
    card(g, t, L('X07').start + 0.2, L('X07').end + 0.4, '一看名字就知道', '青龙（东）· 朱雀（南）· 白虎（西）· 玄武（北）');
    card(g, t, L('X08').start + 0.2, L('X08').end + 0.6, '传说', '圣兽不知去向，人们祈祷结界不要提前失效', { y: 120 });
    // 光柱亮起时的方位字
    X.PILLARS.forEach(p => { const t0 = TT.pillar[p.dir], a = env(t, t0, t0 + 1.6, 0.15, 0.4); if (a <= 0) return; const v = new THREE.Vector3(p.x + 0.5, p.y + 2.4, p.z + 0.5).project(st.camera); if (v.z > 1) return; g.save(); g.globalAlpha = a; O.txt(g, p.name, (v.x + 1) / 2 * W, (1 - v.y) / 2 * H, { size: 64, family: O.FONT.serif, weight: 900, color: p.color, align: 'center', shadowBlur: 20, shadowColor: 'rgba(0,0,0,0.7)' }); g.restore(); });
    actionBar(g, t, TT.fire + 0.1, '✦ 种族：战神族 · 天生抗火 ✦', '#ffaa40', 2.0);
    actionBar(g, t, TT.barrier, '结界……还撑得住吗？', '#ffd36a', 2.2);
    toast(g, t, TT.tigerDie + 0.6, '击败守护兽！', '白虎之影', 'tile:jade', { color: '#ff77ff' });
  },
  cues(s) {
    const G = sim(), TT = T(), out = [];
    out.push({ t: s.start + 0.1, sfx: 'whoosh' }, { t: s.start + LEAD, sfx: 'shatter' }, { t: TT.menu0, sfx: 'click' }, { t: TT.pick, sfx: 'click' }, { t: TT.fire, sfx: 'rise' }, { t: TT.fire + 0.1, sfx: 'whoosh' });
    for (const t0 of Object.values(TT.pillar)) out.push({ t: t0, sfx: 'ding' });
    for (const [tt] of G.hits) out.push({ t: tt, sfx: 'hit' });
    for (const m of G.mobs) if (G[m.id].deadAt < Infinity) out.push({ t: G[m.id].deadAt + 0.9, sfx: m.boss ? 'confetti' : 'pop' });
    out.push({ t: TT.tigerIn - 0.3, sfx: 'riser' }, { t: TT.tigerIn, sfx: 'braam' }, { t: TT.tigerDie, sfx: 'boom' }, { t: TT.barrier, sfx: 'swell' });
    out.push({ t: s.start + LEAD, sfx: 'score', name: 'melody' }, { t: TT.tigerIn, sfx: 'score', name: 'mid' }, { t: TT.tigerDie + 0.5, sfx: 'score', name: 'sparkle' });
    return out;
  },
};

// 选种族菜单（RPG 地图里用命令和告示牌做的那种）：五张卡片，光标从左往右走，停在战神族
function raceMenu(g, t, TT) {
  const a = env(t, TT.menu0, TT.menu1, 0.35, 0.4); if (a <= 0) return;
  const races = [['人族', '伤害减免', '#e8d8b0'], ['仙族', '修炼求道', '#bfe8ff'], ['妖族', '隐居深山', '#c890ff'], ['神族', '盘古血脉', '#ffe08a'], ['战神族', '天生抗火', '#ff8040']];
  const cur = t < L('X03').start ? -1 : Math.min(4, Math.floor(clamp((t - L('X03').start) / Math.max(0.5, TT.pick - L('X03').start)) * 4.999));
  const w = 210, h = 250, gap = 24, x0 = W / 2 - (races.length * w + (races.length - 1) * gap) / 2, y = 250;
  g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(10,8,6,0.55)'; g.fillRect(x0 - 40, y - 90, races.length * (w + gap) + 56, h + 140);
  O.kicker(g, '选择你的种族', W / 2, y - 40, 1, { size: 30, spacing: 14, color: '#ffd36a', family: O.FONT.serif, weight: 600 });
  races.forEach(([name, sub, col], i) => {
    const x = x0 + i * (w + gap), on = i === cur, picked = t >= TT.pick && i === 4;
    g.fillStyle = picked ? 'rgba(120,40,10,0.9)' : on ? 'rgba(60,46,20,0.92)' : 'rgba(24,20,16,0.85)'; g.fillRect(x, y, w, h);
    g.fillStyle = on || picked ? col : '#5a5040'; g.fillRect(x, y, w, 4); g.fillRect(x, y + h - 4, w, 4); g.fillRect(x, y, 4, h); g.fillRect(x + w - 4, y, 4, h);
    O.txt(g, name, x + w / 2, y + 110, { size: 52, family: O.FONT.serif, weight: 900, color: on || picked ? col : '#bfb4a0', align: 'center', shadow: false });
    HUD.mcText(g, sub, x + w / 2, y + 180, { size: 26, color: on || picked ? '#ffffff' : '#9a9080', align: 'center' });
  });
  g.restore();
}
