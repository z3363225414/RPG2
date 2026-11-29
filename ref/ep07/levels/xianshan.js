// 第三道门 · 致敬《盘灵古域》（原创地图，只取"东方玄幻、种族和职业、中间是皇城、四方各有一片地方"的大意，不仿原图的建筑和角色）。
// 动线：云海上的仙山，牌坊前（选种族：战神族，抗火）→ 穿过牌坊进皇城广场（两只小妖扑过来）→ 站在广场中间：东、南、西、北四根光柱依次亮起（青、朱、白、玄）→
//       传说里的结界在头顶闪烁，西边的光柱里扑出"白虎之影"，打倒它。
import { makeMap, build as buildLevel, hash } from './lib.js';

export const SCENE = 'xianshan';
const M = makeMap();
export const CELLS = M.CELLS;
const { put, box, clear, disc } = M;

// ---- 山顶平台：外圈岩石、内圈白玉（石英）地面；南边一段台阶下到牌坊前的小平台
disc(0.5, -10, 24, -1, 'stone'); disc(0.5, -10, 24, -2, 'stone'); disc(0.5, -10, 22, -3, 'stone');
disc(0.5, -10, 24, 0, (x, z, d) => (d > 21.5 ? 'grass' : d > 20.5 ? 'jade' : (Math.abs(x - 0.5) < 1.6 || Math.abs(z + 10) < 1.6) ? 'quartz_gold' : (Math.floor(x / 3) + Math.floor(z / 3)) & 1 ? 'quartz' : 'cloud'));
// 南边的前庭（牌坊前）：z 7…16
box(-6, 7, -1, 0, 7, 17, (x, y) => (y === 0 ? (x >= 0 && x <= 1 ? 'quartz_gold' : 'quartz') : 'stone'));
for (const z of [9, 13]) for (const x of [-5, 6]) { box(x, x, 1, 1, z, z, 'quartz'); put(x, 2, z, 'lantern'); }
// ---- 牌坊（z = 7）：四根朱红柱子、两层飞檐（屋顶 + 金边）、正中一块匾
for (const x of [-5, -2, 3, 6]) box(x, x, 1, 7, 7, 7, 'red_lacquer');
box(-6, 7, 8, 8, 6, 8, 'roof'); box(-7, 8, 8, 8, 7, 7, 'roof'); box(-5, 6, 9, 9, 7, 7, 'gold'); box(-3, 4, 10, 10, 6, 8, 'roof');
box(-1, 2, 6, 7, 7, 7, 'gold');
// ---- 皇城广场四周的楼阁（朱红柱 + 深色屋顶 + 金边），按八个方位摆一圈，留出东南西北四个口
export const HALLS = [];
for (let k = 0; k < 8; k++) {
  const a = (k + 0.5) / 8 * Math.PI * 2, cx = Math.round(0.5 + Math.sin(a) * 16.5), cz = Math.round(-10 - Math.cos(a) * 16.5);
  box(cx - 2, cx + 2, 1, 1, cz - 2, cz + 2, 'quartz');
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) box(cx + dx, cx + dx, 2, 5, cz + dz, cz + dz, 'red_lacquer');
  box(cx - 3, cx + 3, 6, 6, cz - 3, cz + 3, 'roof'); box(cx - 2, cx + 2, 7, 7, cz - 2, cz + 2, 'roof'); box(cx - 1, cx + 1, 8, 8, cz - 1, cz + 1, 'gold');
  for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put(cx + dx, 7, cz + dz, 'gold');
  HALLS.push([cx, cz]);
}
// ---- 四象光柱（广场四个口外各一座台子 + 发光柱）：东 青、南 朱、西 白、北 玄
export const PILLARS = [
  { dir: 'east', name: '青龙', x: 13, z: -10, block: 'glow_cyan', color: '#5ff0d0' },
  { dir: 'south', name: '朱雀', x: 0, z: 7, y0: 11, block: 'glow_red', color: '#ff5040' },     // 南边的那一道光在牌坊顶上（不挡路）
  { dir: 'west', name: '白虎', x: -12, z: -10, block: 'glow_white', color: '#f0f4ff' },
  { dir: 'north', name: '玄武', x: 0, z: -22, block: 'glow_purple', color: '#7a60ff' },
];
for (const p of PILLARS) { const y0 = p.y0 ?? 2; if (!p.y0) disc(p.x + 0.5, p.z + 0.5, 2.2, 1, 'jade'); box(p.x, p.x + (p.y0 ? 1 : 0), y0, y0 + 2, p.z, p.z, p.block); p.y = y0 + 1.6; }
// 中间的香炉
box(0, 1, 1, 1, -11, -10, 'gold'); put(0, 2, -11, 'lantern'); put(1, 2, -10, 'lantern');
// ---- 远处的浮山（几座小岛，各有一座塔）
for (const [cx, cz, r, h] of [[-40, -30, 7, 12], [44, -18, 6, 9], [-30, 30, 5, 6], [36, 28, 6, 14], [0, -58, 9, 16]]) {
  for (let y = -6; y <= 0; y++) disc(cx, cz, r * (1 - (0 - y) * 0.13), y - h / 2 | 0, y === 0 ? 'grass' : 'stone');
  const ty = 1 - (h / 2 | 0);
  for (let y = ty; y < ty + h; y++) box(cx - 1, cx + 1, y, y, cz - 1, cz + 1, (y - ty) % 3 === 2 ? 'roof' : 'red_lacquer');
}
void hash; void clear;

export const START = [0.5, 1, 15.5];
export const START_YAW = 0;
export const MOBS = [
  { id: 'y1', kind: 'minion', name: '山间小妖', pos: [-6.5, 1, -6.5], hp: 14 },
  { id: 'y2', kind: 'minion', name: '山间小妖', pos: [7.5, 1, -7.5], hp: 14 },
  { id: 'tiger', kind: 'beast', name: '白虎之影', pos: [-12.5, 1, -10.5], hp: 70, boss: true, poseAs: 'beast', barColor: '#e8f0ff', barBack: '#2a3040' },
];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk, fight } = K;
  me.look(A.t0, { yaw: 0, pitch: 0.18, w: 2, vmax: 1 });
  // 选种族（屏幕上的菜单），选中战神族（抗火）
  G.marks.menu0 = sec('X02') + 0.2;
  G.marks.pick = A.w('X04', '战神族') + 0.2;
  G.marks.fire = A.w('X04', '抗火');
  G.marks.menu1 = G.marks.fire + 0.9;
  walk(sec('X02') + 0.6, [[0.5, 10.5]], { pitch: 0.1, look: { yaw: 0, pitch: 0.12, w: 1.6, vmax: 0.8 } });
  // 穿过牌坊进广场
  walk(sec('X04') + 0.3, [[0.5, 4], [0.5, -4.5]], { pitch: 0.02 });
  // 两只小妖从两边扑过来
  const f1 = fight('y1', sec('X05') + 0.9, [0, 0.5, 0.95], [0.6], { lead: 1.4, dist: 1.4, mobGait: 'sprint' });
  const f2 = fight('y2', f1 + 0.5, [0, 0.5, 0.95], [], { lead: 1.1, dist: 1.4, mobGait: 'sprint' });
  walk(f2 + 0.3, [[0.5, -9.5]], { pitch: 0.05 });
  // 东、南、西、北：转头看四根光柱依次亮起来
  const dirT = { east: A.w('X06', '东边'), south: A.w('X06', '南边'), west: A.w('X06', '西边'), north: A.w('X06', '北边') };
  G.pillarAt = {};
  for (const p of PILLARS) { me.look(dirT[p.dir] - 0.35, { at: [p.x + 0.5, p.y, p.z + 0.5], w: 3.2, vmax: 3.6 }); G.pillarAt[p.dir] = dirT[p.dir] + 0.15; }
  me.look(A.w('X07', '一个不少'), { yaw: 0, pitch: 0.55, w: 2, vmax: 1.2 });
  // 传说：结界在头顶闪烁；西边的光柱里扑出白虎之影
  G.marks.barrier = A.w('X08', '结界') - 0.4;
  G.marks.tigerIn = sec('X08') + 0.1;
  me.look(G.marks.tigerIn + 0.3, { at: G.tiger, w: 3, vmax: 2.4 });
  const ft = fight('tiger', sec('X08') + 1.8, [0, 0.5, 1.0, 1.55], [0.3, 1.25], { lead: 1.3, mobGait: 'sprint', dist: 2.0, myDist: 2.6, power: 3, up: 3.2, dmg: [15, 16, 18, 21] });
  G.marks.tigerDie = ft;
  me.look(ft + 0.9, { yaw: 0, pitch: 0.5, w: 1.6, vmax: 1 });
  G.marks.clear = ft + 0.8;
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
