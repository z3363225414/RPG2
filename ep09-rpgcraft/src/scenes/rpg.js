// EP09《拆开一张 RPG 地图》· 全片 11 个场景 + 16:9 / 4:3 双封面。
// 共享同一座《灰烬王冠》3D 世界（terrain.js 连到地平线的山川湖泊瀑布 + rpgmap.js 五区建筑 + blueprint.js 地下 7 组命令方块阵列），
// 每个场景按真时间轴 wordTime() 锚定画面事件、原版 UI、语法高亮 Java 26.3 命令卡片与音效提示点。
import * as THREE from 'three';
import { W, H, TL, L, SCENE, wordTime, clamp, lerp, E, prog, env } from '../util.js';
import { Stage, Voxels, buildVoxelMesh, mixPreset, tree } from '../world.js';
import { buildTerrain } from '../terrain.js';
import { blockMesh, itemMesh } from '../voxel.js';
import { makeVillager, makeChest, Bursts } from '../entities.js';
import { makeMob } from '../mobs.js';
import * as F from '../fx.js';
import * as O from '../overlay.js';
import * as HUD from '../hud.js';
import { sample } from '../motion.js';
import { getRpgMap } from '../rpgmap.js';
import { buildBlueprintRig, createBlockDisplayCircle } from '../blueprint.js';
import * as UI from '../mcui.js';
import { levelSim, makeHand, playFrame, hud, toast, actionBar, flash, areaTitle, blurSamples, project, at, once } from './kit.js';

import * as LV_ADV from '../levels/adventure.js';
import * as LV_NPC from '../levels/npc.js';
import * as LV_QST from '../levels/quest.js';
import * as LV_WPN from '../levels/weapon.js';
import * as LV_TRP from '../levels/trap.js';
import * as LV_LOT from '../levels/loot.js';
import * as LV_BS1 from '../levels/boss1.js';
import * as LV_BS2 from '../levels/boss2.js';
import * as LV_END from '../levels/ending.js';

const MAP = getRpgMap();

const SKY = {
  dawn: () => once('ep9:dawn', () => mixPreset('cine_dawn', 'cine_morning', 0.42)),
  village: () => once('ep9:vil', () => mixPreset('cine_day', 'cine_morning', 0.32)),
  dungeon: () => once('ep9:dun', () => ({ ...mixPreset('cine_room', 'cine_night', 0.4), hemiI: 0.62, exposure: 1.55, fogNear: 12, fogFar: 68 })),
  vault: () => once('ep9:vlt', () => ({ ...mixPreset('cine_room', 'cine_gold', 0.25), hemiI: 0.72, exposure: 1.5, fogNear: 18, fogFar: 82 })),
  blueprint: () => once('ep9:bp', () => ({ ...mixPreset('cine_void', 'cine_night', 0.35), hemiSky: '#4ea8ff', hemiI: 0.85, exposure: 1.35, fogNear: 35, fogFar: 210 })),
  altar: () => once('ep9:alt', () => ({ ...mixPreset('cine_dusk', 'red', 0.45), hemiSky: '#ff9a76', hemiI: 0.82, exposure: 1.24, fogNear: 24, fogFar: 140 })),
  ending: () => once('ep9:end', () => mixPreset('cine_morning', 'cine_gold', 0.45)),
};

function customItems() {
  return {
    pickaxe_breaker: itemMesh('pickaxe', 'pickaxe_breaker', 1),
    sword_ember: itemMesh('sword', 'sword_ember', 1),
    key_gold: itemMesh('key', 'key_gold', 1),
  };
}

// ---------------------------------------------------------------- 共享 3D 世界（只构建一次）
function world() {
  return once('ep09:world', () => {
    const st = new Stage({ preset: SKY.village(), focus: [0, 0, -20], shadowSpan: 42, clouds: true, cloudY: 88 });
    st.scene.add(st.camera);

    // 1. 连到地平线的山川、湖泊、东崖瀑布、树林、地牢小山（挖空主线走廊内 y <= 0 的底石，防止遮挡地下 y=-2 的发光命令方块阵列）
    const terr = buildTerrain(Voxels, tree, MAP.CELLS);
    for (let x = -17; x <= 17; x++) for (let z = -133; z <= 9; z++) for (let y = -4; y <= 0; y++) terr.v.del(x, y, z);
    const terrMesh = buildVoxelMesh(terr.v);
    st.add(terrMesh);

    // 2. 地图主干拆分：地板层 (y <= 0, 克隆独立材质用于图纸模式透明化) vs 地上建筑层 (y >= 1, 跳过可敲碎裂纹石砖)
    const floorVox = new Voxels();
    const upperVox = new Voxels();
    const gateKeys = new Set(Object.keys(MAP.GATES));
    for (const [k, type] of MAP.CELLS) {
      if (gateKeys.has(k)) continue;
      const [x, y, z] = k.split(',').map(Number);
      if (y <= 0) floorVox.set(x, y, z, type);
      else upperVox.set(x, y, z, type);
    }
    const floorGroup = buildVoxelMesh(floorVox);
    const floorMeshes = [];
    floorGroup.traverse(ch => {
      if (ch.isMesh) {
        ch.material = ch.material.clone();
        floorMeshes.push(ch);
      }
    });
    const upperGroup = buildVoxelMesh(upperVox);
    st.add(floorGroup);
    st.add(upperGroup);

    // 远处底板（蓝图透视地板时隐藏，免得挡住 y=-3 地下命令方块）
    const groundMat = new THREE.MeshLambertMaterial({ color: '#395c2e' });
    const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.set(0, -1.8, 0);
    groundMesh.receiveShadow = true;
    st.add(groundMesh);

    // 3. 动态可交互道具
    // 3a. 6 块可敲碎裂纹石砖
    const crackMeshes = MAP.CRACK_BLOCKS.map(([x, y, z], idx) => {
      const m = blockMesh('cracked_stone_bricks', 1);
      m.position.set(x + 0.5, y + 0.5, z + 0.5);
      m.userData = { x, y, z, idx };
      st.add(m);
      return m;
    });
    // 3b. 村口悬浮破墙镐
    const pickStand = itemMesh('pickaxe', 'pickaxe_breaker', 0.72);
    pickStand.position.set(MAP.ANCHORS.pickaxeStand[0], 2.55, MAP.ANCHORS.pickaxeStand[2]);
    st.add(pickStand);
    // 3c. 村长 NPC（NoAI / Invulnerable / Silent，面向南方 +z）
    const elder = makeVillager();
    at(elder, MAP.ANCHORS.elder[0], MAP.ANCHORS.elder[1], MAP.ANCHORS.elder[2], 0);
    st.add(elder.group);
    // 3d. 锻炉台悬浮余烬之刃
    const swordStand = itemMesh('sword', 'sword_ember', 0.82);
    swordStand.position.set(MAP.ANCHORS.forgeStand[0], 2.55, MAP.ANCHORS.forgeStand[2]);
    st.add(swordStand);
    // 3e. 地牢 24 块落下式铁栏杆
    const trapBarMeshes = MAP.TRAP_BARS.map(([x, y, z]) => {
      const m = blockMesh('iron_bars', 1);
      m.position.set(x + 0.5, y + 4.5, z + 0.5);
      m.userData = { x, y, z };
      st.add(m);
      return m;
    });
    // 3f. 宝箱密室两只宝箱 + 飞出的地牢钥匙
    const lootChest = makeChest();
    at(lootChest, MAP.ANCHORS.lootChest[0], MAP.ANCHORS.lootChest[1], MAP.ANCHORS.lootChest[2], Math.PI / 2);
    st.add(lootChest);
    const lockedChest = makeChest();
    at(lockedChest, MAP.ANCHORS.lockedChest[0], MAP.ANCHORS.lockedChest[1], MAP.ANCHORS.lockedChest[2], 0);
    st.add(lockedChest);
    const lockPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.34, 0.14),
      new THREE.MeshBasicMaterial({ color: '#ffd84a', toneMapped: false })
    );
    lockPlate.position.set(MAP.ANCHORS.lockedChest[0], 1.55, MAP.ANCHORS.lockedChest[2] + 0.48);
    st.add(lockPlate);
    const floatKey = itemMesh('key', 'key_gold', 0.62);
    floatKey.visible = false;
    st.add(floatKey);

    // 3g. 封面专用灰烬王塑像（平时隐藏，只在封面 t < 0 显示）
    const coverBoss = makeMob('boss');
    at(coverBoss, 0.5, 1, -120.5, 0);
    coverBoss.group.visible = false;
    st.add(coverBoss.group);
    const coverSword = itemMesh('sword', 'sword_ember', 1.2);
    coverSword.position.set(-2.4, 2.6, -114.8);
    coverSword.visible = false;
    st.add(coverSword);

    // 4. 粒子、3D 蓝图系统与 Boss 二阶段方块展示实体法阵
    const fx = new Bursts(2200);
    const glow = new F.Glow(9000);
    st.add(fx.mesh);
    st.add(glow.points);
    const bp = buildBlueprintRig(st, MAP, { floorMeshes });
    const magicCircle = createBlockDisplayCircle(st, 16);
    const pillar = F.makePillar('#ff7a2a', 18, 1.4);
    st.add(pillar);
    const unlockPillar = F.makePillar('#ffe066', 12, 0.9);
    st.add(unlockPillar);

    // 5. 区域灯光与常驻氛围粒子
    for (const [x, y, z, c, i, dist] of [
      [0.5, 4.5, -13, '#ffc278', 5, 18],
      [0.5, 4.5, -29.5, '#ffd088', 6, 18],
      [-6.5, 3.2, -30.5, '#ff7828', 8, 14],
      [0.5, 3.8, -55, '#7298e8', 5.5, 16],
      [0.5, 3.8, -66, '#7090e0', 5.5, 16],
      [-2.5, 3.6, -81, '#ffd478', 6.5, 16],
      [0.5, 3.6, -89.5, '#ffe088', 7, 16],
      [0.5, 6.5, -116, '#ff7838', 11, 28],
      [0.5, 5.5, -124, '#ff4c28', 10, 22],
    ]) {
      const pl = new THREE.PointLight(c, i, dist, 1.4);
      pl.position.set(x, y, z);
      st.add(pl);
    }
    // 锻炉火星、祭坛余烬、村庄萤火
    glow.emit(0, 500, 40, F.P.flame([-7.5, 1.8, -29.5], 0.14), ['#ff9030', '#ffd050'], 101);
    glow.emit(0, 500, 140, F.P.wander([[-12, 1.2, -130], [13, 9, -100]], 0.15), ['#ff7030', '#ffc048', '#ff3820'], 102);
    glow.emit(0, 500, 60, F.P.wander([[-10, 1.5, -36], [11, 6, 4]], 0.08), ['#fff4cc', '#ffd880'], 103);

    // 全局唯一第一人称右手（避免多场景共享同一相机时重复挂载多只手臂）
    const hand = makeHand(customItems());
    st.camera.add(hand.group);

    return {
      st, hand, terrMesh, floorGroup, upperGroup, groundMesh,
      crackMeshes, pickStand, elder, swordStand, trapBarMeshes,
      lootChest, lockedChest, lockPlate, floatKey,
      coverBoss, coverSword,
      fx, glow, bp, magicCircle, pillar, unlockPillar,
      burstAdded: new Set(),
      perSceneModels: new Map(),
    };
  });
}

// 统一同步共享世界里的动态道具状态（任何时刻 t 都是纯函数，分段渲染完全一致）
function syncProps(W0, state) {
  const { t, bpState = {}, crackBroken = 0, pickTaken = false, swordTaken = false, gateClosed = 0, chest1Open = 0, chest2Open = 0, keyPos = null, showCover = false, pillarCfg = null, unlockCfg = null, circleCfg = null } = state;
  const lift = clamp(bpState.floorLift ?? bpState.bp ?? 0);
  W0.groundMesh.visible = lift < 0.05;
  W0.bp.update(t, bpState);

  W0.crackMeshes.forEach((m, i) => {
    m.visible = i >= crackBroken;
  });
  W0.pickStand.visible = !pickTaken;
  W0.pickStand.rotation.y = t * 1.4;
  W0.pickStand.position.y = 2.48 + Math.sin(t * 2.6) * 0.14;

  W0.swordStand.visible = !swordTaken;
  W0.swordStand.rotation.y = t * 1.8;
  W0.swordStand.position.y = 2.52 + Math.sin(t * 3.0) * 0.14;

  // 村长静立微呼吸（NoAI 不走动）
  W0.elder.group.position.y = MAP.ANCHORS.elder[1];
  W0.elder.pose({ look: [Math.sin(t * 0.6) * 0.08, 0] });

  // 铁栏杆门下落
  const drop = E.outBounce ? (gateClosed > 0 ? Math.min(1, gateClosed) : 0) : clamp(gateClosed);
  W0.trapBarMeshes.forEach(m => {
    m.visible = drop > 0.02;
    m.position.y = m.userData.y + 0.5 + (1 - drop) * 4.2;
  });

  W0.lootChest.setOpen(chest1Open);
  W0.lockedChest.setOpen(chest2Open);
  W0.lockPlate.visible = chest2Open < 0.1;
  W0.floatKey.visible = !!keyPos;
  if (keyPos) {
    W0.floatKey.position.set(keyPos[0], keyPos[1], keyPos[2]);
    W0.floatKey.rotation.y = t * 3.2;
  }

  W0.coverBoss.group.visible = showCover;
  W0.coverSword.visible = showCover;
  if (showCover) {
    W0.coverSword.rotation.y = 0.7;
    W0.coverSword.rotation.z = -0.35;
  }

  if (pillarCfg) F.pillarAt(W0.pillar, t, pillarCfg.t0, pillarCfg.dur, pillarCfg.pos, pillarCfg.op ?? 0.9);
  else W0.pillar.visible = false;

  if (unlockCfg) F.pillarAt(W0.unlockPillar, t, unlockCfg.t0, unlockCfg.dur, unlockCfg.pos, unlockCfg.op ?? 0.85);
  else W0.unlockPillar.visible = false;

  if (circleCfg) W0.magicCircle.update(t, circleCfg.center, circleCfg.tWarn, circleCfg.tHit, circleCfg.radius ?? 3.8);
  else W0.magicCircle.grp.visible = false;
}

// 为每个需要怪物的场景提供独立隔离的 models/cfx 容器，同时共享主 Stage（避免不同场景怪物互串）
function sceneContext(W0, id) {
  if (!W0.perSceneModels.has(id)) {
    W0.perSceneModels.set(id, { st: W0.st, hand: W0.hand, fx: W0.fx, glow: W0.glow });
  }
  // 隐藏其他场景生成的怪
  for (const [otherId, ctx] of W0.perSceneModels) {
    if (otherId !== id && ctx.models) {
      for (const m of Object.values(ctx.models)) m.group.visible = false;
    }
  }
  return W0.perSceneModels.get(id);
}

// ========================================================================
// 场景 1：open（日出飞越山川瀑布落到村庄 + 片名 + 短暂蓝图预告）
// ========================================================================
const openScene = {
  trans: 'cut',
  bars: () => 1,
  tone: false,
  glow: 0.18,
  satGuard: false,
  look: () => 'contrast(1.06)',
  bloom: () => ({ strength: 0.62, radius: 0.42, threshold: 0.80 }),
  blur: () => 1,
  subLift: () => 165,
  frame(t, s) {
    const W0 = world(), st = W0.st;
    const u = clamp((t - s.start) / Math.max(0.1, s.end - s.start));
    const bpTease = env(t, wordTime('O03', '地板') - 0.15, L('O03').end + 0.35, 0.35, 0.45);
    st.setPreset(bpTease > 0.05 ? mixPreset(SKY.dawn(), SKY.blueprint(), bpTease * 0.72) : SKY.dawn());

    // 从雪山谷与东崖瀑布高空缓缓俯冲，滑过灰烬王座、地牢小山，平稳落入灰烬村广场
    const keys = [
      [26, 32, -148],
      [24, 24, -104],
      [14, 17, -60],
      [6, 11, -24],
      [1.5, 4.8, 3.5],
      [0.5, 3.2, -3.5],
    ];
    const tgts = [
      [0.5, 6, -112],
      [8, 6, -78],
      [0.5, 4, -36],
      [0.5, 2.5, -16],
      [0.5, 2.2, -16],
      [0.5, 2.0, -16],
    ];
    const n = keys.length - 1, f = u * n, i = Math.min(n - 1, Math.floor(f)), k = E.inOutSine(f - i);
    const pos = keys[i].map((v, j) => lerp(v, keys[i + 1][j], k));
    const tgt = tgts[i].map((v, j) => lerp(v, tgts[i + 1][j], k));
    st.camera.rotation.order = 'YXZ';
    st.camera.fov = 62;
    st.camera.updateProjectionMatrix();
    st.camera.position.set(...pos);
    st.camera.lookAt(...tgt);
    st.camera.updateMatrixWorld();
    st.focus.set(tgt[0], tgt[1] - 2, tgt[2]);
    st.placeSun();
    if (W0.st.camera.children.length) W0.st.camera.children.forEach(c => { c.visible = false; });

    syncProps(W0, {
      t,
      bpState: { bp: bpTease, floorLift: bpTease, zones: ['adventure', 'npc', 'quest', 'weapon'], allConduits: bpTease * 0.8 },
    });
    W0.fx.update(t);
    W0.glow.update(t);
    return st;
  },
  overlay(g, t, s) {
    const bpTease = env(t, wordTime('O03', '地板') - 0.15, L('O03').end + 0.35, 0.35, 0.45);
    const sweep = prog(t, wordTime('O03', '地板') - 0.15, 0.65);
    UI.drawBlueprintOverlay(g, t, bpTease, sweep, 138);
    areaTitle(g, t, s.start + 0.8, L('O01').end + 0.6, '拆开一张 RPG 地图', '我的世界小游戏起源 · 第九期 · 灰烬王冠', {
      y: 340, size: 86, color: '#ffd36a', shadow: 'rgba(255,160,60,0.6)',
    });
    UI.drawCommandCard(g, t, {
      t0: L('O04').start - 0.1, t1: s.end - 0.2,
      title: '本期统一语法版本', badge: 'Java 26.3 正式版',
      cmd: 'gamemode adventure @a',
      note: '不装任何模组 · 所有效果均为原版命令与数据包',
      x: 56, y: 214,
    });
  },
  cues(s) {
    return [
      { t: s.start + 0.2, sfx: 'score', name: 'bloom' },
      { t: wordTime('O03', '地板') - 0.1, sfx: 'whoosh' },
    ];
  },
};

// ========================================================================
// 场景 2：adventure（冒险模式 + 破墙镐 can_break 裂纹石砖）
// ========================================================================
const advScene = {
  trans: 'dip',
  bars: () => 0,
  tone: false,
  glow: 0.14,
  satGuard: false,
  look: () => 'contrast(1.05)',
  bloom: () => ({ strength: 0.55, radius: 0.4, threshold: 0.82 }),
  blur: t => blurSamples(levelSim(LV_ADV), t),
  subLift: () => 120,
  frame(t) {
    const W0 = world(), G = levelSim(LV_ADV), S = sceneContext(W0, 'adventure');
    const bpA = Math.max(
      env(t, G.marks.bp1, L('A02').end + 0.3, 0.3, 0.35),
      env(t, L('A04').start - 0.1, L('A06').end + 0.2, 0.3, 0.35)
    );
    W0.st.setPreset(bpA > 0.05 ? mixPreset(SKY.village(), SKY.blueprint(), bpA * 0.55) : SKY.village());

    // 敲碎裂纹石砖（每 0.22s 碎两块，共 6 块，加碎石粒子）
    const breakProgress = clamp((t - G.marks.breakStart) / 0.85);
    const brokenCount = t < G.marks.breakStart ? 0 : Math.min(6, Math.floor(breakProgress * 6) + 1);
    if (!W0.burstAdded.has('adv_crack')) {
      W0.burstAdded.add('adv_crack');
      MAP.CRACK_BLOCKS.forEach(([x, y, z], i) => {
        const bt = G.marks.breakStart + (i / 6) * 0.85;
        W0.fx.add(bt, [x + 0.5, y + 0.5, z + 0.5], { n: 26, speed: 2.6, gravity: 9, size: 0.1, colors: ['#86888e', '#585a60', '#c4c6cc'], seed: 700 + i, life: 0.75 });
      });
      W0.fx.add(G.marks.failDig, [-1.5, 2.2, -15.4], { n: 10, speed: 1.5, gravity: 7, size: 0.06, colors: ['#d8d8dc', '#8a8a90'], seed: 720, life: 0.4 });
    }

    syncProps(W0, {
      t,
      bpState: { bp: bpA, floorLift: bpA, zones: ['adventure'] },
      crackBroken: brokenCount,
      pickTaken: t >= G.marks.pickup + 0.1,
    });
    if (W0.st.camera.children.length) W0.st.camera.children.forEach(c => { c.visible = true; });
    playFrame(S, G, t, { items: customItems() });
    return W0.st;
  },
  overlay(g, t, s, st) {
    const G = levelSim(LV_ADV);
    const bp1 = env(t, G.marks.bp1, L('A02').end + 0.3, 0.3, 0.35);
    const bp2 = env(t, L('A04').start - 0.1, L('A06').end + 0.2, 0.3, 0.35);
    UI.drawBlueprintOverlay(g, t, Math.max(bp1, bp2), bp1 > bp2 ? prog(t, G.marks.bp1, 0.55) : prog(t, L('A04').start - 0.1, 0.55));
    hud(g, t, G, st, { level: 1, xp: 0.15 });
    actionBar(g, t, G.marks.failDig, '冒险模式：无法用手直接破坏方块', '#ff7060', 2.2);

    UI.drawCommandCard(g, t, {
      t0: G.marks.bp1, t1: L('A02').end + 0.3,
      title: '切换为冒险模式', badge: 'Java 1.3.1 起',
      cmd: 'gamemode adventure @a',
      note: '方块不能随手挖掉，必须靠工具的 can_break 组件放行',
      target: project(st, 0.5, -2.5, -14),
    });

    UI.drawItemTooltip(g, t, {
      t0: G.marks.pickup + 0.15, t1: G.marks.breakStart + 0.3,
      name: '破墙镐', nameColor: '#55ffff', icon: 'sprite:pickaxe:pickaxe_breaker',
      lines: [
        { text: '可破坏：', color: '#aaaaaa' },
        { text: '  裂纹石砖 (cracked_stone_bricks)', color: '#55ff55' },
      ],
      x: 1260, y: 210,
    });

    UI.drawCommandCard(g, t, {
      t0: L('A04').start - 0.1, t1: L('A06').end + 0.2,
      title: '给予带 can_break 组件的工具', badge: 'Java 1.20.5 起',
      cmd: 'give @p iron_pickaxe[can_break={blocks:["cracked_stone_bricks"]},custom_name="破墙镐"]',
      note: '1.20.5 起用数据组件取代旧版 CanDestroy NBT 标签',
      target: project(st, 0.5, 2.2, -15.6),
    });
    toast(g, t, G.marks.pickup + 0.15, '获得工具！', '破墙镐（可破坏裂纹石砖）', 'sprite:pickaxe:pickaxe_breaker');
  },
  cues(s) {
    const G = levelSim(LV_ADV);
    return [
      { t: G.marks.failDig, sfx: 'hit' },
      { t: G.marks.bp1, sfx: 'whoosh' },
      { t: G.marks.pickup, sfx: 'equip' },
      { t: G.marks.breakStart, sfx: 'shatter' },
      { t: G.marks.breakOpen, sfx: 'pop' },
    ];
  },
};

// ========================================================================
// 场景 3：npc（村长 NPC + 文本展示实体 + 交互实体 + 1.21.6 对话框 + /trigger）
// ========================================================================
const npcScene = {
  trans: 'cut',
  bars: () => 0,
  tone: false,
  glow: 0.14,
  satGuard: false,
  look: () => 'contrast(1.05)',
  bloom: () => ({ strength: 0.55, radius: 0.4, threshold: 0.82 }),
  blur: t => blurSamples(levelSim(LV_NPC), t),
  subLift: () => 120,
  frame(t) {
    const W0 = world(), G = levelSim(LV_NPC), S = sceneContext(W0, 'npc');
    const bpA = env(t, G.marks.bpNpc, L('N09').end + 0.2, 0.35, 0.35);
    const interA = env(t, G.marks.interaction - 0.1, L('N04').end + 0.6, 0.25, 0.3);
    W0.st.setPreset(bpA > 0.05 ? mixPreset(SKY.village(), SKY.blueprint(), bpA * 0.46) : SKY.village());
    syncProps(W0, {
      t,
      bpState: { bp: bpA, floorLift: bpA * 0.9, zones: ['npc'], interaction: interA },
      crackBroken: 6,
      pickTaken: true,
    });
    playFrame(S, G, t, { items: customItems() });
    return W0.st;
  },
  overlay(g, t, s, st) {
    const G = levelSim(LV_NPC);
    const bpA = env(t, G.marks.bpNpc, L('N09').end + 0.2, 0.35, 0.35);
    UI.drawBlueprintOverlay(g, t, bpA, prog(t, G.marks.bpNpc, 0.6));
    hud(g, t, G, st, { level: 1, xp: 0.25 });

    // 村长头顶漂浮文本展示实体（text_display）名牌
    const headP = project(st, MAP.ANCHORS.elder[0], MAP.ANCHORS.elder[1] + 2.35, MAP.ANCHORS.elder[2]);
    UI.drawFloatingNameplate(g, headP, '村长', 1);

    // 卡片 1: N01-N02 召唤村长
    UI.drawCommandCard(g, t, {
      t0: L('N02').start - 0.1, t1: L('N02').end + 0.3,
      title: '召唤静止无敌的村长 NPC', badge: '生物 NBT',
      cmd: 'summon villager ~ ~ ~ {NoAI:1b,Invulnerable:1b,Silent:1b,CustomName:"村长"}',
      note: 'NoAI 不走动 · Invulnerable 打不死 · Silent 不出声',
      target: project(st, MAP.ANCHORS.elder[0], 2.0, MAP.ANCHORS.elder[2]),
    });
    // 卡片 2: N03-N03B 文本展示实体
    UI.drawCommandCard(g, t, {
      t0: L('N03').start - 0.1, t1: L('N03B').end + 0.25,
      title: '头顶名牌：文本展示实体', badge: 'Java 1.19.4 起',
      cmd: 'summon text_display ~ ~2.3 ~ {text:"村长"}',
      note: '只负责显示文字，没有碰撞箱，不挡玩家视线',
      target: headP,
    });
    // 卡片 3: N04 交互实体
    UI.drawCommandCard(g, t, {
      t0: L('N04').start - 0.1, t1: L('N04').end + 0.3,
      title: '隐形右键检测：交互实体', badge: 'Java 1.19.4 起',
      cmd: 'summon interaction ~ ~ ~ {width:1f,height:2f,response:1b}',
      note: '看不见、打不死，专门记录哪位玩家右键点击了它',
      target: project(st, MAP.ANCHORS.elder[0], 2.0, MAP.ANCHORS.elder[2]),
    });
    // 对话框 (N05-N08，靠右排布与左侧命令卡片并列不重叠) + 卡片 4: dialog show
    const dlgDone = t >= G.marks.nextLine;
    UI.drawDialog(g, t, {
      t0: G.marks.dialogOpen, t1: L('N09').end + 0.2,
      speaker: '村长',
      body: dlgDone
        ? ['太好了！拿上锻炉旁的余烬之刃，', '穿过北边地牢去讨伐灰烬王吧！']
        : ['北边祭坛里的灰烬王苏醒了，', '村子危在旦夕，你愿意帮忙讨伐它吗？'],
      options: dlgDone ? ['[ 已接受任务 · talk = 1 ]'] : ['接受任务：讨伐灰烬王', '稍后再来'],
      hoverAt: L('N06').start,
      clickAt: G.marks.triggerClick,
      cx: 1380, w: 720, y: 270,
    });
    UI.drawCommandCard(g, t, {
      t0: L('N05').start - 0.1, t1: L('N05').end + 0.35,
      title: '弹出原版对话框', badge: 'Java 1.21.6 起',
      cmd: 'dialog show @p ashen:elder_talk',
      note: '按钮点击时可绑定 run_command，替玩家触发 /trigger',
      x: 56, y: 104, target: [1020, 380],
    });
    // 卡片 5: N06-N09 /trigger 机制
    UI.drawCommandCard(g, t, {
      t0: L('N06').start - 0.1, t1: L('N09').end + 0.2,
      title: '普通玩家唯一能执行的改分命令', badge: 'Java 1.8 起',
      cmd: [
        'scoreboard objectives add talk trigger',
        'scoreboard players enable @a talk',
        'trigger talk set 1',
      ],
      note: '必须先 enable 开放，用一次自动关闭；地图盯住 talk=1 切下一句',
      x: 56, y: 104, target: [1020, 476], typeDur: 1.5,
    });
  },
  cues(s) {
    const G = levelSim(LV_NPC);
    return [
      { t: G.marks.bpNpc, sfx: 'whoosh' },
      { t: G.marks.dialogOpen, sfx: 'click' },
      { t: G.marks.triggerClick, sfx: 'ding' },
    ];
  },
};

// ========================================================================
// 场景 4：quest（记分板 1.5 + dummy 类型 + 侧栏任务进度 0→1→2）
// ========================================================================
const questScene = {
  trans: 'cut',
  bars: () => 0,
  tone: false,
  glow: 0.14,
  satGuard: false,
  look: () => 'contrast(1.05)',
  bloom: () => ({ strength: 0.55, radius: 0.4, threshold: 0.82 }),
  blur: t => blurSamples(levelSim(LV_QST), t),
  subLift: () => 120,
  frame(t) {
    const W0 = world(), G = levelSim(LV_QST), S = sceneContext(W0, 'quest');
    const bpA = env(t, G.marks.bpQuest, L('Q05').end + 0.3, 0.35, 0.35);
    W0.st.setPreset(bpA > 0.05 ? mixPreset(SKY.village(), SKY.blueprint(), bpA * 0.5) : SKY.village());
    syncProps(W0, {
      t,
      bpState: { bp: bpA, floorLift: bpA, zones: ['quest'] },
      crackBroken: 6,
      pickTaken: true,
    });
    playFrame(S, G, t, { items: customItems() });
    return W0.st;
  },
  overlay(g, t, s, st) {
    const G = levelSim(LV_QST);
    const bpA = env(t, G.marks.bpQuest, L('Q05').end + 0.3, 0.35, 0.35);
    UI.drawBlueprintOverlay(g, t, bpA, prog(t, G.marks.bpQuest, 0.55));
    hud(g, t, G, st, { level: 1, xp: 0.35 });

    const sideA = prog(t, G.marks.sidebarIn, 0.35);
    const qVal = t >= G.marks.scoreStep2 ? 2 : t >= G.marks.scoreStep1 ? 1 : 0;
    const statusText = qVal === 0 ? '未接取 (0)' : qVal === 1 ? '讨伐灰烬王 (1)' : '任务完成 (2)';
    UI.drawQuestSidebar(g, t, {
      alpha: sideA,
      title: '任务',
      rows: [
        { label: '任务进度', score: qVal, color: qVal > 0 ? '#55ff55' : '#ffffff' },
        { label: statusText, score: qVal, color: '#ffd866' },
      ],
    });
    UI.drawCommandCard(g, t, {
      t0: L('Q02').start - 0.1, t1: L('Q04').end + 0.25,
      title: '创建 dummy 记分板并显示在侧栏', badge: 'Java 1.5 起',
      cmd: [
        'scoreboard objectives add quest dummy "任务"',
        'scoreboard objectives setdisplay sidebar quest',
      ],
      note: 'dummy 只能由命令修改 · 0 未接 / 1 进行中 / 2 完成',
      target: [W - 360, 320],
    });
    UI.drawCommandCard(g, t, {
      t0: L('Q05').start - 0.1, t1: s.end - 0.15,
      title: '按任务分数分发剧情与触发器', badge: 'Java 1.13 起',
      cmd: 'execute as @a[scores={quest=1}] run function ashen:quest/step1',
      note: '全图判断都写成“如果分数是几，就运行对应函数”',
      target: [W - 360, 320],
    });
    toast(g, t, G.marks.sidebarIn + 0.2, '新任务！', '讨伐北边祭坛的灰烬王', 'sprite:scroll:scroll');
  },
  cues(s) {
    const G = levelSim(LV_QST);
    return [
      { t: G.marks.sidebarIn, sfx: 'ding' },
      { t: G.marks.bpQuest, sfx: 'whoosh' },
      { t: G.marks.scoreStep1, sfx: 'click' },
    ];
  },
};

// ========================================================================
// 场景 5：weapon（余烬之刃：数据组件 custom_name/lore/attribute_modifiers/glint）
// ========================================================================
const weaponScene = {
  trans: 'cut',
  bars: () => 0,
  tone: false,
  glow: 0.16,
  satGuard: false,
  look: () => 'contrast(1.06)',
  bloom: () => ({ strength: 0.65, radius: 0.45, threshold: 0.78 }),
  blur: t => blurSamples(levelSim(LV_WPN), t),
  subLift: () => 120,
  frame(t) {
    const W0 = world(), G = levelSim(LV_WPN), S = sceneContext(W0, 'weapon');
    const bpA = env(t, G.marks.bpWeapon, L('W05').end + 0.3, 0.35, 0.35);
    W0.st.setPreset(bpA > 0.05 ? mixPreset(SKY.village(), SKY.blueprint(), bpA * 0.5) : SKY.village());
    if (!W0.burstAdded.has('wpn_grab')) {
      W0.burstAdded.add('wpn_grab');
      W0.glow.emit(G.marks.grab, 1.2, 60, F.P.spiral([MAP.ANCHORS.forgeStand[0], 1.8, MAP.ANCHORS.forgeStand[2]], 0.9, 2.4, 0.16), ['#ff8030', '#ffd860', '#c080ff'], 730);
    }
    syncProps(W0, {
      t,
      bpState: { bp: bpA, floorLift: bpA, zones: ['weapon'] },
      crackBroken: 6,
      pickTaken: true,
      swordTaken: t >= G.marks.grab + 0.1,
    });
    playFrame(S, G, t, { items: customItems() });
    return W0.st;
  },
  overlay(g, t, s, st) {
    const G = levelSim(LV_WPN);
    const bpA = env(t, G.marks.bpWeapon, L('W05').end + 0.3, 0.35, 0.35);
    UI.drawBlueprintOverlay(g, t, bpA, prog(t, G.marks.bpWeapon, 0.55));
    hud(g, t, G, st, { level: 1, xp: 0.45 });

    UI.drawItemTooltip(g, t, {
      t0: G.marks.tooltip, t1: s.end - 0.2,
      name: '余烬之刃', nameColor: '#ffaa00', icon: 'sprite:sword:sword_ember', glint: true,
      lines: [
        { text: '村长年轻时用过的剑', color: '#aa55ff' },
        { text: ' ', color: '#ffffff' },
        { text: '在主手时：', color: '#aaaaaa' },
        { text: ' +9 攻击伤害', color: '#55ff55' },
        { text: '强制附魔光泽 (enchantment_glint_override)', color: '#c89bff' },
      ],
      x: 1290, y: 210,
    });

    UI.drawCommandCard(g, t, {
      t0: G.marks.bpWeapon, t1: s.end - 0.15,
      title: '1.20.5 物品数据组件（取代旧 NBT tag）', badge: 'Java 1.20.5 起',
      cmd: 'give @p iron_sword[custom_name="余烬之刃",lore=["村长年轻时用过的剑"],attribute_modifiers=[{type:"attack_damage",amount:9,operation:"add_value",id:"ashen:blade",slot:"mainhand"}],enchantment_glint_override=true]',
      note: '1.21.2 起属性名去掉 generic. 前缀 · 直接写 attack_damage',
      x: 56, y: 104, maxCols: 58, target: [1290, 320], typeDur: 1.6,
    });
    toast(g, t, G.marks.grab + 0.15, '获得武器！', '余烬之刃（主手攻击 +9）', 'sprite:sword:sword_ember', { color: '#ffaa00' });
  },
  cues(s) {
    const G = levelSim(LV_WPN);
    return [
      { t: G.marks.grab, sfx: 'equip' },
      { t: G.marks.bpWeapon, sfx: 'whoosh' },
      { t: G.marks.testSwing, sfx: 'hit' },
    ];
  },
};

// ========================================================================
// 场景 6：trap（地牢区域检测 distance=..3、铁栏杆落下、/spawnpoint、40血僵尸真打、屏障方块）
// ========================================================================
const trapScene = {
  trans: 'dip',
  bars: () => 0,
  tone: false,
  glow: 0.15,
  satGuard: false,
  look: () => 'contrast(1.07)',
  bloom: () => ({ strength: 0.62, radius: 0.42, threshold: 0.78 }),
  blur: t => blurSamples(levelSim(LV_TRP), t),
  subLift: () => 120,
  frame(t) {
    const W0 = world(), G = levelSim(LV_TRP), S = sceneContext(W0, 'trap');
    const bpA = Math.max(
      env(t, G.marks.bpTrap, L('T03').end + 0.2, 0.3, 0.35),
      env(t, G.marks.barrierShow - 0.2, L('T05').end + 0.2, 0.25, 0.3)
    );
    const detA = env(t, G.marks.bpTrap, L('T03').end + 0.2, 0.25, 0.35);
    const barA = env(t, G.marks.barrierShow, L('T05').end + 0.3, 0.25, 0.3);
    W0.st.setPreset(bpA > 0.05 ? mixPreset(SKY.dungeon(), SKY.blueprint(), bpA * 0.45) : SKY.dungeon());

    if (!W0.burstAdded.has('trap_fx')) {
      W0.burstAdded.add('trap_fx');
      W0.fx.add(G.marks.gateDrop + 0.25, [0.5, 1.2, -51], { n: 36, speed: 2.2, gravity: 6, size: 0.1, colors: ['#88909a', '#525860'], seed: 740, life: 0.75 });
      W0.glow.emit(G.marks.guardIn, 1.0, 50, F.P.rise([0.5, 1.0, -66.5], 0.9, 2.5, 0.14), ['#ff4840', '#ffb040'], 741);
    }

    syncProps(W0, {
      t,
      bpState: { bp: bpA, floorLift: bpA * 0.9, zones: ['trap'], detect: detA, barrier: barA },
      crackBroken: 6,
      pickTaken: true,
      swordTaken: true,
      gateClosed: clamp((t - G.marks.gateDrop) / 0.32),
    });
    playFrame(S, G, t, {
      items: customItems(),
      shake: tt => 0.10 * env(tt, G.marks.gateDrop + 0.2, G.marks.gateDrop + 0.55, 0.02, 0.3),
    });
    return W0.st;
  },
  overlay(g, t, s, st) {
    const G = levelSim(LV_TRP);
    const bp1 = env(t, G.marks.bpTrap, L('T03').end + 0.2, 0.3, 0.35);
    const bp2 = env(t, G.marks.barrierShow - 0.2, L('T05').end + 0.2, 0.25, 0.3);
    UI.drawBlueprintOverlay(g, t, Math.max(bp1, bp2), bp2 > bp1 ? prog(t, G.marks.barrierShow - 0.2, 0.5) : prog(t, G.marks.bpTrap, 0.5));
    hud(g, t, G, st, { level: 2, xp: 0.6 });
    actionBar(g, t, G.marks.guardIn - 0.3, '已设置重生点：12, 64, -76', '#55ff55', 2.4);

    UI.drawCommandCard(g, t, {
      t0: G.marks.bpTrap, t1: L('T02').end + 0.35,
      title: '无压力板区域触发（半径 3 格）', badge: 'Java 1.13 起',
      cmd: 'execute positioned 12 64 -80 if entity @a[distance=..3] run function ashen:trap',
      note: '检测圆心 3 格内有无玩家，有则执行机关函数',
      target: project(st, MAP.ANCHORS.trapTrigger[0], 1.2, MAP.ANCHORS.trapTrigger[2]),
    });
    UI.drawCommandCard(g, t, {
      t0: L('T03').start - 0.05, t1: L('T03').end + 0.25,
      title: '关门 · 设置检查点', badge: 'Java 1.4.2 起',
      cmd: 'spawnpoint @a 12 64 -76',
      note: '把复活点定在地牢门口，阵亡不必重跑全图',
    });
    UI.drawCommandCard(g, t, {
      t0: L('T04').start - 0.1, t1: L('T04').end + 0.25,
      title: '召唤 40 血强化怪（普通僵尸 2 倍）', badge: 'Java 1.21.2 属性写法',
      cmd: 'summon zombie 14 64 -86 {CustomName:"灰烬守卫",attributes:[{id:"max_health",base:40}],Health:40f}',
      note: '同时改 max_health 上限与当前 Health，进场满血 40',
      target: project(st, sample(G.guard, Math.min(t, G.guard.deadAt)).x, 2.3, sample(G.guard, Math.min(t, G.guard.deadAt)).z),
    });
    UI.drawCommandCard(g, t, {
      t0: G.marks.barrierShow - 0.1, t1: s.end - 0.15,
      title: '隐形空气墙：屏障方块', badge: 'Java 1.8 起',
      cmd: 'setblock ~ ~ ~ barrier',
      note: '放下后完全隐形，防止玩家翻墙跳过机关流程',
      target: project(st, MAP.ANCHORS.barrierWall[0], 2.2, MAP.ANCHORS.barrierWall[2]),
      accent: '#ff5252',
    });
  },
  cues(s) {
    const G = levelSim(LV_TRP);
    const out = [
      { t: G.marks.gateDrop + 0.15, sfx: 'boom' },
      { t: G.marks.bpTrap, sfx: 'whoosh' },
      { t: G.marks.guardIn, sfx: 'riser' },
      { t: G.marks.barrierShow, sfx: 'click' },
      { t: s.start + 0.1, sfx: 'score', name: 'germany2' },
    ];
    for (const [tt] of G.hits) out.push({ t: tt, sfx: 'hit' });
    out.push({ t: G.marks.guardDie + 0.7, sfx: 'pop' });
    return out;
  },
};

// ========================================================================
// 场景 7：loot（战利品表宝箱 1.9 + 地牢钥匙 + lock 物品条件锁）
// ========================================================================
const lootScene = {
  trans: 'cut',
  bars: () => 0,
  tone: false,
  glow: 0.15,
  satGuard: false,
  look: () => 'contrast(1.06)',
  bloom: () => ({ strength: 0.6, radius: 0.42, threshold: 0.80 }),
  blur: t => blurSamples(levelSim(LV_LOT), t),
  subLift: () => 120,
  frame(t) {
    const W0 = world(), G = levelSim(LV_LOT), S = sceneContext(W0, 'loot');
    const bpA = Math.max(
      env(t, G.marks.bpLoot1, L('L03').end + 0.25, 0.3, 0.35),
      env(t, G.marks.bpLoot2, L('L06').end + 0.2, 0.3, 0.35)
    );
    W0.st.setPreset(bpA > 0.05 ? mixPreset(SKY.vault(), SKY.blueprint(), bpA * 0.45) : SKY.vault());

    if (!W0.burstAdded.has('loot_fx')) {
      W0.burstAdded.add('loot_fx');
      W0.glow.emit(G.marks.chest1 + 0.1, 1.3, 60, F.P.rise([MAP.ANCHORS.lootChest[0], 1.5, MAP.ANCHORS.lootChest[2]], 0.5, 2.0, 0.13), ['#ffe066', '#ffffff', '#68f0ff'], 750);
      W0.glow.emit(G.marks.chest2 + 0.1, 1.4, 80, F.P.burst([MAP.ANCHORS.lockedChest[0], 1.8, MAP.ANCHORS.lockedChest[2]], 3.6, 4, 0.16), ['#ffd84a', '#55ff88', '#ffffff'], 751);
    }

    const keyU = clamp((t - G.marks.chest1 - 0.15) / 0.9);
    const keyPos = (t >= G.marks.chest1 + 0.15 && t < G.marks.gotKey)
      ? [MAP.ANCHORS.lootChest[0], 1.5 + E.outBack(keyU) * 1.15, MAP.ANCHORS.lootChest[2]]
      : null;

    syncProps(W0, {
      t,
      bpState: { bp: bpA, floorLift: bpA, zones: ['loot'] },
      crackBroken: 6,
      pickTaken: true,
      swordTaken: true,
      gateClosed: 1,
      chest1Open: E.outCubic(prog(t, G.marks.chest1, 0.28)),
      chest2Open: E.outCubic(prog(t, G.marks.chest2, 0.32)),
      keyPos,
      unlockCfg: { t0: G.marks.chest2, dur: 1.4, pos: [MAP.ANCHORS.lockedChest[0], 1.0, MAP.ANCHORS.lockedChest[2]], op: 0.78 },
    });
    playFrame(S, G, t, { items: customItems() });
    return W0.st;
  },
  overlay(g, t, s, st) {
    const G = levelSim(LV_LOT);
    const bp1 = env(t, G.marks.bpLoot1, L('L03').end + 0.25, 0.3, 0.35);
    const bp2 = env(t, G.marks.bpLoot2, L('L06').end + 0.2, 0.3, 0.35);
    UI.drawBlueprintOverlay(g, t, Math.max(bp1, bp2), bp2 > bp1 ? prog(t, G.marks.bpLoot2, 0.5) : prog(t, G.marks.bpLoot1, 0.5));
    hud(g, t, G, st, { level: 3, xp: 0.72 });

    UI.drawCommandCard(g, t, {
      t0: G.marks.bpLoot1, t1: L('L03').end + 0.25,
      title: '打开瞬间才生成的战利品表', badge: 'Java 1.9 起',
      cmd: 'setblock 10 64 -90 chest{LootTable:"ashen:chests/vault"}',
      note: '箱子仅保存表名，第一次打开时按权重随机抽取并移除标签',
      target: project(st, MAP.ANCHORS.lootChest[0], 1.5, MAP.ANCHORS.lootChest[2]),
    });
    toast(g, t, G.marks.gotKey, '获得物品！', '地牢钥匙（可解锁密室宝箱）', 'sprite:key:key_gold');

    UI.drawCommandCard(g, t, {
      t0: G.marks.bpLoot2, t1: s.end - 0.15,
      title: '容器 lock 组件：校验主手物品名', badge: 'Java 1.20.5 起',
      cmd: 'setblock 12 64 -96 chest{lock:{components:{"minecraft:custom_name":"地牢钥匙"}}}',
      note: '主手拿着匹配条件的物品才打得开，否则弹出动作栏锁定提示',
      target: project(st, MAP.ANCHORS.lockedChest[0], 1.6, MAP.ANCHORS.lockedChest[2]),
    });
    actionBar(g, t, G.marks.chest2 + 0.05, '已使用 [地牢钥匙] 解开密室锁！', '#55ff55', 2.0);
  },
  cues(s) {
    const G = levelSim(LV_LOT);
    return [
      { t: G.marks.chest1, sfx: 'chest' },
      { t: G.marks.bpLoot1, sfx: 'whoosh' },
      { t: G.marks.gotKey, sfx: 'equip' },
      { t: G.marks.bpLoot2, sfx: 'whoosh' },
      { t: G.marks.chest2, sfx: 'ding' },
    ];
  },
};

// ========================================================================
// 场景 8：loop（全景掀开整张地图地板！7 组地下命令方块阵列 + 20Hz 信号网）
// ========================================================================
const loopScene = {
  trans: 'dissolve',
  bars: () => 1,
  tone: false,
  glow: 0.2,
  satGuard: false,
  look: () => 'contrast(1.08)',
  bloom: () => ({ strength: 0.78, radius: 0.5, threshold: 0.70 }),
  blur: () => 1,
  subLift: () => 165,
  frame(t, s) {
    const W0 = world(), st = W0.st;
    const u = clamp((t - s.start) / Math.max(0.1, s.end - s.start));
    const bpA = clamp(prog(t, s.start + 0.25, 0.85));
    st.setPreset(mixPreset(SKY.vault(), SKY.blueprint(), bpA));

    // 高空拉远俯瞰全图：从宝箱密室一路拉升俯瞰村庄 → 地牢 → 祭坛的整张地下命令方块网络
    const keys = [
      [14, 18, -76],
      [26, 30, -58],
      [28, 36, -34],
      [22, 34, -68],
      [16, 26, -102],
    ];
    const tgts = [
      [0.5, -2.5, -70],
      [0.5, -2.5, -52],
      [0.5, -2.5, -38],
      [0.5, -2.5, -74],
      [0.5, -2.5, -114],
    ];
    const n = keys.length - 1, f = u * n, i = Math.min(n - 1, Math.floor(f)), k = E.inOutSine(f - i);
    st.camera.rotation.order = 'YXZ';
    st.camera.fov = 58;
    st.camera.updateProjectionMatrix();
    st.camera.position.set(...keys[i].map((v, j) => lerp(v, keys[i + 1][j], k)));
    const tgt = tgts[i].map((v, j) => lerp(v, tgts[i + 1][j], k));
    st.camera.lookAt(...tgt);
    st.camera.updateMatrixWorld();
    st.focus.set(tgt[0], 0, tgt[2]);
    st.placeSun();
    if (W0.st.camera.children.length) W0.st.camera.children.forEach(c => { c.visible = false; });

    syncProps(W0, {
      t,
      bpState: { bp: bpA, floorLift: bpA, zones: [], allConduits: bpA, tickSpeed: 6.0 },
      crackBroken: 6,
      pickTaken: true,
      swordTaken: true,
      gateClosed: 1,
      chest1Open: 1,
      chest2Open: 1,
    });
    W0.fx.update(t);
    W0.glow.update(t);
    return st;
  },
  overlay(g, t, s) {
    const bpA = clamp(prog(t, s.start + 0.25, 0.85));
    UI.drawBlueprintOverlay(g, t, bpA, prog(t, s.start + 0.25, 0.75), 138);
    UI.drawTickMeter(g, t, env(t, L('P03').start - 0.1, s.end - 0.2, 0.3, 0.3), 160);

    UI.drawCommandCard(g, t, {
      t0: L('P03').start - 0.1, t1: L('P05').end + 0.25,
      title: '函数循环：#minecraft:tick 标签', badge: '函数 1.12 起',
      cmd: [
        'data/minecraft/tags/function/tick.json',
        '{"values": ["ashen:tick"]}',
      ],
      note: '每秒固定执行 20 刻（每刻 50 毫秒）· 所有检测实时轮询',
      x: 56, y: 214, prefix: '',
    });
    UI.drawCommandCard(g, t, {
      t0: L('P06').start - 0.1, t1: L('P06').end + 0.25,
      title: '数据包（Data Pack）统一打包', badge: 'Java 1.13 起',
      cmd: 'data/ashen/{function, loot_table, dialog}/',
      note: '函数、战利品表、对话框全收进同一个数据包目录',
      x: 56, y: 214, prefix: '',
    });
    UI.drawCommandCard(g, t, {
      t0: L('P07').start - 0.1, t1: s.end - 0.2,
      title: '1.13 链式重写 /execute', badge: 'Java 1.13 重写',
      cmd: 'execute positioned 12 64 -80 if entity @a[distance=..3] run function ashen:trap',
      note: '一节接一节拼接位置、条件与动作，现代 RPG 地图的骨架',
      x: 56, y: 214,
    });
  },
  cues(s) {
    return [
      { t: s.start + 0.2, sfx: 'whoosh' },
      { t: L('P04').start, sfx: 'click' },
      { t: s.start + 0.1, sfx: 'score', name: 'egg' },
    ];
  },
};

// ========================================================================
// 场景 9：boss1（灰烬王登场、/bossbar 300 血、体型 2 倍、一阶段打至 150 血以下）
// ========================================================================
const boss1Scene = {
  trans: 'dip',
  bars: () => 0,
  tone: false,
  glow: 0.18,
  satGuard: false,
  look: () => 'contrast(1.07)',
  bloom: () => ({ strength: 0.72, radius: 0.46, threshold: 0.74 }),
  blur: t => blurSamples(levelSim(LV_BS1), t),
  subLift: () => 120,
  frame(t) {
    const W0 = world(), G = levelSim(LV_BS1), S = sceneContext(W0, 'boss1');
    const bpA = Math.max(
      env(t, G.marks.bpBoss1, L('B04').end + 0.25, 0.3, 0.35),
      env(t, G.marks.bpSync, L('B06').end + 0.2, 0.3, 0.35)
    );
    W0.st.setPreset(bpA > 0.05 ? mixPreset(SKY.altar(), SKY.blueprint(), bpA * 0.42) : SKY.altar());

    if (!W0.burstAdded.has('boss1_fx')) {
      W0.burstAdded.add('boss1_fx');
      W0.fx.add(G.marks.bossIn, [0.5, 1.5, -123.5], { n: 120, speed: 3.6, gravity: -0.6, size: 0.15, colors: ['#ff5020', '#ffd050', '#ffffff'], seed: 760, life: 1.3, up: 1.0 });
      W0.glow.emit(G.marks.bossIn, 1.4, 150, F.P.rise([0.5, 1.0, -123.5], 2.0, 6.0, 0.22), ['#ff6a28', '#ffd860', '#ffffff'], 761);
    }

    syncProps(W0, {
      t,
      bpState: { bp: bpA, floorLift: bpA * 0.85, zones: ['boss'] },
      crackBroken: 6,
      pickTaken: true,
      swordTaken: true,
      gateClosed: 1,
      chest1Open: 1,
      chest2Open: 1,
      pillarCfg: { t0: G.marks.bossIn - 0.1, dur: 1.6, pos: [0.5, 1.0, -123.5], op: 0.92 },
    });
    if (W0.st.camera.children.length) W0.st.camera.children.forEach(c => { c.visible = true; });
    playFrame(S, G, t, {
      items: customItems(),
      shake: tt => 0.14 * env(tt, G.marks.bossIn, G.marks.bossIn + 0.6, 0.02, 0.55),
    });
    return W0.st;
  },
  overlay(g, t, s, st) {
    const G = levelSim(LV_BS1);
    const bp1 = env(t, G.marks.bpBoss1, L('B04').end + 0.25, 0.3, 0.35);
    const bp2 = env(t, G.marks.bpSync, L('B06').end + 0.2, 0.3, 0.35);
    UI.drawBlueprintOverlay(g, t, Math.max(bp1, bp2), bp2 > bp1 ? prog(t, G.marks.bpSync, 0.5) : prog(t, G.marks.bpBoss1, 0.5));
    flash(g, t, G.marks.bossIn, 0.6, '255,180,90', 0.55);

    hud(g, t, G, st, { level: 4, xp: 0.85, noBossBar: true });

    const barA = prog(t, G.mobs[0].barFrom, 0.35);
    const bossHp = G.hpAt('boss', t);
    UI.drawBossBar(g, t, { alpha: barA, name: '灰烬王', hp: bossHp, maxHp: 300, showValue: bp1 > 0.2 || bp2 > 0.2 });

    UI.drawCommandCard(g, t, {
      t0: G.marks.bpBoss1, t1: L('B03').end + 0.25,
      title: '自定义 Boss 血条（/bossbar）', badge: 'Java 1.13 起',
      cmd: [
        'bossbar add ashen:boss "灰烬王"',
        'bossbar set ashen:boss max 300',
        'bossbar set ashen:boss color red',
      ],
      note: '名字、颜色、分格数、最大值（300）全部由命令控制',
      x: 56, y: 120, target: [W / 2, 82],
    });
    UI.drawCommandCard(g, t, {
      t0: G.marks.bpSummon, t1: L('B04').end + 0.25,
      title: '召唤 2 倍体型 · 300 血 Boss', badge: 'scale 1.20.5 起',
      cmd: 'summon wither_skeleton ~ ~ ~ {Tags:["boss"],CustomName:"灰烬王",attributes:[{id:"max_health",base:300},{id:"scale",base:2}],Health:300f}',
      note: 'scale 属性把凋灵骷髅等比放大两倍',
      x: 56, y: 120, target: project(st, sample(G.boss, t).x, 3.6, sample(G.boss, t).z),
    });
    UI.drawCommandCard(g, t, {
      t0: G.marks.bpSync, t1: s.end - 0.15,
      title: '每刻同步血量 · 低于 150 切二阶段', badge: 'Java 1.13 execute store',
      cmd: [
        'execute store result bossbar ashen:boss value run data get entity @e[tag=boss,limit=1] Health',
        'execute store result score #hp boss run data get entity @e[tag=boss,limit=1] Health',
        'execute if score #hp boss matches ..150 run function ashen:phase2',
      ],
      note: `实时血量：${Math.round(bossHp)} / 300${bossHp <= 150 ? ' → 已触发 phase2！' : ''}`,
      x: 56, y: 120, maxCols: 60, target: [W / 2, 82], typeDur: 1.5,
    });
    if (t >= G.marks.phase2) {
      actionBar(g, t, G.marks.phase2, '灰烬王血量低于 150 —— 进入第二阶段！', '#ff6040', 2.4);
    }
  },
  cues(s) {
    const G = levelSim(LV_BS1);
    const out = [
      { t: s.start + 0.1, sfx: 'score', name: 'peak' },
      { t: G.marks.bossIn - 0.35, sfx: 'riser' },
      { t: G.marks.bossIn, sfx: 'braam' },
      { t: G.marks.bpBoss1, sfx: 'whoosh' },
      { t: G.marks.phase2, sfx: 'boom' },
    ];
    for (const [tt] of G.hits) out.push({ t: tt, sfx: 'hit' });
    return out;
  },
};

// ========================================================================
// 场景 10：boss2（二阶段方块展示实体法阵预警 → 1 秒冲击波 /damage → 击败 /playsound + /title）
// ========================================================================
const boss2Scene = {
  trans: 'cut',
  bars: () => 0,
  tone: false,
  glow: 0.2,
  satGuard: false,
  look: () => 'contrast(1.08)',
  bloom: () => ({ strength: 0.82, radius: 0.48, threshold: 0.72 }),
  blur: t => blurSamples(levelSim(LV_BS2), t),
  subLift: () => 120,
  frame(t) {
    const W0 = world(), G = levelSim(LV_BS2), S = sceneContext(W0, 'boss2');
    const bpA = Math.max(
      env(t, L('S02').start - 0.1, L('S02').end + 0.3, 0.25, 0.3),
      env(t, G.marks.bpDamage, L('S06').end + 0.25, 0.25, 0.3)
    );
    W0.st.setPreset(bpA > 0.05 ? mixPreset(SKY.altar(), SKY.blueprint(), bpA * 0.4) : SKY.altar());

    const circleCenter = [0.5, 1.0, -114.0];
    if (!W0.burstAdded.has('boss2_fx')) {
      W0.burstAdded.add('boss2_fx');
      W0.glow.emit(G.marks.runeWarn, Math.max(1.2, G.marks.runeHit - G.marks.runeWarn), 90, F.P.rise(circleCenter, 3.6, 2.2, 0.18), ['#ff5520', '#ffb838', '#ffe880'], 770);
      W0.glow.emit(G.marks.runeHit, 1.1, 140, F.P.burst([circleCenter[0], 1.5, circleCenter[2]], 7.5, 5, 0.24), ['#ff4018', '#ffaa28', '#ffffff'], 771);
      W0.fx.add(G.marks.runeHit, [circleCenter[0], 1.4, circleCenter[2]], { n: 90, speed: 5.5, gravity: 7, size: 0.14, colors: ['#ff6820', '#ffaa30', '#442828'], seed: 772, life: 1.0, up: 1.4 });
    }

    syncProps(W0, {
      t,
      bpState: { bp: bpA, floorLift: bpA * 0.85, zones: ['boss'] },
      crackBroken: 6,
      pickTaken: true,
      swordTaken: true,
      gateClosed: 1,
      chest1Open: 1,
      chest2Open: 1,
      circleCfg: { center: circleCenter, tWarn: G.marks.runeWarn, tHit: G.marks.runeHit, radius: 3.8 },
    });
    playFrame(S, G, t, {
      items: customItems(),
      shake: tt => Math.max(
        0.22 * env(tt, G.marks.runeHit, G.marks.runeHit + 0.5, 0.02, 0.45),
        0.18 * env(tt, G.marks.bossDie, G.marks.bossDie + 0.65, 0.02, 0.55)
      ),
    });
    return W0.st;
  },
  overlay(g, t, s, st) {
    const G = levelSim(LV_BS2);
    const bp1 = env(t, L('S02').start - 0.1, L('S02').end + 0.3, 0.25, 0.3);
    const bp2 = env(t, G.marks.bpDamage, L('S06').end + 0.25, 0.25, 0.3);
    UI.drawBlueprintOverlay(g, t, Math.max(bp1, bp2), bp2 > bp1 ? prog(t, G.marks.bpDamage, 0.5) : prog(t, L('S02').start - 0.1, 0.5));
    flash(g, t, G.marks.runeHit, 0.45, '255,90,40', 0.45);
    flash(g, t, G.marks.bossDie, 0.85, '255,244,200', 0.65);

    hud(g, t, G, st, { level: t > G.marks.bossDie ? 5 : 4, xp: t > G.marks.bossDie ? 0.95 : 0.88, noBossBar: true });

    const barA = 1 - prog(t, G.marks.bossDie + 1.0, 0.45);
    UI.drawBossBar(g, t, { alpha: barA, name: '灰烬王', hp: G.hpAt('boss', t), maxHp: 300, showValue: true });

    UI.drawCommandCard(g, t, {
      t0: L('S02').start - 0.1, t1: L('S02').end + 0.3,
      title: '地面技能预警：粒子 + 方块展示实体', badge: 'Java 1.19.4 起',
      cmd: 'particle flame ~ ~0.1 ~ 3 0 3 0 40',
      note: 'block_display 支持平滑插值旋转与缩放，做出法阵预警',
      x: 56, y: 120, target: project(st, 0.5, 1.3, -114.0), accent: '#ff9640',
    });
    UI.drawCommandCard(g, t, {
      t0: G.marks.bpDamage, t1: L('S05').end + 0.25,
      title: '精准结算技能伤害（/damage）', badge: 'Java 1.19.4 起',
      cmd: 'damage @a[distance=..4] 8 minecraft:magic by @e[tag=boss,limit=1]',
      note: '数值 8 · 魔法伤害类型 · 击杀归属算在灰烬王头上',
      x: 56, y: 120, accent: '#ff6448',
    });
    UI.drawCommandCard(g, t, {
      t0: L('S06').start - 0.1, t1: L('S06').end + 0.35,
      title: '击败演出：音效 + 屏幕大标题', badge: '1.6.1 / 1.8',
      cmd: [
        'playsound entity.wither.shoot hostile @a',
        'title @a title "灰烬王倒下了"',
      ],
      note: '声效与标题齐出，给 Boss 战画上完整句号',
      x: 56, y: 120,
    });
    // 原版 /title 大字：灰烬王倒下了
    HUD.title(g, t, G.marks.titleShow, s.end - 0.15, '灰烬王倒下了', '任务进度：2 / 2', { color: '#ffd866', subColor: '#7ef2a6', size: 88 });
  },
  cues(s) {
    const G = levelSim(LV_BS2);
    const out = [
      { t: G.marks.runeWarn, sfx: 'riser' },
      { t: G.marks.runeHit, sfx: 'boom' },
      { t: G.marks.bpDamage, sfx: 'whoosh' },
      { t: G.marks.bossDie, sfx: 'boom' },
      { t: G.marks.bossDie + 0.45, sfx: 'confetti' },
      { t: G.marks.titleShow, sfx: 'ding' },
    ];
    for (const [tt] of G.hits) out.push({ t: tt, sfx: 'hit' });
    return out;
  },
};

// ========================================================================
// 场景 11：ending（回到晨光村庄、村长换台词 quest=2、温和蓝图总结与收尾）
// ========================================================================
const endingScene = {
  trans: 'dissolve',
  bars: t => E.inOutSine(prog(t, L('E02').start - 0.2, 0.85)),
  tone: false,
  glow: 0.18,
  satGuard: false,
  look: () => 'contrast(1.05)',
  bloom: () => ({ strength: 0.62, radius: 0.44, threshold: 0.80 }),
  blur: t => (t < L('E02').start ? blurSamples(levelSim(LV_END), t) : 1),
  subLift: () => 165,
  frame(t, s) {
    const W0 = world(), G = levelSim(LV_END), S = sceneContext(W0, 'ending');
    const bpA = env(t, G.marks.bpOutro, L('E04').start + 0.1, 0.4, 0.55);
    W0.st.setPreset(bpA > 0.05 ? mixPreset(SKY.ending(), SKY.blueprint(), bpA * 0.55) : SKY.ending());

    const riseU = E.inOutSine(prog(t, L('E02').start, Math.max(1, s.end - L('E02').start - 0.5)));
    const cut = riseU > 0.01 ? {
      pos: [lerp(0.5, 16, riseU), lerp(2.7, 22, riseU), lerp(-26.8, -10, riseU)],
      tgt: [0.5, lerp(2.3, -1.5, E.inOutSine(bpA)), lerp(-29.5, -36, riseU)],
      fov: lerp(70, 56, riseU),
    } : null;

    syncProps(W0, {
      t,
      bpState: { bp: bpA, floorLift: bpA, zones: [], allConduits: bpA * 0.85 },
      crackBroken: 6,
      pickTaken: true,
      swordTaken: true,
      gateClosed: 1,
      chest1Open: 1,
      chest2Open: 1,
    });
    playFrame(S, G, t, { items: customItems(), cut: () => cut });
    return W0.st;
  },
  overlay(g, t, s, st) {
    const G = levelSim(LV_END);
    const bpA = env(t, G.marks.bpOutro, L('E04').start + 0.1, 0.4, 0.55);
    const barH = 138 * E.inOutSine(prog(t, L('E02').start - 0.2, 0.85));
    UI.drawBlueprintOverlay(g, t, bpA, prog(t, G.marks.bpOutro, 0.65), barH);

    const hudA = 1 - prog(t, L('E02').start - 0.1, 0.5);
    if (hudA > 0.05) {
      g.save(); g.globalAlpha = hudA;
      hud(g, t, G, st, { level: 5, xp: 1.0 });
      g.restore();
    }

    const headP = project(st, MAP.ANCHORS.elder[0], MAP.ANCHORS.elder[1] + 2.35, MAP.ANCHORS.elder[2]);
    UI.drawFloatingNameplate(g, headP, '村长', hudA);

    UI.drawQuestSidebar(g, t, {
      alpha: env(t, s.start + 0.2, L('E02').end, 0.3, 0.4),
      title: '任务',
      rows: [
        { label: '任务进度', score: t >= G.marks.questDone ? 2 : 1, color: '#55ff55' },
        { label: t >= G.marks.questDone ? '灰烬王已击败' : '汇报村长', score: 2, color: '#ffd866' },
      ],
    });
    actionBar(g, t, s.start + 0.5, '[村长] 灰烬王冠终于重归安宁了，谢谢你！', '#ffd866', 3.4);

    // 结束语标题卡（不问评论区、不说快去玩，严格遵守 S8）
    areaTitle(g, t, G.marks.titleEnd, s.end, '拆开一张 RPG 地图', '我的世界小游戏起源 · 第九期 · 完', {
      y: 430, size: 76, color: '#ffd36a', shadow: 'rgba(255,180,70,0.55)',
    });
  },
  cues(s) {
    const G = levelSim(LV_END);
    return [
      { t: s.start + 0.1, sfx: 'score', name: 'outro' },
      { t: G.marks.questDone, sfx: 'ding' },
      { t: G.marks.bpOutro, sfx: 'whoosh' },
    ];
  },
};

// ========================================================================
// 双封面：16:9（cover.png）& 4:3（cover-4x3.png，内容收进中间 1440×1080 安全区）
// ========================================================================
function makeCover(is43) {
  return {
    trans: 'cut',
    bars: () => 0,
    tone: false,
    glow: 0.22,
    satGuard: false,
    look: () => 'contrast(1.09) saturate(1.10)',
    bloom: () => ({ strength: 0.82, radius: 0.48, threshold: 0.72 }),
    blur: () => 1,
    subLift: () => 0,
    frame() {
      const W0 = world(), st = W0.st;
      st.setPreset(mixPreset(SKY.altar(), SKY.blueprint(), 0.28));
      st.camera.rotation.order = 'YXZ';
      st.camera.fov = is43 ? 62 : 56;
      st.camera.updateProjectionMatrix();
      // 低角度英雄构图：画面下半截掀开地板透出地下三色发光命令方块阵列，中景是高大灰烬王与余烬之刃
      st.camera.position.set(is43 ? 4.8 : 6.4, 5.2, -106.5);
      st.camera.lookAt(0.5, 1.5, -119.0);
      st.camera.updateMatrixWorld();
      st.focus.set(0.5, 1.0, -118.0);
      st.placeSun();
      if (W0.st.camera.children.length) W0.st.camera.children.forEach(c => { c.visible = false; });

      syncProps(W0, {
        t: 2.4,
        bpState: { bp: 0.95, floorLift: 0.88, zones: ['boss'], allConduits: 0.9 },
        crackBroken: 6,
        pickTaken: true,
        swordTaken: true,
        gateClosed: 1,
        chest1Open: 1,
        chest2Open: 1,
        showCover: true,
        circleCfg: { center: [0.5, 1.0, -116.5], tWarn: 1.6, tHit: 3.6, radius: 4.2 },
      });
      W0.fx.update(2.4);
      W0.glow.update(2.4);
      return st;
    },
    overlay(g) {
      // 轻度蓝图网格（只铺下半部地板区域，衬托“掀开地板”视觉主题）
      g.save();
      g.globalAlpha = 0.16;
      g.strokeStyle = '#58d2ff'; g.lineWidth = 1;
      g.beginPath();
      for (let x = 60; x < W; x += 60) { g.moveTo(x + 0.5, H * 0.45); g.lineTo(x + 0.5, H); }
      for (let y = Math.round(H * 0.45); y < H; y += 60) { g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); }
      g.stroke();
      g.restore();

      // 上方暗化渐变衬托主标题
      const gr = g.createLinearGradient(0, 0, 0, 420);
      gr.addColorStop(0, 'rgba(5, 10, 22, 0.84)');
      gr.addColorStop(0.68, 'rgba(5, 10, 22, 0.44)');
      gr.addColorStop(1, 'rgba(5, 10, 22, 0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, 420);

      // 系列徽章
      O.chip(g, W / 2, 110, '我的世界小游戏起源 · EP09', {
        align: 'center', size: is43 ? 28 : 30, color: '#ffe07a',
        bg: 'rgba(10, 22, 42, 0.86)', border: 'rgba(90, 220, 255, 0.65)',
      });
      // 主标题
      O.txt(g, '拆开一张 RPG 地图', W / 2, is43 ? 248 : 254, {
        size: is43 ? 104 : 126, family: O.FONT.serif, weight: 900, align: 'center',
        gradient: ['#fffcf0', '#ffe49e', '#ffae42'],
        stroke: '#0a1020', strokeW: 12,
        glow: 'rgba(255, 165, 60, 0.55)', glowBlur: 28,
      });
      // 副标
      O.txt(g, '无模组 · 掀开地板看懂原版命令与机制（Java 26.3）', W / 2, is43 ? 320 : 332, {
        size: is43 ? 34 : 38, family: O.FONT.sans, weight: 700, align: 'center',
        color: '#a8ecff', stroke: 'rgba(6, 14, 28, 0.9)', strokeW: 6,
      });

      // 右下迷你命令卡片装饰（4:3 留在 x <= 1620 安全区内）
      const cardX = is43 ? 300 : 88;
      UI.drawCommandCard(g, 3.0, {
        t0: 0, t1: 10,
        title: '地下命令方块链 · 20 TPS', badge: '1080p 120 帧',
        cmd: 'execute if score #hp boss matches ..150 run function ashen:phase2',
        x: cardX, y: H - 220, maxCols: is43 ? 46 : 56, typeDur: 0.1,
      });
    },
    cues: () => [],
  };
}

export const placeholderScene = openScene;
export const SCENES_RPG = {
  open: openScene,
  adventure: advScene,
  npc: npcScene,
  quest: questScene,
  weapon: weaponScene,
  trap: trapScene,
  loot: lootScene,
  loop: loopScene,
  boss1: boss1Scene,
  boss2: boss2Scene,
  ending: endingScene,
};
export const coverScene = makeCover(false);
export const cover43Scene = makeCover(true);
