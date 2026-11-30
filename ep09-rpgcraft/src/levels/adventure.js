// 场景 2：adventure（冒险模式 + 破墙镐 can_break 裂纹石砖）
import { build as buildLevel } from './lib.js';
import { getRpgMap } from '../rpgmap.js';

export const SCENE = 'adventure';
const MAP = getRpgMap();
export const CELLS = MAP.CELLS;
export const GATES = MAP.GATES;
export const START = [0.5, 1, -8.5];
export const START_YAW = 0;
export const MOBS = [];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk } = K;
  const t0 = A.t0;

  // A01: 空手走近石砖墙试挖——挖不动
  me.look(t0, { at: [-1.5, 2.2, -16], w: 2.5, vmax: 1.4 });
  walk(t0 + 0.25, [[0.5, -12.5], [-0.8, -13.8]], { pitch: 0.04, look: { at: [-1.5, 2.2, -16], w: 2.8, vmax: 1.5 } });
  const tTry = A.w('A01', '挖不动') - 0.15;
  me.swing(tTry, 'attack');
  me.swing(tTry + 0.45, 'attack');
  G.marks.failDig = tTry;

  // A02: 掀开地板看冒险模式命令
  G.marks.bp1 = sec('A02') - 0.1;

  // A03–A04: 转身去村口工具台拿“破墙镐”
  const tToStand = sec('A03') + 0.2;
  walk(tToStand, [[-2.0, -11.8]], { look: { at: [-3.5, 2.0, -11.5], w: 2.6, vmax: 1.5 } });
  const tPick = Math.max(A.w('A04', '破墙镐') - 0.15, tToStand + 1.1);
  me.swing(tPick, 'use');
  me.hold(tPick + 0.15, 'pickaxe_breaker');
  G.marks.pickup = tPick;

  // A05–A06: 回到裂纹石砖门洞前敲开 6 块裂纹石砖，穿过城墙
  const tBack = Math.max(sec('A05') - 0.5, tPick + 1.0);
  walk(tBack, [[0.5, -13.8]], { look: { at: [0.5, 2.2, -16], w: 2.6, vmax: 1.6 } });
  const tBreak = Math.max(A.w('A05', '敲开') - 0.2, tBack + 1.0);
  for (let i = 0; i < 4; i++) me.swing(tBreak + i * 0.34, 'attack');
  G.openAt.crack_wall = tBreak + 0.85;
  G.marks.breakStart = tBreak;
  G.marks.breakOpen = G.openAt.crack_wall;
  walk(G.openAt.crack_wall + 0.35, [[0.5, -19.5]], { look: { yaw: 0, pitch: 0.04, w: 2.2, vmax: 1.2 } });
  G.marks.clear = Math.min(A.t1 - 1.3, G.openAt.crack_wall + 2.1);
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, GATES, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
