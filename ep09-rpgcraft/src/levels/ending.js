// 场景 11：ending（回到晨光中的村庄、村长换台词 quest=2、最后一次温和掀开地板总结收尾）
import { build as buildLevel } from './lib.js';
import { getRpgMap } from '../rpgmap.js';

export const SCENE = 'ending';
const MAP = getRpgMap();
export const CELLS = MAP.CELLS;
export const START = [0.5, 1, -23.5];
export const START_YAW = 0;
export const MOBS = [];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk } = K;
  const t0 = A.t0;
  const elder = MAP.ANCHORS.elder;

  me.hold(t0, 'sword_ember');
  // E01: 回到晨光村庄走到村长面前，任务分数变 2
  walk(t0 + 0.2, [[0.5, -26.8]], { look: { at: [elder[0], 2.3, elder[2]], w: 2.2, vmax: 1.2 } });
  G.marks.questDone = A.w('E01', '2') - 0.15;
  G.marks.bpOutro = sec('E03') - 0.25;
  G.marks.titleEnd = sec('E04') - 0.1;
  G.marks.clear = Math.min(A.t1 - 1.3, sec('E04') + 0.3);
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
