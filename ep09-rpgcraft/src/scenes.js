// EP09 拆开一张 RPG 地图 · 场景注册：全片（scenes/rpg.js）。时间轴里还没写的场景先用占位场景。
import { TL } from './util.js';
import { SCENES_RPG, placeholderScene, coverScene, cover43Scene } from './scenes/rpg.js';
import { DEV as DEV_MAP } from './scenes/dev_map.js';
import { DEV as DEV_FX } from './scenes/dev_fx.js';

export const SCENES = { ...SCENES_RPG };
for (const s of TL.scenes) if (!SCENES[s.id]) SCENES[s.id] = placeholderScene;
// 开发预览：?dev=<名字>（render.mjs 读环境变量 DEV）时，时间轴里每个场景都换成这个预览场景
const devName = typeof location !== 'undefined' && new URLSearchParams(location.search).get('dev');
const devScene = devName && ({ ...DEV_MAP, ...DEV_FX })[devName];
if (devScene) for (const s of TL.scenes) SCENES[s.id] = devScene;
SCENES.__cover = coverScene; SCENES.__cover43 = cover43Scene;
window.__camProbe = t => { const s = TL.scenes.find(x => t >= x.start && t < x.end) || TL.scenes[TL.scenes.length - 1]; const st = SCENES[s.id].frame(t, s); st.camera.updateMatrixWorld(); const p = st.camera.position, d = st.camera.getWorldDirection(st.camera.position.clone()); return [p.x, p.y, p.z, Math.atan2(d.x, -d.z), Math.asin(Math.max(-1, Math.min(1, d.y)))]; };
