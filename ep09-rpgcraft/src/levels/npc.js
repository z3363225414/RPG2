// 场景 3：npc（村长 NoAI/Invulnerable/Silent + 文本展示实体 + 交互实体 + 对话框 + /trigger）
import { build as buildLevel } from './lib.js';
import { getRpgMap } from '../rpgmap.js';

export const SCENE = 'npc';
const MAP = getRpgMap();
export const CELLS = MAP.CELLS;
export const START = [0.5, 1, -22.5];
export const START_YAW = 0;
export const MOBS = [];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk } = K;
  const t0 = A.t0;
  const elder = MAP.ANCHORS.elder;

  // N01: 走进村长庭院，注视静止不动的村长
  me.hold(t0, 'pickaxe_breaker');
  walk(t0 + 0.2, [[0.5, -26.2]], { look: { at: [elder[0], 2.4, elder[2]], w: 2.5, vmax: 1.4 } });
  G.marks.bpNpc = sec('N02') - 0.1;

  // N03: 微微抬头看头顶“文本展示实体”名牌
  me.look(sec('N03') - 0.1, { at: [elder[0], 3.3, elder[2]], w: 2.2, vmax: 1.2 });
  G.marks.nameplate = sec('N03');

  // N04: 退半步环视村长身上的“交互实体”透明检测盒
  walk(sec('N04') - 0.2, [[-1.2, -26.5]], { look: { at: [elder[0], 2.1, elder[2]], w: 2.4, vmax: 1.3 } });
  G.marks.interaction = sec('N04');

  // N05: 回到正面右键交互，弹出 1.21.6 对话框
  walk(sec('N05') - 0.7, [[0.5, -26.8]], { look: { at: [elder[0], 2.3, elder[2]], w: 2.6, vmax: 1.4 } });
  const tTalk = A.w('N05', '右键') - 0.05;
  me.swing(tTalk, 'use');
  G.marks.dialogOpen = tTalk + 0.15;

  // N06–N09: 点选项执行 /trigger talk set 1，分数变 1
  G.marks.triggerClick = A.w('N06', '选项') + 0.2;
  G.marks.nextLine = A.w('N09', '下一句') - 0.1;
  G.marks.clear = Math.min(A.t1 - 1.3, sec('N09') + 0.5);
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
