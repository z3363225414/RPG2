// 第二道门 · 致敬 Vechs 的 Super Hostile（"完成纪念碑"CTM 类型）。原创地图，只取"纪念碑上空着的羊毛格、刷怪笼和岩浆中间找羊毛"的大意。
// 动线：熔岩洞窟入口的大厅（西墙上的胜利纪念碑：16 格羊毛已经填了 15 格，下面三格金属块）→ 往北过熔岩湖上的窄桥（两边刷怪笼冒出僵尸、骷髅）→
//       尽头的台座拿到最后一块羊毛 → 过场：羊毛飞回纪念碑、最后一格填上、金光冲天。
import { makeMap, build as buildLevel, hash } from './lib.js';

export const SCENE = 'ctm';
const M = makeMap();
export const CELLS = M.CELLS;
const { put, box, clear, disc } = M;

const rock = (x, y, z) => { const h = hash(x * 3 + y, z * 5 - y); return h < 0.18 ? 'blackstone' : h < 0.22 ? 'obsidian' : 'netherrack'; };
// ---- 入口大厅：x −6…7，z 4…−8，地面 y = 0，洞顶 y = 9（不规则）
box(-7, 8, -1, 0, 5, -9, (x, y) => (y === 0 ? 'blackstone' : 'netherrack'));
box(-7, -7, 1, 9, 5, -9, rock); box(8, 8, 1, 9, 5, -9, rock); box(-7, 8, 1, 9, 5, 5, rock);
for (let x = -7; x <= 8; x++) for (let z = 5; z >= -9; z--) { const h = 8 + Math.floor(hash(x, z) * 3); box(x, x, h, 11, z, z, rock); }
// ---- 胜利纪念碑（西墙）：底座黑曜石，上面两排各 8 格羊毛，下面一排铁、金、钻石块；每一格嵌在石英框里
export const WOOLS = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'];
export const SLOTS = [];                    // [x, y, z, 颜色]：x = −6（嵌在墙里，朝东）
box(-6, -6, 1, 1, -1, -10, 'obsidian');
box(-6, -6, 2, 6, -1, -10, 'quartz');
WOOLS.forEach((c, i) => { const z = -2 - (i % 8), y = i < 8 ? 5 : 4; SLOTS.push([-6, y, z, c]); put(-6, y, z, 'wool_' + c); });
export const LAST = SLOTS.find(s => s[3] === 'purple');        // 最后一块：紫色
M.del(LAST[0], LAST[1], LAST[2]); put(LAST[0], LAST[1], LAST[2], 'stone_dark');   // 空着的格子（深色）
[['iron', -4], ['gold', -5], ['diamond', -6]].forEach(([b, z]) => put(-6, 3, z, b));
for (const z of [-1, -10]) box(-6, -6, 7, 7, z, z, 'glow_gold');
// 大厅里的灯（发光的黑石柱）
for (const [x, z] of [[-3, 2], [5, 2], [5, -6]]) { box(x, x, 1, 3, z, z, 'blackstone'); put(x, 4, z, 'lantern'); }
// ---- 通往洞窟的口子（北墙 z = −9）
clear(-1, 2, 1, 4, -9, -9);
// ---- 熔岩洞窟：z −10…−40，岩浆湖（y = 0），中间一条两格宽的黑石桥（y = 0，站在 y = 1），两岸是岩壁；洞顶很高
for (let z = -10; z >= -40; z--) {
  const half = 9 + Math.floor(3 * Math.sin(z * 0.31));
  for (let x = -half; x <= half + 1; x++) {
    put(x, -1, z, 'netherrack');
    const bridge = x >= 0 && x <= 1;
    put(x, 0, z, bridge ? 'blackstone' : Math.abs(x - 0.5) > half - 1.5 ? 'netherrack' : 'lava');
  }
  box(-half - 1, -half - 1, 0, 14, z, z, rock); box(half + 2, half + 2, 0, 14, z, z, rock);
  for (let x = -half - 1; x <= half + 2; x++) { const h = 13 + Math.floor(hash(x * 7, z) * 4); box(x, x, h, 17, z, z, rock); }
}
// 桥边的小柱子和栏杆缺口
for (let z = -12; z >= -36; z -= 6) { put(-1, 1, z, 'blackstone'); put(2, 1, z, 'blackstone'); put(-1, 2, z, 'lantern'); }
// 岩浆瀑布（从洞壁上流下来，两道）
export const FALLS = [[-8, -18], [9, -27]];
for (const [x, z] of FALLS) box(x, x, 1, 12, z, z, 'lava');
// 刷怪笼：两边各两个，架在岩柱上
export const SPAWNERS = [[-3, 2, -17], [4, 2, -21], [-3, 2, -26], [4, 2, -30]];
for (const [x, y, z] of SPAWNERS) { box(x, x, 0, y - 1, z, z, 'blackstone'); put(x, y, z, 'spawner'); }
// ---- 尽头：一块圆形的平台，中间的台座上放着最后一块羊毛
disc(0.5, -41, 4.5, 0, 'blackstone'); disc(0.5, -41, 4.5, -1, 'netherrack');
box(0, 1, 1, 1, -41, -42, 'quartz_gold');
export const PEDESTAL = [0.5, 2.3, -41.0];
for (const [x, z] of [[-3, -39], [4, -39], [-3, -44], [4, -44]]) { box(x, x, 1, 3, z, z, 'obsidian'); put(x, 4, z, 'glow_purple'); }

export const START = [1.5, 1, 1.5];
export const START_YAW = -Math.PI / 2;            // 朝西：一进门就看见纪念碑
export const MOBS = [
  { id: 'z1', kind: 'zombie', name: '刷怪笼僵尸', pos: [-1.5, 1, -17.5], hp: 20 },
  { id: 'z2', kind: 'zombie', name: '刷怪笼僵尸', pos: [2.5, 1, -21.5], hp: 20 },
  { id: 's1', kind: 'skeleton', name: '刷怪笼骷髅', pos: [0.5, 1, -30.5], hp: 20 },
];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk, fight } = K;
  // 大厅：看纪念碑（16 格羊毛，空着一格）
  me.look(A.t0, { at: [-5.5, 4.2, -5], w: 2, vmax: 1 });
  walk(sec('C02') - 0.4, [[0.0, -3.2]], { look: { at: [-5.5, 4.5, -5], w: 2.4, vmax: 1.2 } });
  me.look(A.w('C03', '空位'), { at: [LAST[0] + 1, LAST[1] + 0.5, LAST[2] + 0.5], w: 3, vmax: 1.4 });
  me.look(A.w('C03', '老图里') , { at: [-5.5, 3.5, -5], w: 2.4, vmax: 1.2 });
  // 进洞窟：过桥（刷怪笼冒出僵尸）
  walk(sec('C04') - 0.6, [[0.5, -8], [0.5, -14.5]], { pitch: -0.08 });
  G.spawn = { z1: A.w('C04', '刷怪笼') - 0.4, z2: A.w('C04', '刷怪笼') + 0.2, s1: sec('C05') - 1.6 };
  const f1 = fight('z1', Math.max(A.w('C04', '刷怪笼') + 0.8, sec('C04') + 2.4), [0, 0.55, 1.1], [0.8], { lead: 1.1, dist: 1.5 });
  const f2 = fight('z2', f1 + 0.6, [0, 0.55, 1.05], [], { lead: 1.0, dist: 1.5 });
  // 骷髅在桥那头放箭（第一箭擦过，第二箭射中），我冲过去
  walk(f2 + 0.3, [[0.5, -22]], { pitch: -0.05 });
  const tg = f2 + 2.4;
  G.shots = [{ t: tg - 1.9, from: 's1', hit: false, to: [1.6, 1.0, -21.2] }, { t: tg - 0.8, from: 's1', hit: true }];
  for (const sh of G.shots) if (sh.hit) { const ta = sh.t + 0.3; me.hurtBy(ta, G.s1, { power: 2.6, up: 3.2 }); K.hits.push([ta, 's1', 'me', 2]); sh.tHit = ta; }
  G.s1.look(tg - 3, { at: me, w: 4 });
  const f3 = fight('s1', tg, [0, 0.55, 1.1], [], { lead: 0.6, power: 8, up: 6 });
  G.marks.whirl = f3;
  // 尽头：拿羊毛（"完成纪念碑"）
  walk(f3 + 0.5, [[0.5, -36], [0.5, -39.2]], { pitch: 0, look: { at: [PEDESTAL[0], PEDESTAL[1], PEDESTAL[2]], w: 3, vmax: 1.6 } });
  const tPick = Math.max(A.w('C05', '完成') , f3 + 3.4);
  me.act(tPick, 'pickup', { look: { at: PEDESTAL, w: 6 }, dur: 0.6 });
  me.look(tPick + 0.8, { yaw: Math.PI, pitch: -0.05, w: 2.2, vmax: 1.4 });
  G.marks.pick = () => me.when('pickup');
  // 过场：羊毛飞回纪念碑（C06 开头）、最后一格填上（C07 开头）
  G.marks.cutIn = () => Math.max(sec('C06') - 0.3, me.when('pickup') + 1.2);
  G.marks.fill = sec('C07') + 0.2;
  G.marks.clear = G.marks.fill + 0.6;
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
