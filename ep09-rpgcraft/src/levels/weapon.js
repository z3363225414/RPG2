// 场景 5：weapon（余烬之刃：数据组件 custom_name / lore / attribute_modifiers / enchantment_glint_override）
import { build as buildLevel } from './lib.js';
import { getRpgMap } from '../rpgmap.js';

export const SCENE = 'weapon';
const MAP = getRpgMap();
export const CELLS = MAP.CELLS;
export const START = [1.5, 1, -28.5];
export const START_YAW = 0.7;
export const MOBS = [];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk } = K;
  const t0 = A.t0;
  const forge = MAP.ANCHORS.forgeStand;

  // W01: 走向西侧锻炉武器台，拿起“余烬之刃”
  walk(t0 + 0.2, [[-2.4, -29.8]], { look: { at: [forge[0], 2.1, forge[2]], w: 2.6, vmax: 1.4 } });
  const tGrab = Math.max(A.w('W01', '余烬之刃') - 0.1, t0 + 1.1);
  me.swing(tGrab, 'use');
  me.hold(tGrab + 0.15, 'sword_ember');
  G.marks.grab = tGrab;
  G.marks.tooltip = A.w('W01', '提示框') - 0.1;

  // W03–W05: 蓝图卡片展开物品组件代码，收尾轻挥一剑试手感并面向北边地牢入口
  G.marks.bpWeapon = sec('W03') - 0.1;
  const tSwing = A.w('W04', '攻击伤害') + 0.15;
  me.swing(tSwing, 'attack');
  G.marks.testSwing = tSwing;
  walk(sec('W05') + 0.4, [[-0.5, -34.5]], { look: { yaw: 0, pitch: 0.04, w: 2.0, vmax: 1.2 } });
  G.marks.clear = Math.min(A.t1 - 1.3, sec('W05') + 1.4);
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
