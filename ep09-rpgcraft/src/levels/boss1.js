// 场景 9：boss1（灰烬王登场、/bossbar 300 血、体型 2 倍、一阶段真打掉到 150 血以下切二阶段）
import { build as buildLevel } from './lib.js';
import { getRpgMap } from '../rpgmap.js';

export const SCENE = 'boss1';
const MAP = getRpgMap();
export const CELLS = MAP.CELLS;
export const START = [0.5, 1, -104.0];
export const START_YAW = 0;
export const MOBS = [
  { id: 'boss', kind: 'boss', name: '灰烬王', pos: [0.5, 1, -123.5], hp: 300, boss: true, poseAs: 'boss', barColor: '#d62828', barBack: '#441014' },
];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk, fight } = K;
  const t0 = A.t0;

  me.hold(t0, 'sword_ember');
  // B01: 踏上灰烬王座祭坛，灰烬王醒来，顶部 /bossbar 出现
  const tWake = Math.max(A.w('B01', '醒了') - 0.15, t0 + 0.6);
  G.marks.bossIn = tWake;
  G.mobs[0].from = tWake - 0.1;
  G.mobs[0].roar = tWake + 0.15;
  G.mobs[0].barFrom = A.w('B01', '血条') - 0.1;
  walk(t0 + 0.15, [[0.5, -110.5]], { look: { at: G.boss, w: 2.5, vmax: 1.5 } });

  // B02–B04: 蓝图卡片演示 bossbar 与 summon max_health/scale
  G.marks.bpBoss1 = sec('B02') - 0.1;
  G.marks.bpSummon = sec('B04') - 0.1;

  // B05–B06: 一阶段正面交手（S7）：灰烬王冲锋砸击打中玩家，玩家连砍 5 刀把 300 血压到 145 血触发二阶段
  const tClash = Math.max(sec('B05') - 0.35, tWake + 3.2);
  const f1 = fight('boss', tClash, [0.0, 0.55, 1.1, 1.65, 2.25], [0.45, 1.4], {
    lead: 1.2, mobGait: 'walk', dist: 2.6, myDist: 2.9, noDie: true,
    power: 2.6, up: 3.0, dmg: [30, 32, 30, 31, 32],
  });
  G.marks.bpSync = sec('B05');
  G.marks.phase2 = Math.max(A.w('B06', '第二阶段') - 0.15, f1 + 0.1);
  G.marks.clear = Math.min(A.t1 - 1.2, G.marks.phase2 + 0.6);
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
