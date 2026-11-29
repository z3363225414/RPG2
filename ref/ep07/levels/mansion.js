// 第一道门 · 致敬 Herobrine's Mansion（原创的地图，只取"夜里的大宅、一间间探索、地牢里打 Boss"的大意，不仿原图的建筑和角色）。
// 动线：月夜的院子 → 大门 → 门厅（墙边的命令方块亮起来）→ 书架墙滑开（密道）→ 拉杆 → 宝箱换钻石剑 → 楼梯下地牢 →
//       两只蜘蛛、一只骷髅 → Boss 厅：白眼的"大宅之主"现身，三刀就倒（旁白："他反而是最好打的一个"）。
import { makeMap, build as buildLevel, hash } from './lib.js';

export const SCENE = 'mansion';
const M = makeMap();
export const CELLS = M.CELLS;
const { put, box, clear, disc } = M;

// ---- 院子：草地、碎石路、枯树、铁栏杆
disc(0.5, 4, 40, -1, 'dirt');
disc(0.5, 4, 40, 0, (x, z) => (x >= 0 && x <= 1 && z >= 1 && z <= 16 ? 'cobble' : hash(x, z) < 0.12 ? 'mossy_cobble' : 'grass'));
for (const [x, z] of [[-7, 9], [9, 11], [-12, 4], [13, 3]]) { box(x, x, 1, 5, z, z, 'log'); put(x - 1, 4, z, 'log'); put(x + 1, 5, z, 'log'); }
for (let x = -14; x <= 15; x++) if (x < -1 || x > 2) put(x, 1, 17, 'fence');
// ---- 大宅：外墙深色木板 + 原木柱，三层高，尖顶；窗户（玻璃）
const X0 = -11, X1 = 12, Z0 = 0, Z1 = -14;
box(X0, X1, 0, 0, Z0, Z1, 'dark_planks');
box(X0, X1, 1, 9, Z0, Z1, (x, y, z) => (x === X0 || x === X1 || z === Z0 || z === Z1 ? ((x - X0) % 6 === 0 || (z - Z1) % 7 === 0 ? 'log' : y === 5 ? 'log' : 'dark_planks') : null));
for (let y = 10; y <= 15; y++) box(X0 - 1 + (y - 10), X1 + 1 - (y - 10), y, y, Z0 + 1, Z1 - 1, 'roof');
box(X0, X1, 5, 5, Z0, Z1, (x, y, z) => (x === X0 || x === X1 || z === Z0 || z === Z1 ? 'log' : 'dark_planks'));       // 二楼地板（门厅上方是天花板）
for (const x of [-8, -5, 4, 7, 10]) for (const y of [2, 7]) { put(x, y, Z0, 'glass'); put(x, y + 1, Z0, 'glass'); }
// 塔楼（东边）
box(9, 12, 10, 17, 1, -2, (x, y, z) => (x === 9 || x === 12 || z === 1 || z === -2 ? 'dark_planks' : null)); for (let y = 18; y <= 21; y++) box(9 + (y - 18) * 0.5 | 0, 12 - ((y - 18) * 0.5 | 0), y, y, 1 - ((y - 18) * 0.5 | 0), -2 + ((y - 18) * 0.5 | 0), 'roof');
put(10, 14, 1, 'glass'); put(11, 14, 1, 'glass');
// 大门
clear(0, 1, 1, 3, Z0, Z0);
// ---- 门厅：红地毯、两排柱子、墙上的灯、墙边的命令方块
box(X0 + 1, X1 - 1, 0, 0, Z0 - 1, Z1 + 1, (x, y, z) => (x >= 0 && x <= 1 ? 'wool_red' : (x + z) & 1 ? 'dark_planks' : 'planks'));
for (const z of [-3, -7, -11]) for (const x of [-4, 5]) box(x, x, 1, 4, z, z, 'log');
for (const z of [-2, -6, -10]) { put(X0 + 1, 3, z, 'lantern'); put(X1 - 1, 3, z, 'lantern'); }
export const CMD = [-3, 1, -5];
put(...CMD, 'cmd');
// ---- 北墙的书架（中间两格是密道的门：书架滑开）
box(X0 + 1, X1 - 1, 1, 4, Z1, Z1, 'bookshelf');
export const GATES = {};
for (let x = 0; x <= 1; x++) for (let y = 1; y <= 2; y++) GATES[`${x},${y},${Z1}`] = 'secret';
// 两边房间的书架
for (const z of [-2, -4, -6, -8]) { box(X0 + 1, X0 + 1, 1, 3, z, z, 'bookshelf'); box(X1 - 1, X1 - 1, 1, 3, z, z, 'bookshelf'); }
// ---- 密道：书架后面一条窄走廊（拉杆、宝箱）→ 往下的楼梯
box(-2, 3, 0, 0, Z1 - 1, -20, 'stone_dark'); box(-2, 3, 4, 4, Z1 - 1, -20, 'stone_dark');
box(-2, -2, 1, 3, Z1 - 1, -20, 'mossy_cobble'); box(3, 3, 1, 3, Z1 - 1, -20, 'mossy_cobble');
export const LEVER = [2, 2, -16];
export const CHEST = [-1, 1, -18];
put(-1, 3, -16, 'lantern');
// 楼梯：z = −21 起每格往下一层，到 y = −6
for (let k = 0; k <= 6; k++) { const z = -21 - k; clear(-1, 2, -k, 2 - k, z, z); box(-2, 3, -1 - k, -1 - k, z, z, 'stone_dark'); box(-2, 3, -k + 3, 4, z, z, 'stone_dark'); box(-2, -2, -k, 3 - k, z, z, 'mossy_cobble'); box(3, 3, -k, 3 - k, z, z, 'mossy_cobble'); }
// ---- 地牢走廊：z −28…−40，地面 y = −7（站在 −6），两边墙、顶，墙上挂灯，蛛网角落里的刷怪笼
box(-3, 4, -7, -7, -28, -40, (x, y, z) => (hash(x, z) < 0.3 ? 'mossy_cobble' : 'cobble'));
box(-3, 4, -2, -2, -28, -40, 'stone_dark');
box(-3, -3, -6, -3, -28, -40, (x, y, z) => (hash(y, z) < 0.25 ? 'mossy_cobble' : 'cobble')); box(4, 4, -6, -3, -28, -40, (x, y, z) => (hash(y + 3, z) < 0.25 ? 'mossy_cobble' : 'cobble'));
for (const z of [-30, -35, -39]) { put(-3, -4, z, 'lantern'); put(4, -4, z, 'lantern'); }
export const SPAWNER = [-2, -6, -33];
put(...SPAWNER, 'spawner');
// ---- Boss 厅：一间大圆厅（半径 8），地面 y = −7，中间一圈金边，四根柱子，顶很高
disc(0.5, -49, 9.5, -7, (x, z, d) => (Math.abs(d - 4) < 0.5 ? 'gold' : d > 8.6 ? 'stone_dark' : 'blackstone'));
disc(0.5, -49, 9.5, 2, 'stone_dark');
for (let y = -6; y <= 1; y++) disc(0.5, -49, 9.5, y, (x, z, d) => (d > 8.6 && !(x >= -1 && x <= 2 && z > -42) ? (y % 3 === 0 ? 'cobble' : 'stone_dark') : null));
box(-3, 4, -6, -3, -41, -41, null); clear(-2, 3, -6, -3, -41, -41);
for (const [x, z] of [[-4, -45], [5, -45], [-4, -53], [5, -53]]) box(x, x, -6, 1, z, z, (xx, y) => (y === -4 || y === 0 ? 'glow_blue' : 'stone_dark'));

export const START = [0.5, 1, 14.5];
export const START_YAW = 0;
export const MOBS = [
  { id: 'sp1', kind: 'spider', name: '洞穴蜘蛛', pos: [1.5, -6, -36.5], hp: 16 },
  { id: 'sp2', kind: 'spider', name: '洞穴蜘蛛', pos: [-0.5, -6, -38.5], hp: 16 },
  { id: 'sk1', kind: 'skeleton', name: '骷髅守卫', pos: [2.5, -6, -45.5], hp: 20 },
  { id: 'boss', kind: 'whiteeye', name: '大宅之主', pos: [0.5, -6, -52.5], hp: 60, boss: true, poseAs: 'boss' },
];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk, fight } = K;
  const t0 = A.t0;
  // 院子：抬头看大宅（闪电照亮窗户）→ 往大门走
  me.look(t0, { yaw: 0, pitch: 0.28, w: 2, vmax: 1 });
  G.marks.bolt1 = A.w('M01', 'Herobrine') - 0.1;
  walk(sec('M02') - 0.2, [[0.5, 6], [0.5, 1.6]], { pitch: 0.08 });
  me.look(A.w('M02', '发布') , { yaw: 0, pitch: 0.12, w: 2, vmax: 1 });
  walk(sec('M03') - 0.3, [[0.5, -2.5]], { pitch: 0.02 });
  // 门厅：墙边的命令方块亮起来
  me.look(A.w('M03', '命令方块') - 0.4, { at: [CMD[0] + 0.5, CMD[1] + 0.5, CMD[2] + 0.5], w: 3, vmax: 1.6 });
  G.marks.cmd = A.w('M03', '命令方块');
  me.look(A.w('M03', '六场') - 0.2, { yaw: 0, pitch: 0.1, w: 2.4, vmax: 1.4 });
  walk(A.w('M03', '六场'), [[0.5, -11.5]], { pitch: 0, look: { yaw: 0, pitch: 0.05, w: 2, vmax: 1.2 } });
  // 书架墙滑开（密道）→ 拉杆 → 宝箱（旁白念"找密道，解谜题，搜刮装备"时一样接一样地发生）
  G.openAt.secret = sec('M04') + 0.35;
  G.marks.secret = G.openAt.secret;
  walk(G.openAt.secret + 0.5, [[0.5, -15.2]], { pitch: -0.05 });
  const tLever = Math.max(A.w('M04', '解谜题'), G.openAt.secret + 1.45);
  me.act(tLever, 'lever', { look: { at: [LEVER[0] + 0.5, LEVER[1] + 0.5, LEVER[2] + 0.5], w: 6, vmax: 3 }, dur: 0.35 });
  walk(tLever + 0.4, [[0.1, -17.2]], { pitch: -0.2, look: { at: [CHEST[0] + 0.5, 1.4, CHEST[2] + 0.5], w: 5, vmax: 2.5 } });
  const tChest = Math.max(A.w('M04', '搜刮'), tLever + 0.95);
  me.act(tChest, 'openChest', { look: { at: [CHEST[0] + 0.5, 1.2, CHEST[2] + 0.5], w: 6 }, dur: 0.9 });
  me.hold(tChest + 0.8, 'sword_diamond');
  G.marks.lever = () => me.when('lever'); G.marks.chest = () => me.when('openChest');
  // 楼梯下地牢（开完箱子就走）
  walk(tChest + 1.0, [[0.5, -20.5], [0.5, -28.6]], { pitch: -0.25 });
  // 两只蜘蛛从走廊深处扑过来、一只骷髅跟在后面
  const tSp = Math.max(sec('M05') + 3.6, tChest + 5.2);
  const f1 = fight('sp1', tSp, [0, 0.5, 1.0], [0.7], { lead: 1.6, mobGait: 'sprint', dist: 1.4 });
  const f2 = fight('sp2', f1 + 0.6, [0, 0.55, 1.05], [], { lead: 1.4, mobGait: 'sprint', dist: 1.4 });
  const f3 = fight('sk1', f2 + 0.9, [0, 0.55, 1.1], [0.4], { lead: 2.6, mobGait: 'sprint' });
  walk(f3 + 0.4, [[0.5, -40.5]], { pitch: 0 });
  // Boss："最后的 Boss，就是 Herobrine"——一道闪电里现身；"有玩家吐槽：他反而是最好打的一个"——三刀就倒
  G.marks.bossIn = A.w('M06', '就是') - 0.2;
  me.look(G.marks.bossIn - 0.4, { at: G.boss, w: 3, vmax: 1.6 });
  const fb = fight('boss', Math.max(f3 + 2.6, A.w('M06', '吐槽') - 0.2), [0, 0.5, 1.05], [0.3], { lead: 1.6, mobGait: 'sprint', dist: 2.4, myDist: 2.6, power: 3, up: 3.5, dmg: [18, 20, 22] });
  G.marks.bossDie = fb;
  me.look(fb + 1.2, { yaw: 0, pitch: 0.15, w: 1.6, vmax: 1.0 });
  G.marks.clear = fb + 1.0;
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, GATES, plan }, duration, A);
