// 地图大厅：一座圆形的石头大厅，北边一圈五道门（按年代从左到右：大宅、纪念碑、仙山、亡灵、神殿），中间一块台子（结尾的名单从这里升起来）。
// 开场蒙太奇最后穿过光门落到大厅南边 → 走到中间、环顾五道门 → 走向第一道门。
// 每一关开头的 1.6 秒用这里的镜头（上一道门亮起来、镜头推向下一道门），结尾五道门全亮。
import { makeMap, build as buildLevel, hash } from './lib.js';

export const SCENE = 'hub';
const M = makeMap();
export const CELLS = M.CELLS;
const { put, box, clear, disc } = M;

// 地面：深色石头 + 一圈金边 + 中间的台子
disc(0, 0, 16.5, -1, 'stone_dark');
disc(0, 0, 16.5, 0, (x, z, d) => (d > 15.2 ? 'stone_dark' : d > 14.2 ? 'gold' : Math.abs(d - 6) < 0.5 ? 'gold' : (Math.floor(x / 2) + Math.floor(z / 2)) & 1 ? 'stone' : 'cobble'));
disc(0, 0, 2.6, 1, 'stone_dark'); disc(0, 0, 1.6, 2, 'gold');
// 外墙：一圈柱子（每根 2×2，高 9），柱顶连成环，柱子之间挂灯
export const PILLARS = [];
for (let k = 0; k < 16; k++) {
  const a = (k / 16) * Math.PI * 2, x = Math.round(Math.sin(a) * 15.6), z = Math.round(-Math.cos(a) * 15.6);
  if (Math.abs(a - Math.PI) < 0.45) continue;       // 南边留一个口（落地的光门）
  box(x - 1, x, 1, 9, z - 1, z, (xx, y) => (y === 9 ? 'gold' : y % 4 === 0 ? 'cobble' : 'stone_dark'));
  put(x, 5, z + (z > 0 ? -1 : 1), 'lantern');
  PILLARS.push([x, z]);
}
disc(0, 0, 16.5, 10, (x, z, d) => (d > 14.6 ? 'stone_dark' : null));
// 五道门：北边一条弧（半径 12，−60°…+60°），每道门 3 宽 4 高，门框用这一关的主题材质
export const DOOR_IDS = ['mansion', 'ctm', 'xianshan', 'undead', 'drehmal'];
const FRAME = { mansion: 'dark_planks', ctm: 'obsidian', xianshan: 'wool_red', undead: 'bricks', drehmal: 'sandstone' };
export const DOORS = DOOR_IDS.map((id, k) => {
  const a = ((k - 2) * 30) * Math.PI / 180, cx = Math.sin(a) * 12, cz = -Math.cos(a) * 12;
  const x = Math.round(cx), z = Math.round(cz);
  // 门框：两根柱 + 横梁（朝向大厅中心；门洞 3 宽 4 高）——用轴对齐的方块近似，按角度落在格子上
  const nx = Math.round(Math.cos(a)), nz = Math.round(Math.sin(a));                 // 沿门的宽度方向
  for (let s = -2; s <= 2; s++) for (let y = 1; y <= 5; y++) { const edge = Math.abs(s) === 2 || y === 5; if (edge) put(x + nx * s, y, z + nz * s, FRAME[id]); }
  put(x + nx * -2, 6, z + nz * -2, 'gold'); put(x + nx * 2, 6, z + nz * 2, 'gold'); put(x, 6, z, 'gold');
  // 门前的台阶
  for (let s = -1; s <= 1; s++) put(x + nx * s + Math.round(-Math.sin(a) * -1), 0, z + nz * s + Math.round(Math.cos(a) * -1), 'gold');
  return { id, k, a, x, z, cx, cz, front: [cx * (10 / 12), cz * (10 / 12)] };
});
// 门洞里不是实心的（光幕在场景里画），走得进去
for (const d of DOORS) { const nx = Math.round(Math.cos(d.a)), nz = Math.round(Math.sin(d.a)); for (let s = -1; s <= 1; s++) for (let y = 1; y <= 4; y++) M.del(d.x + nx * s, y, d.z + nz * s); }
// 南边的入口（开场落地的光门）
export const ENTRY = [0.5, 1, 14.5];
box(-2, 2, 1, 1, 15, 16, 'stone_dark');
clear(-1, 1, 1, 1, 15, 16);
// 零星的装饰：中间台子四周四个火盆（发光方块）
for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { put(x, 1, z, 'cobble'); put(x, 2, z, 'lantern'); }
void hash;

export const START = [0.5, 1, 11.5];
export const START_YAW = 0;
export const MOBS = [];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk } = K;
  // 开场（open 场景）：镜头是过场，不看我；O01 的时候我已经站在入口里面
  me.look(0, { yaw: 0, pitch: 0.12, w: 2, vmax: 1 });
  walk(sec('H01') - 0.2, [[0.5, 7.5]], { pitch: 0.05 });
  // 环顾五道门：从左（第一道）扫到右（第五道）
  me.look(sec('H01') + 0.6, { at: [DOORS[0].cx, 3, DOORS[0].cz], w: 1.6, vmax: 0.8 });
  me.look(A.w('H01', '也没有') - 0.2, { at: [DOORS[4].cx, 3, DOORS[4].cz], w: 1.4, vmax: 0.9 });
  // “可玩家自己做的地图里……今天，一道门一道门地走进去看看”：转向第一道门，边说边走过去
  me.look(sec('H02') + 0.2, { at: [DOORS[0].cx, 2.4, DOORS[0].cz], w: 2.2, vmax: 1.2 });
  const f = DOORS[0].front;
  walk(sec('H02') + 0.9, [[f[0] * 0.5 + 0.25, f[1] * 0.5 + 3.5], [f[0], f[1]]], { pitch: 0.02, look: { at: [DOORS[0].cx, 2.4, DOORS[0].cz], w: 3, vmax: 1.6 } });
  me.act(A.S('hub').end - 1.7, 'enter', { look: { at: [DOORS[0].cx, 2.4, DOORS[0].cz], w: 3 }, dur: 0.3 });
  G.marks.arrive = () => me.when('enter');
  G.marks.clear = () => me.when('enter');
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
