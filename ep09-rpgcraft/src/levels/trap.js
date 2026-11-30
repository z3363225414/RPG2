// 场景 6：trap（地牢区域检测 distance=..3、铁栏杆落下、/spawnpoint、40 血僵尸真打、屏障方块显形）
import { build as buildLevel } from './lib.js';
import { getRpgMap } from '../rpgmap.js';

export const SCENE = 'trap';
const MAP = getRpgMap();
export const CELLS = MAP.CELLS;
export const START = [0.5, 1, -48.5];
export const START_YAW = 0;
export const MOBS = [
  { id: 'guard', kind: 'zombie', name: '灰烬守卫', pos: [0.5, 1, -66.5], hp: 40 },
];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk, fight } = K;
  const t0 = A.t0;

  me.hold(t0, 'sword_ember');
  // T01: 走进地牢越过 z=-55 检测线 → 铁栏杆在身后落下，回头看一眼
  walk(t0 + 0.15, [[0.5, -56.2]], { pitch: -0.04 });
  const tTrig = Math.max(A.w('T01', '铁栏杆') - 0.15, t0 + 1.9);
  G.marks.gateDrop = tTrig;
  me.look(tTrig - 0.05, { at: [0.5, 2.3, -51], w: 2.6, vmax: 1.8 });

  // T02: 转回正面，蓝图模式显示地上无压力板、3 格检测环
  me.look(sec('T02') + 0.1, { at: [0.5, 1.3, -55.5], w: 2.4, vmax: 1.7 });
  G.marks.bpTrap = sec('T02') - 0.1;

  // T03: 设置重生点 + 刷出 40 血灰烬守卫
  const tSpawn = Math.max(A.w('T03', '刷怪') - 0.1, sec('T03'));
  G.marks.guardIn = tSpawn;
  G.mobs[0].from = tSpawn;
  G.mobs[0].rise = tSpawn;
  me.look(tSpawn - 0.1, { at: G.guard, w: 3.0, vmax: 1.9 });

  // T04: 真正交手（S7）：僵尸冲上来挥击打中玩家，玩家连砍 4 剑击杀 40 血灰烬守卫
  const tFight = Math.max(sec('T04') + 0.15, tSpawn + 1.0);
  const fEnd = fight('guard', tFight, [0.0, 0.55, 1.1, 1.65], [0.35], {
    lead: 1.1, mobGait: 'sprint', dist: 1.6, myDist: 2.2, dmg: [10, 10, 10, 10],
  });
  G.marks.guardDie = fEnd;

  // T05: 转向东侧隐藏金币壁龛，露出看不见的“屏障方块”
  const tBar = Math.max(sec('T05') - 0.15, fEnd + 0.45);
  walk(tBar, [[1.2, -59.0]], { look: { at: [3.8, 2.1, -59.0], w: 2.4, vmax: 1.6 } });
  G.marks.barrierShow = A.w('T05', '屏障') - 0.1;
  G.marks.clear = Math.min(A.t1 - 1.2, Math.max(tBar + 1.1, A.w('T05', '完全') + 0.2));
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
