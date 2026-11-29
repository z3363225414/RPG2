// EP09 全片场景（逐步填充）。占位场景：动作测试场地 + 场景名，保证渲染工具链能跑。
import * as O from '../overlay.js';
import * as R from '../levels/motiontest.js';
import { levelWorld, once } from './kit.js';
import { mixPreset } from '../world.js';

const SKY = () => once('ph:sky', () => mixPreset('cine_day', 'cine_morning', 0.35));
export const placeholderScene = {
  trans: 'cut', bars: () => 0, tone: false, glow: 0.12, satGuard: false, look: () => 'contrast(1.04)',
  bloom: () => ({ strength: 0.5, radius: 0.4, threshold: 0.85 }),
  blur: () => 1,
  subLift: () => 120,
  frame(t) { const S = levelWorld(R, { preset: SKY(), focus: [0, 0, -10], shadowSpan: 30, ground: '#4f7a3a', groundY: -1.6 }); S.st.setPreset(SKY()); const c = S.st.camera; c.position.set(Math.sin(t * 0.2) * 14, 6, Math.cos(t * 0.2) * 14 - 10); c.lookAt(0, 0, -10); return S.st; },
  overlay(g, t, s) { O.kicker(g, '占位：' + (s ? s.id : ''), 60, 70, 1, { align: 'left', size: 26, spacing: 6, color: '#ffd36a', family: O.FONT.serif, weight: 600 }); },
  cues: () => [],
};
export const SCENES_RPG = {};
export const coverScene = placeholderScene;
export const cover43Scene = placeholderScene;
