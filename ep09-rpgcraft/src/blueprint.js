// EP09《拆开一张 RPG 地图》· 3D 图纸模式与 Boss 法阵/技能特效（纯函数，给定时间 t 确定画面，支持断点分段渲染）。
import * as THREE from 'three';
import { clamp, lerp, E, prog, env } from './util.js';
import { Voxels, buildVoxelMesh, blockMesh } from './voxel.js';
import { CMD_VAULTS, CONDUIT_PATHS } from './rpgmap.js';

const ADD = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false };

// 创建地下命令方块阵列 + 信号流光点 + 跨区域 20Hz 导管网
export function buildBlueprintRig(stage, map, o = {}) {
  const root = new THREE.Group();
  const vaults = {};
  const pulseOrbs = [];

  const kindColor = { impulse: '#ff9a40', chain: '#42f0b0', repeat: '#b47eff' };
  const kindTile = { impulse: 'cmd_impulse_lit', chain: 'cmd_chain_lit', repeat: 'cmd_repeat_lit' };
  const orbGeo = new THREE.SphereGeometry(0.24, 12, 12);

  for (const [zone, list] of Object.entries(CMD_VAULTS)) {
    const grp = new THREE.Group();
    const blocks = [];
    const wireMats = [];
    list.forEach((b, idx) => {
      const m = blockMesh(kindTile[b.kind], 0.96);
      m.position.set(b.pos[0] + 0.5, b.pos[1] + 0.5, b.pos[2] + 0.5);
      m.castShadow = false; m.receiveShadow = false;
      grp.add(m);
      // 发光线框外轮廓，让命令方块在透视地板下极清锐
      const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.03, 1.03, 1.03));
      const wm = new THREE.LineBasicMaterial({ color: kindColor[b.kind], transparent: true, opacity: 0.9, toneMapped: false });
      const wire = new THREE.LineSegments(edges, wm);
      wire.position.copy(m.position);
      grp.add(wire);
      wireMats.push(wm);
      blocks.push({ mesh: m, wire, data: b, idx });

      // 相邻命令方块之间的短流光连接棒
      if (idx > 0) {
        const prev = list[idx - 1].pos;
        const p0 = new THREE.Vector3(prev[0] + 0.5, prev[1] + 0.5, prev[2] + 0.5);
        const p1 = new THREE.Vector3(b.pos[0] + 0.5, b.pos[1] + 0.5, b.pos[2] + 0.5);
        const len = p0.distanceTo(p1);
        const tube = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.14, len),
          new THREE.MeshBasicMaterial({ color: '#78f2ff', ...ADD, opacity: 0.85 })
        );
        tube.position.copy(p0).lerp(p1, 0.5);
        tube.lookAt(p1);
        grp.add(tube);
      }
    });

    // 每组阵列配 2 颗沿链条高速奔跑的信号光球
    const chainOrbs = [];
    for (let k = 0; k < 2; k++) {
      const om = new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: '#c8fbff', ...ADD, opacity: 0.95 }));
      om.visible = false;
      grp.add(om);
      chainOrbs.push(om);
    }
    const ptLight = new THREE.PointLight('#6ce4ff', 0, 14, 1.4);
    const mid = list[Math.floor(list.length / 2)].pos;
    ptLight.position.set(mid[0] + 0.5, mid[1] + 1.8, mid[2] + 0.5);
    grp.add(ptLight);

    root.add(grp);
    vaults[zone] = { grp, blocks, wireMats, chainOrbs, ptLight, list };
  }

  // 跨区域地下主干信号网络（loop 场景掀开全图地板时亮起）
  const conduitGrp = new THREE.Group();
  const conduitOrbs = [];
  const conduitMats = [];
  CONDUIT_PATHS.forEach(([a, b], idx) => {
    const p0 = new THREE.Vector3(...a), p1 = new THREE.Vector3(...b);
    const len = p0.distanceTo(p1);
    const mat = new THREE.MeshBasicMaterial({ color: idx % 2 ? '#a878ff' : '#4ee8ff', ...ADD, opacity: 0 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, len), mat);
    bar.position.copy(p0).lerp(p1, 0.5);
    bar.lookAt(p1);
    conduitGrp.add(bar);
    conduitMats.push(mat);

    for (let k = 0; k < 3; k++) {
      const om = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), new THREE.MeshBasicMaterial({ color: '#e0ffff', ...ADD, opacity: 0.95 }));
      om.visible = false;
      conduitGrp.add(om);
      conduitOrbs.push({ mesh: om, p0, p1, phase: (k / 3 + idx * 0.19) % 1 });
    }
  });
  root.add(conduitGrp);

  // 蓝图模式地下网格底板（y = -2.35）：深蓝暗底 + 亮蓝工程网格，衬托地下发光命令方块
  const gridGroup = new THREE.Group();
  const underBackMat = new THREE.MeshBasicMaterial({ color: '#041226', transparent: true, opacity: 0, depthWrite: false });
  const underBack = new THREE.Mesh(new THREE.PlaneGeometry(40, 152), underBackMat);
  underBack.rotation.x = -Math.PI / 2;
  underBack.position.set(0.5, -2.42, -62);
  gridGroup.add(underBack);
  const gridMat = new THREE.LineBasicMaterial({ color: '#3ec6ff', transparent: true, opacity: 0, toneMapped: false });
  const gPts = [];
  for (let x = -18; x <= 18; x += 2) { gPts.push(x, -2.35, 10, x, -2.35, -135); }
  for (let z = -135; z <= 10; z += 2) { gPts.push(-18, -2.35, z, 18, -2.35, z); }
  const gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPts, 3));
  gridGroup.add(new THREE.LineSegments(gGeo, gridMat));
  root.add(gridGroup);

  // NPC 交互实体透明碰撞箱（width=1, height=2, 围绕村长）
  const interGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.06, 2.04, 1.06));
  const interMat = new THREE.LineBasicMaterial({ color: '#50f5ff', transparent: true, opacity: 0, toneMapped: false });
  const interactionBox = new THREE.LineSegments(interGeo, interMat);
  const interFillMat = new THREE.MeshBasicMaterial({ color: '#38d8ff', ...ADD, opacity: 0, side: THREE.DoubleSide });
  const interactionFill = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.0, 1.02), interFillMat);
  const interactionGroup = new THREE.Group();
  interactionGroup.add(interactionBox, interactionFill);
  interactionGroup.position.set(map.ANCHORS.elder[0], map.ANCHORS.elder[1] + 1.0, map.ANCHORS.elder[2]);
  interactionGroup.visible = false;
  root.add(interactionGroup);

  // 地牢区域检测半径圈（distance=..3）
  const detGroup = new THREE.Group();
  const detRingMat = new THREE.MeshBasicMaterial({ color: '#4cf2ff', ...ADD, opacity: 0, side: THREE.DoubleSide });
  const detRing = new THREE.Mesh(new THREE.RingGeometry(2.82, 3.05, 64), detRingMat);
  detRing.rotation.x = -Math.PI / 2;
  const detFillMat = new THREE.MeshBasicMaterial({ color: '#2cb8ff', ...ADD, opacity: 0, side: THREE.DoubleSide });
  const detFill = new THREE.Mesh(new THREE.CircleGeometry(2.95, 64), detFillMat);
  detFill.rotation.x = -Math.PI / 2;
  const detWallMat = new THREE.MeshBasicMaterial({ color: '#52e8ff', ...ADD, opacity: 0, side: THREE.DoubleSide });
  const detWall = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 1.6, 48, 1, true), detWallMat);
  detWall.position.y = 0.8;
  detGroup.add(detRing, detFill, detWall);
  detGroup.position.set(map.ANCHORS.trapTrigger[0], 1.05, map.ANCHORS.trapTrigger[2]);
  detGroup.visible = false;
  root.add(detGroup);

  // 屏障方块群（平时完全隐形，蓝图/手持屏障模式下亮起红色禁止标志）
  const barrierVox = new Voxels();
  for (const [x, y, z] of map.BARRIER_CELLS) barrierVox.set(x, y, z, 'barrier_icon');
  const barrierGroup = buildVoxelMesh(barrierVox, { ao: false, castShadow: false, receiveShadow: false });
  barrierGroup.visible = false;
  root.add(barrierGroup);

  stage.add(root);

  // 辅助：把主地面体素网格（y <= 0）设为蓝图透视（掀开地板核心效果）
  const floorMeshes = o.floorMeshes || [];

  return {
    root,
    vaults,
    interactionGroup,
    detGroup,
    barrierGroup,
    update(t, state = {}) {
      // state: { bp: 0..1, zones: ['adventure', ...], allConduits: 0..1, interaction: 0..1, detect: 0..1, barrier: 0..1, floorLift: 0..1 }
      const bp = clamp(state.bp ?? 0);
      const lift = clamp(state.floorLift ?? bp);
      const activeZones = new Set(state.zones || []);

      // 1. 掀开地板：让 y=0/-1 地板层材质半透明泛蓝，清晰透出地下 y=-2 的发光命令方块链与蓝图底板
      for (const fm of floorMeshes) {
        fm.material.transparent = lift > 0.01;
        fm.material.opacity = lerp(1, 0.16, lift);
        fm.material.depthWrite = lift < 0.08;
        if (fm.material.color) {
          fm.material.color.setRGB(lerp(1, 0.35, lift), lerp(1, 0.72, lift), lerp(1, 1.0, lift));
        }
      }

      // 2. 地下蓝图网格与深蓝底板
      underBackMat.opacity = 0.88 * bp;
      gridMat.opacity = 0.45 * bp;
      gridGroup.visible = bp > 0.01;

      // 3. 各区域命令方块链逐格点亮 + 脉冲流光球
      for (const [zone, V] of Object.entries(vaults)) {
        const show = bp > 0.01 && (activeZones.size === 0 || activeZones.has(zone));
        V.grp.visible = show;
        if (!show) continue;
        const n = V.blocks.length;
        const speed = state.tickSpeed || 2.8;
        const wave = ((t * speed) % (n + 1.5));
        V.blocks.forEach((b, i) => {
          const litK = 0.65 + 0.35 * Math.sin(t * 9 - i * 1.1);
          const scalePulse = 1 + 0.045 * Math.max(0, 1 - Math.abs(wave - i));
          b.mesh.scale.setScalar(scalePulse);
          b.wire.scale.setScalar(scalePulse);
          V.wireMats[i].opacity = bp * (0.55 + 0.45 * litK);
        });
        V.ptLight.intensity = 7.5 * bp;
        // 沿命令链移动的光球
        V.chainOrbs.forEach((om, k) => {
          if (n < 2) { om.visible = false; return; }
          om.visible = true;
          const u = ((t * 1.15 + k * 0.5) % 1) * (n - 1);
          const i0 = Math.floor(u), i1 = Math.min(n - 1, i0 + 1), f = u - i0;
          const a = V.list[i0].pos, b = V.list[i1].pos;
          om.position.set(lerp(a[0], b[0], f) + 0.5, lerp(a[1], b[1], f) + 0.85, lerp(a[2], b[2], f) + 0.5);
          om.scale.setScalar(0.75 + 0.25 * Math.sin(t * 20 + k));
        });
      }

      // 4. 全图 20Hz 导管网（loop 场景）
      const conA = clamp(state.allConduits ?? 0) * bp;
      conduitGrp.visible = conA > 0.01;
      if (conduitGrp.visible) {
        const tickPulse = 0.65 + 0.35 * Math.sin(t * Math.PI * 2 * 4); // 清晰可见的节拍闪烁
        conduitMats.forEach(m => { m.opacity = conA * 0.72 * tickPulse; });
        conduitOrbs.forEach(o => {
          o.mesh.visible = true;
          const u = (t * 0.85 + o.phase) % 1;
          o.mesh.position.copy(o.p0).lerp(o.p1, u);
          o.mesh.position.y += 0.25;
        });
      }

      // 5. NPC 交互实体框
      const iA = clamp(state.interaction ?? 0);
      interactionGroup.visible = iA > 0.01;
      if (interactionGroup.visible) {
        interMat.opacity = iA * (0.75 + 0.25 * Math.sin(t * 8));
        interFillMat.opacity = iA * 0.14;
      }

      // 6. 地牢 distance=..3 检测环
      const dA = clamp(state.detect ?? 0);
      detGroup.visible = dA > 0.01;
      if (detGroup.visible) {
        const pulse = 0.75 + 0.25 * Math.sin(t * 10);
        detRingMat.opacity = dA * 0.95 * pulse;
        detFillMat.opacity = dA * 0.16;
        detWallMat.opacity = dA * 0.22 * pulse;
        detRing.rotation.z = t * 0.6;
      }

      // 7. 屏障方块显形
      const bA = clamp(state.barrier ?? 0);
      barrierGroup.visible = bA > 0.01;
      if (barrierGroup.visible) {
        barrierGroup.traverse(ch => {
          if (ch.isMesh) {
            ch.material = ch.material.clone ? ch.material : ch.material;
          }
        });
        barrierGroup.scale.setScalar(1);
      }
    },
  };
}

// =========================================================================
// Boss 二阶段：方块展示实体拼出的旋转预警法阵 + 爆发冲击波（严格对应 S01–S06）
// =========================================================================
export function createBlockDisplayCircle(stage, count = 16) {
  const grp = new THREE.Group();
  const blocks = [];
  for (let i = 0; i < count; i++) {
    const m = blockMesh(i % 2 === 0 ? 'magma' : 'glow_gold', 0.42);
    m.castShadow = false; m.receiveShadow = false;
    grp.add(m);
    blocks.push(m);
  }
  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(3.4, 3.85, 64),
    new THREE.MeshBasicMaterial({ color: '#ff5220', ...ADD, opacity: 0.9, side: THREE.DoubleSide })
  );
  innerRing.rotation.x = -Math.PI / 2;
  const fillDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.75, 64),
    new THREE.MeshBasicMaterial({ color: '#ff3a10', ...ADD, opacity: 0.22, side: THREE.DoubleSide })
  );
  fillDisc.rotation.x = -Math.PI / 2;
  const waveRing = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 1.0, 64),
    new THREE.MeshBasicMaterial({ color: '#ffaa30', ...ADD, opacity: 0.95, side: THREE.DoubleSide })
  );
  waveRing.rotation.x = -Math.PI / 2;
  waveRing.visible = false;

  grp.add(innerRing, fillDisc, waveRing);
  grp.visible = false;
  stage.add(grp);

  return {
    grp,
    update(t, center, tWarn, tHit, radius = 3.8) {
      const show = t >= tWarn && t < tHit + 0.95;
      grp.visible = show;
      if (!show) return;
      grp.position.set(center[0], center[1] + 0.08, center[2]);
      if (t < tHit) {
        const u = clamp((t - tWarn) / Math.max(0.05, tHit - tWarn));
        const r = radius * (0.55 + 0.45 * E.outBack(clamp(u * 2.2)));
        const spin = u * Math.PI * 2.4;
        const flash = u > 0.72 ? (0.65 + 0.35 * Math.sin((t - tWarn) * 40)) : 1;
        blocks.forEach((m, i) => {
          const a = (i / blocks.length) * Math.PI * 2 + spin;
          m.visible = true;
          m.position.set(Math.cos(a) * r, 0.22 + 0.14 * Math.sin(t * 7 + i * 0.6), Math.sin(a) * r);
          m.rotation.set(t * 1.8 + i, -a, Math.PI / 4);
          m.scale.setScalar((0.36 + 0.16 * u) * flash);
        });
        innerRing.visible = true; fillDisc.visible = true; waveRing.visible = false;
        innerRing.scale.setScalar(r / 3.8);
        fillDisc.scale.setScalar((r / 3.8) * u); // 蓄力内圈往外填满，1 秒整满爆发！
        fillDisc.material.opacity = (0.14 + 0.28 * u) * flash;
        innerRing.material.opacity = 0.85 * flash;
      } else {
        // 爆发冲击波！方块向外飞散、炽热冲击环扩散
        const u = clamp((t - tHit) / 0.85);
        const k = E.outCubic(u);
        blocks.forEach((m, i) => {
          const a = (i / blocks.length) * Math.PI * 2 + 2.4;
          m.visible = u < 0.7;
          m.position.set(Math.cos(a) * (radius + k * 4.5), 0.3 + Math.sin(u * Math.PI) * 2.4, Math.sin(a) * (radius + k * 4.5));
          m.rotation.set(t * 5 + i, -a, t * 4);
          m.scale.setScalar(Math.max(0.01, 0.5 * (1 - u * 1.3)));
        });
        innerRing.visible = false; fillDisc.visible = false;
        waveRing.visible = true;
        waveRing.scale.setScalar(radius * 0.6 + k * (radius * 2.4));
        waveRing.material.opacity = (1 - u) * 0.95;
      }
    },
  };
}
