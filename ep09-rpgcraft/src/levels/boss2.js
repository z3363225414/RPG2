// 场景 10：boss2（二阶段方块展示实体法阵预警 → 1 秒后 /damage 冲击波 → 终结击败 + /playsound + /title）
import { build as buildLevel } from './lib.js';
import { getRpgMap } from '../rpgmap.js';

export const SCENE = 'boss2';
const MAP = getRpgMap();
export const CELLS = MAP.CELLS;
export const START = [0.5, 1, -112.5];
export const START_YAW = 0;
export const MOBS = [
  { id: 'boss', kind: 'boss', name: '灰烬王', pos: [0.5, 1, -119.5], hp: 145, boss: true, poseAs: 'boss', barColor: '#d62828', barBack: '#441014', barFrom: -1 },
];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk, fight } = K;
  const t0 = A.t0;

  me.hold(t0, 'sword_ember');
  me.look(t0, { at: G.boss, w: 2.5, vmax: 1.5 });

  // S01–S02: 二阶段法阵在地上亮起旋转预警，玩家后撤一步避开中心
  const tWarn = Math.max(A.w('S01', '法阵') - 0.1, t0 + 0.45);
  G.marks.runeWarn = tWarn;
  G.mobs[0].roar = tWarn - 0.1;
  walk(tWarn + 0.25, [[2.6, -110.2]], { look: { at: G.boss, w: 2.4, vmax: 1.5 } });

  // S03–S05: 亮够一秒后冲击波爆发（/damage 命中擦伤，镜头震动+红闪）
  const tBlast = Math.max(A.w('S03', '受伤') - 0.15, tWarn + 1.25);
  G.marks.runeHit = tBlast;
  me.hurtBy(tBlast, G.boss, { power: 3.4, up: 3.2 });
  K.hits.push([tBlast, 'boss', 'me', 4]);
  G.marks.bpDamage = sec('S04') - 0.1;

  // S06–S07: 冲锋终结灰烬王（4 连斩清空最后 145 血 → /playsound + /title 灰烬王倒下了）
  const tFin = Math.max(sec('S06') - 0.4, tBlast + 1.1);
  const fEnd = fight('boss', tFin, [0.0, 0.52, 1.05, 1.58], [0.32], {
    lead: 0.9, mobGait: 'walk', dist: 2.6, myDist: 2.8,
    power: 3.2, up: 3.8, dmg: [35, 35, 35, 40],
  });
  G.marks.bossDie = fEnd;
  G.marks.titleShow = Math.max(A.w('S07', '灰烬王') - 0.1, fEnd + 0.1);
  me.look(fEnd + 0.9, { yaw: 0, pitch: 0.14, w: 1.6, vmax: 1.0 });
  G.marks.clear = Math.min(A.t1 - 1.2, Math.max(G.marks.titleShow + 0.4, fEnd + 0.8));
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
