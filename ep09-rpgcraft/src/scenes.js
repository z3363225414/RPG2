// EP09 拆开一张 RPG 地图 · 场景注册：全片（scenes/rpg.js）。时间轴里还没写的场景先用占位场景。
import { TL } from './util.js';
import { SCENES_RPG, placeholderScene, coverScene, cover43Scene } from './scenes/rpg.js';

export const SCENES = { ...SCENES_RPG };
for (const s of TL.scenes) if (!SCENES[s.id]) SCENES[s.id] = placeholderScene;
SCENES.__cover = coverScene; SCENES.__cover43 = cover43Scene;
window.__camProbe = t => { const s = TL.scenes.find(x => t >= x.start && t < x.end) || TL.scenes[TL.scenes.length - 1]; const st = SCENES[s.id].frame(t, s); st.camera.updateMatrixWorld(); const p = st.camera.position, d = st.camera.getWorldDirection(st.camera.position.clone()); return [p.x, p.y, p.z, Math.atan2(d.x, -d.z), Math.asin(Math.max(-1, Math.min(1, d.y)))]; };
