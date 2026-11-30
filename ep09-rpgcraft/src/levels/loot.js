// 场景 7：loot（战利品表宝箱 1.9 + 地牢钥匙 + lock 物品条件锁 1.20.5）
import { build as buildLevel } from './lib.js';
import { getRpgMap } from '../rpgmap.js';

export const SCENE = 'loot';
const MAP = getRpgMap();
export const CELLS = MAP.CELLS;
export const START = [0.5, 1, -76.0];
export const START_YAW = 0;
export const MOBS = [];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk } = K;
  const t0 = A.t0;
  const c1 = MAP.ANCHORS.lootChest;
  const c2 = MAP.ANCHORS.lockedChest;

  me.hold(t0, 'sword_ember');
  // L01: 走向第一个战利品宝箱并打开
  walk(t0 + 0.2, [[-1.0, -79.2]], { look: { at: [c1[0], 1.6, c1[2]], w: 2.6, vmax: 1.5 } });
  const tOpen1 = Math.max(A.w('L01', '打开') + 0.1, t0 + 1.0);
  me.swing(tOpen1, 'use');
  G.marks.chest1 = tOpen1;
  G.marks.bpLoot1 = sec('L02') - 0.1;

  // L04: 抽到“地牢钥匙”拿在主手，走向最里面上锁的宝箱
  const tKey = A.w('L04', '钥匙') - 0.15;
  me.hold(tKey, 'key_gold');
  G.marks.gotKey = tKey;
  walk(tKey + 0.35, [[0.5, -86.6]], { look: { at: [c2[0], 1.6, c2[2]], w: 2.4, vmax: 1.4 } });

  // L05–L06: 展示 lock 组件条件，拿着“地牢钥匙”打开上锁宝箱
  G.marks.bpLoot2 = sec('L05') - 0.1;
  const tUnlock = Math.max(A.w('L06', '地牢钥匙') - 0.1, sec('L05') + 2.4);
  me.swing(tUnlock, 'use');
  G.marks.chest2 = tUnlock;
  G.marks.clear = Math.min(A.t1 - 1.2, tUnlock + 0.9);
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
