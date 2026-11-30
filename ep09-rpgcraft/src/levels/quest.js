// 场景 4：quest（记分板 1.5、dummy 类型、侧栏任务进度 0→1→2、execute if score）
import { build as buildLevel } from './lib.js';
import { getRpgMap } from '../rpgmap.js';

export const SCENE = 'quest';
const MAP = getRpgMap();
export const CELLS = MAP.CELLS;
export const START = [0.5, 1, -26.8];
export const START_YAW = 0;
export const MOBS = [];
export const ALLIES = [];

export function plan(G, A, K) {
  const { me } = G, { sec, walk } = K;
  const t0 = A.t0;
  const board = MAP.ANCHORS.noticeBoard;

  // Q01: 转身面向东侧任务告示板，右侧记分板任务栏滑出
  me.look(t0, { at: [board[0], 2.3, board[2]], w: 2.2, vmax: 1.3 });
  walk(t0 + 0.4, [[2.8, -28.8]], { look: { at: [board[0], 2.3, board[2]], w: 2.4, vmax: 1.3 } });
  G.marks.sidebarIn = sec('Q01') + 0.25;
  G.marks.bpQuest = sec('Q02') - 0.1;
  G.marks.scoreStep1 = A.w('Q04', '进行中');
  G.marks.scoreStep2 = A.w('Q04', '完成');
  // Q05: 缓慢回头看村长与武器台方向，准备进入 weapon 场景
  me.look(sec('Q05') + 0.2, { at: [-2.5, 2.0, -30.5], w: 1.8, vmax: 1.1 });
  G.marks.clear = Math.min(A.t1 - 1.3, sec('Q05') + 0.4);
}

export const build = (Sim, duration, A) => buildLevel(Sim, { CELLS, START, START_YAW, MOBS, ALLIES, plan }, duration, A);
