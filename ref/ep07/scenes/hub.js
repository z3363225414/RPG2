// 地图大厅的画面：夜空下的圆形石厅，北边五道门（门洞里是各关主题色的光幕），打完一关那道门亮起光柱。
// 用在：开场蒙太奇的落点（open）、大厅（hub，第一人称）、每一关开头的转场镜头（doorShot）、结尾（finale）。
import * as THREE from 'three';
import { W, H, TL, L, clamp, lerp, E, prog, env } from '../util.js';
import { mixPreset } from '../world.js';
import * as F from '../fx.js';
import * as O from '../overlay.js';
import * as H2 from '../levels/hub.js';
import { levelWorld, levelSim, playFrame, hud, spline, mixv, eyeOf, once } from './kit.js';

export const THEME = {
  mansion: { color: '#7fa8ff', name: "Herobrine's Mansion" },
  ctm: { color: '#ff7a2a', name: 'Super Hostile' },
  xianshan: { color: '#ffd36a', name: '盘灵古域' },
  undead: { color: '#b070ff', name: '亡灵战争' },
  drehmal: { color: '#ffb070', name: 'Drehmal' },
};
const HUB_SKY = () => once('hubSky', () => mixPreset('cine_end', 'cine_moon', 0.45));

export function hubWorld() {
  return levelWorld(H2, {
    preset: HUB_SKY(), focus: [0, 0, 0], shadowSpan: 26, ground: '#1a1d26', groundY: -1.4,
    extra(S) {
      const st = S.st;
      S.doors = H2.DOORS.map(d => {
        const col = THEME[d.id].color, g = new THREE.Group();
        const veil = new THREE.Mesh(new THREE.PlaneGeometry(3, 4), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
        veil.position.set(d.x + 0.5, 3, d.z + 0.5); veil.rotation.y = -d.a; g.add(veil);
        const rune = F.makeRune(col); rune.position.set(d.x + 0.5, 3, d.z + 0.5); rune.rotation.set(0, -d.a, 0); rune.scale.setScalar(2.6); rune.visible = true; g.add(rune);
        const light = new THREE.PointLight(col, 4, 12, 1.5); light.position.set(d.cx * 0.85, 3, d.cz * 0.85); g.add(light);
        const pillar = F.makePillar(col, 46, 1.4); pillar.position.set(d.x + 0.5, 0, d.z + 0.5); g.add(pillar);
        st.add(g);
        return { d, veil, rune, light, pillar };
      });
      // 中间台子上的一团光（结尾名单从这里升起来）
      S.core = F.makeOrb('#fff0c0', 2.4); S.core.position.set(0.5, 3.4, 0.5); S.core.visible = true; st.add(S.core);
      S.coreLight = new THREE.PointLight('#ffe0a0', 3, 18, 1.4); S.coreLight.position.set(0.5, 4, 0.5); st.add(S.coreLight);
      // 漂浮的光点
      S.glow.emit(0, TL.duration + 5, 160, F.P.wander([[-14, 1, -14], [15, 12, 15]], 0.11), ['#ffe8b0', '#b8c8ff', '#ffffff'], 77);
    },
  });
}

// 门的状态：lit = 已经亮了几道（0..5）；litAt = 第 lit 道门亮起来的时间（亮起时光柱冲上去）
export function hubDoors(S, t, lit, litAt = -10) {
  S.doors.forEach(({ veil, rune, light, pillar }, k) => {
    const on = k < lit, rising = k === lit - 1 ? clamp((t - litAt) / 0.8) : 1;
    veil.material.opacity = (on ? 0.75 : 0.42) + 0.08 * Math.sin(t * 3 + k);
    rune.rotation.z = t * 0.6 + k; rune.material.opacity = on ? 0.95 : 0.55;
    light.intensity = (on ? 7 : 3) * (1 + 0.15 * Math.sin(t * 4 + k));
    pillar.visible = on && rising > 0; if (pillar.visible) { pillar.scale.set(1, Math.max(0.01, E.outCubic(rising)), 1); pillar.material.opacity = 0.55 * (1 - 0.3 * Math.sin(t * 2 + k) ** 2); }
  });
  S.core.scale.setScalar(2.2 + 0.25 * Math.sin(t * 2.2)); S.coreLight.intensity = 3 + lit;
}

// 一关开头的转场镜头：上一道门亮起来 → 镜头从大厅中间推进第 k 道门的光幕（k = 0..4）
export function doorShot(k, t, t0, t1) {
  const S = hubWorld(), st = S.st, d = H2.DOORS[k];
  hubDoors(S, t, k, t0 + 0.1);
  const u = E.inOutSine(clamp((t - t0) / (t1 - t0)));
  const P = [[d.cx * 0.15 + 0.5, 2.6, d.cz * 0.15 + 3], [d.cx * 0.55 + 0.5, 2.4, d.cz * 0.55 + 0.5], [d.cx * 0.92 + 0.5, 2.6, d.cz * 0.92 + 0.5]];
  const pos = spline(P, u), tgt = [d.x + 0.5, 2.8, d.z + 0.5];
  st.camera.rotation.order = 'YXZ'; st.camera.position.set(...pos); st.camera.lookAt(...tgt); st.camera.updateMatrixWorld();
  if (st.camera.fov !== 62) { st.camera.fov = 62; st.camera.updateProjectionMatrix(); }
  st.focus.set(0, 0, 0); st.placeSun(); st.setPreset(HUB_SKY());
  S.glow.update(t);
  return st;
}

// ---- 场景：大厅（第一人称走向第一道门）
const hubSim = () => levelSim(H2);
export const hubScene = {
  trans: 'cut', bars: () => 0, tone: false, glow: 0.14, satGuard: false, look: () => 'contrast(1.05)',
  bloom: () => ({ strength: 0.7, radius: 0.45, threshold: 0.78 }),
  subLift: () => 120,
  frame(t) {
    const S = hubWorld(), G = hubSim();
    S.st.setPreset(HUB_SKY());
    hubDoors(S, t, 0);
    playFrame(S, G, t);
    return S.st;
  },
  overlay(g, t, s, st) {
    hud(g, t, hubSim(), st, { level: 1 });
    // 进门前：门上浮出这张图的名字
    const G = hubSim(), me = { x: st.camera.position.x, z: st.camera.position.z };
    H2.DOORS.forEach((d, k) => {
      const v = new THREE.Vector3(d.x + 0.5, 6.4, d.z + 0.5).project(st.camera); if (v.z > 1) return;
      const dist = Math.hypot(d.cx - me.x, d.cz - me.z), a = clamp(1.6 - dist / 12) * env(t, s.start + 1.0, s.end + 1, 0.6, 0.1);
      if (a <= 0) return;
      O.txt(g, THEME[d.id].name, (v.x + 1) / 2 * W, (1 - v.y) / 2 * H, { size: 30, family: O.FONT.serif, weight: 600, color: THEME[d.id].color, align: 'center', shadowBlur: 12, shadowColor: 'rgba(0,0,0,0.8)' });
    });
    void G;
  },
  cues: () => [],
};

// ---- 场景：开场（蒙太奇的最后一段：穿过光门落进大厅；五图的高光在 Task 10 接上）
export const openScene = {
  trans: 'cut', bars: () => 0.7, tone: false, glow: 0.16, satGuard: false, look: () => 'contrast(1.06)',
  // 2026-11-29 修：有宽银幕黑边的场景字幕也抬高 120（以前贴在最底下 1016 像素、压在黑边里，手机铺满屏幕时被裁掉——用户反馈“人声 10 秒就响了，字幕 13 秒才出来”）
  subLift: () => 120,
  bloom: () => ({ strength: 0.8, radius: 0.5, threshold: 0.75 }),
  frame(t, s) {
    const S = hubWorld(), st = S.st;
    st.setPreset(HUB_SKY()); hubDoors(S, t, 0); S.glow.update(t);
    const G = hubSim(), e = eyeOf(G.me, s.end);
    const u = E.inOutSine(clamp((t - s.start) / (s.end - s.start)));
    const pos = spline([[0.5, 34, 40], [0.5, 22, 26], [0.5, 9, 18], [0.5, 3.2, 15], e.pos], u);
    const tgt = spline([[0.5, 2, -6], [0.5, 2, -8], [0.5, 2.5, -10], [0.5, 2.6, -8], e.tgt], u);
    st.camera.rotation.order = 'YXZ'; st.camera.position.set(...pos); st.camera.lookAt(...tgt); st.camera.updateMatrixWorld();
    if (st.camera.fov !== 70) { st.camera.fov = 70; st.camera.updateProjectionMatrix(); }
    st.focus.set(0, 0, 0); st.placeSun();
    if (S.hand) S.hand.group.visible = false;
    return st;
  },
  overlay(g, t, s) {
    if (t < s.start + 1.0) { g.fillStyle = `rgba(0,0,0,${1 - prog(t, s.start, 1.0)})`; g.fillRect(0, 0, W, H); }
    const a = env(t, s.start + 1.2, s.end - 1.2, 0.8, 0.8);
    if (a > 0) {
      g.save(); g.globalAlpha = a;
      O.kicker(g, '我的世界小游戏起源 · 第七期', W / 2, H / 2 - 92, 1, { size: 30, spacing: 16, color: '#ffd36a', family: O.FONT.serif, weight: 600 });
      O.txt(g, 'RPG 名图巡礼', W / 2, H / 2 + 20, { size: 120, family: O.FONT.serif, weight: 900, color: O.COL.bone, spacing: 18, align: 'center', shadowBlur: 30, shadowColor: 'rgba(0,0,0,0.7)' });
      g.fillStyle = '#c9a227'; const wv = 560 * E.outCubic(prog(t, s.start + 1.4, 1.2)); g.fillRect(W / 2 - wv / 2, H / 2 + 56, wv, 3);
      g.restore();
    }
  },
  cues: () => [],
};
void lerp; void mixv; void L;
