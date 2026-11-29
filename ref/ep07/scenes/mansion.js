// 第一道门 · 致敬 Herobrine's Mansion：月夜的大宅（闪电照亮窗户）→ 门厅（命令方块亮起来）→ 书架墙滑开 → 拉杆、宝箱 → 地牢的蜘蛛和骷髅 → 白眼的大宅之主（三刀就倒）。
import * as THREE from 'three';
import { W, H, L, clamp, E, prog, env } from '../util.js';
import { mixPreset } from '../world.js';
import * as F from '../fx.js';
import * as O from '../overlay.js';
import { blockMesh } from '../voxel.js';
import { makeChest } from '../entities.js';
import { sample } from '../motion.js';
import * as M from '../levels/mansion.js';
import { levelWorld, levelSim, playFrame, hud, toast, card, actionBar, flash, areaTitle, at, once } from './kit.js';
import { doorShot } from './hub.js';

const LEAD = 1.6;
const sim = () => levelSim(M);
const SKY = {
  out: () => once('man:out', () => mixPreset('cine_moon', 'cine_night', 0.3)),
  hall: () => once('man:hall', () => ({ ...mixPreset('cine_room', 'cine_night', 0.35), hemiI: 0.75, exposure: 1.85, fogNear: 20, fogFar: 90 })),
  deep: () => once('man:deep', () => ({ ...mixPreset('cine_room', 'cine_end', 0.5), hemiI: 0.42, exposure: 1.7, fogNear: 10, fogFar: 60, hemiSky: '#5a70b0' })),
};
function skyFor(z, y) {
  if (y < -1.5) return SKY.deep();
  if (z > 0.6) return SKY.out();
  const k = clamp((0.6 - z) / 2.5);
  return k >= 1 ? SKY.hall() : mixPreset(SKY.out(), SKY.hall(), E.inOutSine(k));
}

function world() {
  return levelWorld(M, {
    preset: SKY.out(), focus: [0, 0, -10], shadowSpan: 30, ground: '#18221a', groundY: -1.5,
    skip: new Set(), glowMax: 7000,
    extra(S) {
      const st = S.st;
      // 书架墙上的两格暗门（滑开时往两边退进墙里）
      S.secret = []; for (const k of Object.keys(M.GATES)) { const [x, y, z] = k.split(',').map(Number); const m = blockMesh('bookshelf', 1); m.position.set(x + 0.5, y + 0.5, z + 0.5); m.userData.x = x; st.add(m); S.secret.push(m); }
      // 拉杆（底座 + 杆）
      const lv = new THREE.Group(); const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.3), new THREE.MeshLambertMaterial({ color: '#7a7a7e' })); lv.add(base);
      const stick = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.1), new THREE.MeshLambertMaterial({ color: '#8a6a40' })); stick.position.y = 0.3; const piv = new THREE.Group(); piv.add(stick); lv.add(piv);
      const knob = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshBasicMaterial({ color: '#ff4030', toneMapped: false })); knob.position.y = 0.6; piv.add(knob);
      lv.position.set(M.LEVER[0] + 0.5, M.LEVER[1] + 0.1, M.LEVER[2] + 0.5); lv.rotation.x = Math.PI / 2; lv.position.x = M.LEVER[0] + 0.9; lv.rotation.set(0, 0, -Math.PI / 2); st.add(lv); S.lever = piv;
      S.chest = makeChest(); at(S.chest, M.CHEST[0] + 0.5, M.CHEST[1], M.CHEST[2] + 0.5, Math.PI / 2); st.add(S.chest);
      // 光：命令方块、门厅暖光、密道、地牢冷光、Boss 厅
      S.cmdLight = new THREE.PointLight('#ffb070', 0, 7, 1.5); S.cmdLight.position.set(M.CMD[0] + 0.9, 1.8, M.CMD[2] + 0.5); st.add(S.cmdLight);
      for (const [x, y, z, c, i] of [[-6, 3.5, -4, '#ffb060', 6], [7, 3.5, -4, '#ffb060', 6], [0.5, 3.5, -9, '#ffa050', 5], [0.5, 3, -16, '#ffa050', 4], [0.5, -3.5, -32, '#7f9fff', 5], [0.5, -3.5, -38, '#7f9fff', 5], [0.5, -1, -49, '#8fb0ff', 9]]) { const p = new THREE.PointLight(c, i, 13, 1.4); p.position.set(x, y, z); st.add(p); }
      // 窗户里透出的暖光（贴在玻璃里侧的一层发光面）
      const winMat = new THREE.MeshBasicMaterial({ color: '#ffb860', toneMapped: false, transparent: true, opacity: 0.85 });
      for (const [k, type] of M.CELLS) { if (type !== 'glass') continue; const [x, y, z] = k.split(',').map(Number); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), winMat); if (z === 0 || z === 1) { pl.position.set(x + 0.5, y + 0.5, z + 0.02); } else continue; st.add(pl); }
      { const p = new THREE.PointLight('#ffc070', 7, 8, 1.4); p.position.set(0.5, 2.6, -17.5); st.add(p); }
      // 闪电（院子外面）：三道
      S.bolts = [[-16, -6], [18, -10], [-4, -26]].map(([x, z], k) => F.makeBolt([x + 3, 60, z - 4], [x, 2, z], 40 + k, '#eef2ff', 0.28));
      S.bolts.forEach(b => st.add(b));
      S.boltLight = new THREE.PointLight('#dfe8ff', 0, 90, 1); S.boltLight.position.set(0, 30, 10); st.add(S.boltLight);
      // Boss 现身的光（白色）
      S.bossLight = new THREE.PointLight('#e8f0ff', 0, 16, 1.3); st.add(S.bossLight);
      // 粒子：屋里飘的灰尘、灯火、刷怪笼里的火星、Boss 厅的蓝色光点
      S.glow.emit(0, 400, 120, F.P.wander([[-10, 1, -13], [11, 5, -1]], 0.05), ['#fff0d0', '#ffffff'], 11);
      for (const k of M.CELLS.keys()) if (M.CELLS.get(k) === 'lantern') { const [x, y, z] = k.split(',').map(Number); S.glow.emit(0, 400, 6, F.P.flame([x + 0.5, y + 1.0, z + 0.5], 0.1), ['#ffb040', '#ffd060'], 200 + x * 7 + z); }
      S.glow.emit(0, 400, 30, F.P.flame([M.SPAWNER[0] + 0.5, M.SPAWNER[1] + 0.6, M.SPAWNER[2] + 0.5], 0.12), ['#ff7020', '#ffb040'], 300);
      S.glow.emit(0, 400, 90, F.P.wander([[-7, -6, -57], [8, 0, -41]], 0.09), ['#8fb0ff', '#c8d8ff'], 301);
    },
  });
}

// 时间点（模拟跑完才知道的）
function T() {
  const G = sim(), s = L('M01').start;
  return once('man:T', () => {
    const bolts = [G.marks.bolt1, L('M02').start + 1.4, L('M01').start - 0.2];
    const bossIn = G.marks.bossIn;
    G.mobs.find(m => m.id === 'boss').barFrom = bossIn;
    return { bolts, bossIn, start: s, chest: G.marks.chest, lever: G.marks.lever, secret: G.marks.secret, cmd: G.marks.cmd, bossDie: G.boss.deadAt, kill: G.mobs.map(m => G[m.id].deadAt) };
  });
}

export const scene = {
  trans: 'cut', bars: () => 0, tone: false, glow: 0.14, satGuard: false, look: () => 'contrast(1.06)',
  bloom: () => ({ strength: 0.75, radius: 0.45, threshold: 0.72 }),
  subLift: () => 120,
  frame(t, s) {
    if (t < s.start + LEAD) return doorShot(0, t, s.start - 0.2, s.start + LEAD);
    const S = world(), G = sim(), TT = T(), st = S.st;
    const me = sample(G.me, t);
    st.setPreset(skyFor(me.z, me.y));
    // 闪电：亮一下（0.18 秒），远处的天也跟着白一下
    let bl = 0; TT.bolts.forEach((bt, k) => { const on = t >= bt && t < bt + 0.2; S.bolts[k].visible = on; if (on) bl = Math.max(bl, 1 - (t - bt) / 0.2); });
    S.boltLight.intensity = 40 * bl;
    // 命令方块亮一下；书架滑开；拉杆扳下；宝箱开合
    S.cmdLight.intensity = 5 * env(t, TT.cmd - 0.1, TT.cmd + 2.2, 0.1, 0.8);
    const sk = E.inOutCubic(clamp((t - TT.secret) / 0.7));
    S.secret.forEach(m => { m.position.x = m.userData.x + 0.5 + (m.userData.x === 0 ? -1 : 1) * sk; m.visible = sk < 0.999; });
    S.lever.rotation.z = -0.7 + 1.4 * E.outCubic(clamp((t - TT.lever) / 0.2));
    S.chest.setOpen(E.outCubic(prog(t, TT.chest, 0.25)) * (1 - prog(t, TT.chest + 1.4, 0.25)));
    // Boss：一道白光里现身
    const b = sample(G.boss, Math.min(t, G.boss.deadAt));
    S.bossLight.position.set(b.x, b.y + 3, b.z); S.bossLight.intensity = 18 * env(t, TT.bossIn - 0.1, TT.bossIn + 1.4, 0.05, 1.2) + 4 * env(t, TT.bossIn, G.boss.deadAt + 0.6, 0.5, 0.4);
    if (!S.burst) {
      S.burst = true;
      S.fx.add(TT.bossIn, [b.x, -5.5, b.z], { n: 120, speed: 3.2, gravity: -0.4, size: 0.14, colors: ['#ffffff', '#c8d8ff', '#2a2a40'], seed: 31, life: 1.3, up: 0.8 });
      S.glow.emit(TT.bossIn, 1.2, 140, F.P.rise([b.x, -6, b.z], 1.6, 5, 0.2), ['#ffffff', '#c8d8ff'], 32);
      S.glow.emit(TT.secret, 1.0, 40, F.P.burst([1, 2, M.GATES ? -13.5 : 0], 1.5, 4, 0.1), ['#d8c0a0', '#ffffff'], 33);
      S.glow.emit(TT.lever, 0.6, 20, F.P.burst([M.LEVER[0] + 0.5, M.LEVER[1] + 0.6, M.LEVER[2] + 0.5], 2, 1, 0.08), ['#ff8060', '#ffffff'], 34);
      S.glow.emit(TT.chest + 0.15, 1.1, 50, F.P.rise([M.CHEST[0] + 0.5, 1.2, M.CHEST[2] + 0.5], 0.4, 1.6, 0.12), ['#7fe8ff', '#ffffff', '#ffd36a'], 35);
    }
    playFrame(S, G, t, {
      items: {},
      mobOpt: (m, tt) => (m.id === 'boss' ? { from: TT.bossIn, roar: TT.bossIn + 0.3 } : {}),
    });
    return st;
  },
  overlay(g, t, s, st) {
    if (t < s.start + LEAD) { flash(g, t, s.start + LEAD - 0.01, 0.5, '255,255,255', 0.9); return; }
    const G = sim(), TT = T();
    flash(g, t, s.start + LEAD, 0.5, '255,255,255', 0.85);
    TT.bolts.forEach(bt => flash(g, t, bt, 0.35, '230,236,255', 0.45));
    flash(g, t, TT.bossIn, 0.7, '255,255,255', 0.6);
    flash(g, t, TT.bossDie, 0.8, '255,248,220', 0.5);
    hud(g, t, G, st, { level: t > TT.bossDie ? 3 : 1 });
    areaTitle(g, t, L('M01').start - 0.4, L('M02').start + 0.6, "Herobrine's Mansion", '第一道门 · HYPIXEL · 冒险地图', { color: '#9fbcff', shadow: 'rgba(120,160,255,0.55)' });
    card(g, t, L('M02').start + 0.3, L('M02').end + 0.5, 'HYPIXEL · 2012 年 11 月', '夜里的大宅，一张冒险地图');
    card(g, t, L('M03').start + 0.3, L('M03').end + 0.6, '不装模组 · 命令方块', '六场 Boss 战');
    card(g, t, L('M04').start + 0.2, L('M04').end + 0.8, '玩法', '探索房间 · 找密道 · 解谜 · 搜刮装备');
    card(g, t, L('M06').start + 0.2, L('M06').end + 0.6, '有玩家吐槽', '最后的 Boss，反而最好打');
    actionBar(g, t, TT.cmd + 0.1, '[命令方块] 大宅的机关已启动', '#55ff55', 2.2);
    actionBar(g, t, TT.secret + 0.1, '咔哒……书架后面有一条密道', '#ffd36a', 1.6);
    actionBar(g, t, TT.lever + 0.05, '机关解开了', '#55ff55', 1.2);
    toast(g, t, TT.chest + 0.9, '获得装备！', '钻石剑', 'sprite:sword:sword_diamond');
    toast(g, t, TT.bossDie + 0.6, 'Boss 已被击败！', '大宅之主（用时 1.1 秒）', 'tile:bookshelf', { color: '#ff77ff' });
  },
  cues(s) {
    const G = sim(), TT = T(), out = [];
    out.push({ t: s.start + 0.1, sfx: 'whoosh' }, { t: s.start + LEAD, sfx: 'shatter' });
    TT.bolts.forEach(bt => out.push({ t: bt, sfx: 'boom' }));
    out.push({ t: TT.cmd, sfx: 'click' }, { t: TT.secret, sfx: 'place' }, { t: TT.lever, sfx: 'click' }, { t: TT.chest, sfx: 'chest' }, { t: TT.chest + 0.85, sfx: 'equip' });
    for (const [tt] of G.hits) out.push({ t: tt, sfx: 'hit' });
    for (const m of G.mobs) if (G[m.id].deadAt < Infinity) out.push({ t: G[m.id].deadAt + 0.9, sfx: m.boss ? 'confetti' : 'pop' });
    out.push({ t: TT.bossIn - 0.4, sfx: 'riser' }, { t: TT.bossIn, sfx: 'braam' }, { t: TT.bossDie, sfx: 'boom' }, { t: TT.bossDie + 0.6, sfx: 'ding' });
    out.push({ t: s.start + LEAD, sfx: 'score', name: 'soft' }, { t: L('M05').start, sfx: 'score', name: 'mid' }, { t: TT.bossDie + 0.5, sfx: 'score', name: 'light' });
    return out;
  },
};
void W; void H; void O;
