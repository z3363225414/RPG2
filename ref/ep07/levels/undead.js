// 第四道门 · 致敬《亡灵战争》系列（原创地图，只取"人类和亡灵开战、亡灵大军像海啸一样压过来、身后就是家园"的大意，不仿原图的建筑、角色、神器）。
// 动线：黄昏的城墙上（城外是亡灵大军，回头是亮灯的城镇）→ 亡灵从城垛爬上来，在墙上打 → 光之剑波横扫战场，大军化成光点。
import { makeMap, build as buildLevel, hash } from './lib.js';

export const SCENE = 'undead';
const M = makeMap();
export const CELLS = M.CELLS;
const { put, box, clear, disc } = M;

// ---- 城外的荒原（北边，z < 0）：枯草、泥土、坟包；城内（南边，z > 3）：石板路、房子
box(-60, 60, -1, -1, -90, 40, 'dirt');
box(-60, 60, 0, 0, -90, -1, (x, y, z) => { const h = hash(x * 1.7 + 0.3, z * 2.3 + 0.7); return h < 0.12 ? 'mossy_cobble' : h < 0.45 ? 'dirt' : 'grass'; });
box(-60, 60, 0, 0, 3, 40, (x, y, z) => ((x + z) % 7 === 0 ? 'cobble' : 'stone'));
for (let k = 0; k < 18; k++) { const x = Math.round((hash(k, 3) - 0.5) * 70), z = -14 - Math.round(hash(k, 7) * 60); put(x, 1, z, 'cobble'); put(x, 2, z, 'bone'); }
// ---- 城墙：x −24…25，z 0…2，高 6（墙顶 y = 6，站在 7），朝北一侧是城垛
export const WALL = { x0: -24, x1: 25, y: 6 };
box(WALL.x0, WALL.x1, 1, 6, 0, 2, (x, y, z) => (hash(x, y * 3 + z) < 0.15 ? 'mossy_cobble' : y === 6 && z > 0 ? 'stone_dark' : 'bricks'));
for (let x = WALL.x0; x <= WALL.x1; x++) if (x % 2 === 0) put(x, 7, 0, 'bricks');
for (let x = WALL.x0; x <= WALL.x1; x += 6) { put(x, 7, 2, 'cobble'); put(x, 8, 2, 'lantern'); }
// 两座城楼（东西两端）
for (const cx of [-22, 23]) { box(cx - 2, cx + 2, 1, 11, -1, 3, (x, y, z) => (x === cx - 2 || x === cx + 2 || z === -1 || z === 3 ? 'bricks' : null)); box(cx - 3, cx + 3, 12, 12, -2, 4, 'roof'); box(cx - 2, cx + 2, 13, 13, -1, 3, 'roof'); put(cx, 9, -1, 'glow_gold'); }
clear(-3, 4, 7, 9, 1, 2);
// ---- 城里：几排房子（亮着灯的窗）、中间一座钟楼
export const HOUSES = [];
for (let i = 0; i < 12; i++) {
  const x = -27 + (i % 6) * 10 + (i > 5 ? 4 : 0), z = 8 + Math.floor(i / 6) * 11, w = 6, d = 6, h = 4 + (i % 3);
  box(x, x + w - 1, 1, h, z, z + d - 1, (xx, y, zz) => (xx === x || xx === x + w - 1 || zz === z || zz === z + d - 1 ? ((xx - x) % 5 === 0 && (zz - z) % 5 === 0 ? 'log' : 'plaster') : null));
  for (let k = 0; k < 3; k++) box(x - 1 + k, x + w - k, h + 1 + k, h + 1 + k, z - 1 + k, z + d - k, 'roof');
  put(x + 2, 2, z, 'glass'); put(x + 3, 2, z, 'glass');
  HOUSES.push([x, z, w, d]);
}
box(-2, 3, 1, 18, 30, 35, (x, y, z) => (x === -2 || x === 3 || z === 30 || z === 35 ? (y % 5 === 0 ? 'stone_dark' : 'bricks') : null));
box(-3, 4, 19, 19, 29, 36, 'roof'); box(-2, 3, 20, 20, 30, 35, 'roof'); box(-1, 2, 21, 21, 31, 34, 'roof'); put(0, 15, 30, 'glow_gold'); put(1, 15, 30, 'glow_gold');
void disc;

export const START = [0.5, 7, 1.5];
export const START_YAW = 0;
export const MOBS = [
  { id: 'c1', kind: 'zombie', name: '亡灵士兵', pos: [-2.5, 7, 1.5], hp: 20 },
  { id: 'c2', kind: 'skeleton', name: '亡灵弓手', pos: [4.5, 7, 1.5], hp: 20 },
  { id: 'c3', kind: 'zombie', name: '亡灵士兵', pos: [-4.5, 7, 2.5], hp: 20 },
];
export const ALLIES = [
  { id: 'g1', name: '守城卫兵', pos: [-8.5, 7, 1.5] },
  { id: 'g2', name: '守城卫兵', pos: [9.5, 7, 1.5] },
];

export function plan(G, A, K) {
  const { me } = G, { sec, walk, fight } = K;
  me.look(A.t0, { yaw: 0, pitch: -0.12, w: 2, vmax: 1 });
  me.look(A.w('U03', '亡灵开战'), { yaw: -0.5, pitch: -0.15, w: 1.8, vmax: 1 });
  me.look(A.w('U03', '救世主') - 0.3, { yaw: 0.4, pitch: -0.12, w: 1.6, vmax: 0.9 });
  // "前面是海啸一样压过来的亡灵大军"（大军冲锋），"身后，就是人类的家园"（回头看城镇）
  G.marks.charge = sec('U04') - 0.5;
  me.look(A.w('U04', '海啸') - 0.2, { yaw: 0, pitch: -0.2, w: 2.4, vmax: 1.4 });
  me.look(A.w('U04', '身后') - 0.3, { yaw: Math.PI - 0.15, pitch: -0.05, w: 3.0, vmax: 3.4 });
  me.look(A.w('U04', '家园') + 0.9, { yaw: 0.2, pitch: -0.1, w: 3.0, vmax: 3.4 });
  // 亡灵从城垛爬上来（rise）：在墙上打三只
  G.rise = { c1: A.w('U04', '家园') + 0.6, c2: A.w('U04', '家园') + 1.7, c3: sec('U05') + 1.2 };
  const f1 = fight('c1', G.rise.c1 + 1.5, [0, 0.5, 1.0], [0.6], { lead: 0.3, dist: 1.5, myDist: 2.0 });
  const f2 = fight('c2', Math.max(f1 + 0.5, G.rise.c2 + 1.4), [0, 0.55, 1.1], [], { lead: 0.3, dist: 1.6 });
  const f3 = fight('c3', Math.max(f2 + 0.5, G.rise.c3 + 1.4), [0, 0.5, 1.0], [0.4], { lead: 0.3, dist: 1.5, power: 8, up: 6 });
  walk(f3 + 0.4, [[0.5, 1.5]], { pitch: -0.1 });
  me.look(f3 + 0.5, { yaw: 0, pitch: -0.15, w: 2, vmax: 1.2 });
  // 卫兵：开始站岗，大军冲锋时往两边跑去守城垛，最后欢呼
  G.g1.goto(G.marks.charge + 0.5, [[-14.5, 1.5]], 'sprint', { look: { path: 0 } }); G.g2.goto(G.marks.charge + 0.7, [[15.5, 1.5]], 'sprint', { look: { path: 0 } });
  // 剧情自动播放（对话框）、光之剑波（U07）
  G.marks.dialog = sec('U06') - 0.2;
  G.marks.wave = Math.max(f3 + 1.6, A.w('U07', '重制版') - 0.4);
  me.swing(G.marks.wave - 0.05, 'attack');
  G.marks.clear = G.marks.wave + 1.4;
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
