// 第五道门 · 致敬 Drehmal（原创地图，只取"一整座手工搭的大岛、各种地貌、守在固定位置的敌人、传说级武器、写在书里的历史"的大意，不仿原图的地形、建筑和角色）。
// 动线：过场——日落时飞越整座岛（沙漠、雪山、丛林、红岩、平原）→ 落到中间高台的神殿前 → 石像守卫醒来（守在原地，我走过去才动）→ 拿到传说级的武器 →
//       读台子上的书（岛的历史）→ 走到高台边上看整座岛。
import { makeMap, build as buildLevel, hash } from './lib.js';

export const SCENE = 'drehmal';
const M = makeMap();
export const CELLS = M.CELLS;
const { put, box, disc } = M;

const R = 72;                                   // 岛的半径（格）
const n2 = (x, z) => Math.sin(x * 0.11 + Math.sin(z * 0.07) * 1.7) * 0.5 + Math.sin(z * 0.09 - x * 0.04) * 0.5;
// 地貌按方位分：北 雪山、东 丛林、南 红岩、西 沙漠，中间高台
export function biomeAt(x, z) { const a = Math.atan2(x, -z); if (Math.hypot(x, z) < 20) return 'plain'; if (a > -0.8 && a <= 0.8) return 'snow'; if (a > 0.8 && a <= 2.3) return 'jungle'; if (a > 2.3 || a <= -2.3) return 'mesa'; return 'desert'; }
export function heightAt(x, z) {
  const d = Math.hypot(x, z) + 6 * n2(x * 0.5, z * 0.5);
  if (d > R) return -3;
  const coast = Math.min(1, (R - d) / 14);
  const b = biomeAt(x, z);
  let h = 2 + 5 * coast + 3 * n2(x, z) * coast;
  if (b === 'snow') h += coast * (10 + 14 * Math.abs(n2(x * 0.6, z * 0.6)));
  if (b === 'mesa') h += coast * (Math.abs(n2(x * 0.4, z * 0.8)) > 0.4 ? 6 : 2) * Math.min(1, Math.max(0, (Math.hypot(x, z) - 26) / 12));
  if (b === 'desert') h = 2 + 3 * coast + 2 * n2(x * 0.7, z * 0.7);
  const dc = Math.hypot(x, z + 6);
  if (dc < 15) h = 10; else if (dc < 24) h = Math.max(h, 10 - (dc - 15) * 0.9);
  return Math.round(h);
}
const TOP = { snow: 'snow', jungle: 'grass', mesa: 'clay', desert: 'sandstone', plain: 'grass' };
const SUB = { snow: 'stone', jungle: 'dirt', mesa: 'clay', desert: 'sandstone', plain: 'dirt' };
for (let x = -R - 8; x <= R + 8; x++) for (let z = -R - 8; z <= R + 8; z++) {
  const h = heightAt(x, z); if (h < 0) continue;
  const b = biomeAt(x, z), top = h <= 2 && b !== 'snow' ? 'sandstone' : TOP[b];
  put(x, h, z, top);
  for (let y = h - 1; y >= Math.max(-2, h - 4); y--) put(x, y, z, y < h - 2 ? 'stone' : SUB[b]);
  // 丛林里的树、雪山上的云杉（简单的柱 + 叶）
  if ((b === 'jungle' && hash(x, z) < 0.035) || (b === 'snow' && hash(x * 2, z) < 0.012 && h < 22)) {
    const th = b === 'jungle' ? 6 : 5; box(x, x, h + 1, h + th, z, z, 'log');
    for (let dy = 0; dy <= 2; dy++) disc(x + 0.5, z + 0.5, 2.6 - dy * 0.8, h + th - 1 + dy, b === 'snow' ? 'snow' : 'leaves');
  }
}
// ---- 中间高台上的神殿（地面 y = 10，站在 11）：白玉 + 金边的平台、八根柱子、尽头的祭坛（放着传说级的武器）
disc(0.5, -6.5, 14, 10, (x, z, d) => (d > 13 ? 'quartz_gold' : (x + z) & 1 ? 'quartz' : 'sandstone'));
for (const [x, z] of [[-6, -2], [7, -2], [-6, -8], [7, -8], [-6, -14], [7, -14], [-3, -17], [4, -17]]) box(x, x, 11, 17, z, z, (xx, y) => (y === 17 ? 'gold' : 'quartz'));
box(-7, 8, 18, 18, -1, -18, (x, y, z) => (x === -7 || x === 8 || z === -1 || z === -18 ? 'quartz_gold' : null));
export const ALTAR = [0, 11, -15];
box(0, 1, 11, 11, -15, -16, 'quartz_gold'); put(0, 12, -15, 'gold'); put(1, 12, -15, 'gold');
export const SWORD = [1.0, 13.6, -14.6];
export const LECTERN = [5, 11, -11];
put(...LECTERN, 'dark_planks');
export const BEAM = [0.5, 19, -15.5];

export const START = [0.5, 11, 4.5];
export const START_YAW = 0;
export const MOBS = [
  { id: 'golem', kind: 'golem', name: '神殿守卫', pos: [0.5, 11, -10.5], hp: 64, boss: true, poseAs: 'boss', barColor: '#5ff0ff', barBack: '#10303a' },
];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk, fight } = K;
  // 过场（D01–D02）：镜头飞越整座岛，第一人称从 D03 开始
  G.marks.fly1 = sec('D03') - 0.4;
  me.look(A.t0, { yaw: 0, pitch: 0.05, w: 2, vmax: 1 });
  // 守卫守在原地：我走近它才醒（"守在固定的地方"）
  walk(sec('D03') + 0.2, [[0.5, -4.6]], { pitch: 0.1, look: { at: G.golem, w: 3, vmax: 1.6 } });
  G.marks.wake = A.w('D03', '固定的地方') - 0.3;
  const fg = fight('golem', Math.max(A.w('D03', '固定的地方') + 0.4, sec('D03') + 2.2), [0, 0.55, 1.1, 1.7], [0.35, 1.3], { lead: 0.6, dist: 2.6, myDist: 2.9, power: 2.2, up: 3, dmg: [14, 16, 15, 19] });
  // 拿起传说级的武器
  walk(fg + 0.6, [[0.5, -12.6]], { pitch: 0.05, look: { at: [SWORD[0], SWORD[1], SWORD[2]], w: 3, vmax: 1.6 } });
  const tTake = Math.max(A.w('D03', '传说级') , fg + 2.6);
  me.act(tTake, 'take', { look: { at: SWORD, w: 6 }, dur: 0.6 });
  me.hold(tTake + 0.4, 'sword_sun');
  G.marks.take = () => me.when('take');
  // 读书台上的书（岛的历史）
  walk(Math.max(sec('D04'), tTake + 0.8), [[3.6, -11.4]], { pitch: -0.2, look: { at: [LECTERN[0] + 0.5, 11.8, LECTERN[2] + 0.5], w: 4, vmax: 2 } });
  const tRead = Math.max(A.w('D04', '写在') - 0.2, tTake + 1.8);
  me.act(tRead, 'read', { look: { at: [LECTERN[0] + 0.5, 11.9, LECTERN[2] + 0.5], w: 6 }, dur: 1.6 });
  G.marks.read = () => me.when('read');
  // 走到高台南边，看整座岛（"开放世界的冒险"）
  walk(sec('D05') + 0.2, [[0.5, -2], [0.5, 5.5]], { pitch: -0.05 });
  me.look(A.w('D05', '开放世界') - 0.4, { yaw: Math.PI * 0.1, pitch: -0.12, w: 1.6, vmax: 0.9 });
  me.look(sec('D06') + 0.4, { yaw: -Math.PI * 0.15, pitch: -0.08, w: 1.4, vmax: 0.8 });
  G.marks.clear = Math.min(A.S('drehmal').end - 1.2, sec('D06') + 2.6);
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
