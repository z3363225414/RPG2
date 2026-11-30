// EP09《拆开一张 RPG 地图》· 原创示范地图《灰烬王冠》世界布局（纯数据，不依赖 THREE，供 node 测试与浏览器共用）。
// 严格对齐 terrain.js 走廊 CORR（x -17..17, z 9..-133）与地牢小山 DUNGEON_HILL（z -48..-72），
// 让山川、西湖、东崖瀑布与主线五段关卡无缝衔接。
import { makeMap, hash } from './levels/lib.js';

export const ANCHORS = {
  villageSpawn: [0.5, 1, 5.5],
  pickaxeStand: [-3.5, 1, -11.5],
  crackWall: [0.5, 2, -16],
  elder: [0.5, 1, -29.5],
  forgeStand: [-4.5, 1, -30.5],
  noticeBoard: [5.5, 1, -30.5],
  dungeonEntry: [0.5, 1, -47.5],
  trapGate: [0.5, 2, -51],
  trapTrigger: [0.5, 1, -55.5],
  barrierWall: [3.5, 2, -59],
  guardSpawn: [0.5, 1, -66.5],
  lootChest: [-2.5, 1, -80.5],
  lockedChest: [0.5, 1, -89.5],
  altarCenter: [0.5, 1, -116],
  bossSpawn: [0.5, 1, -123.5],
};

// 每个区域地下 y = -2 藏着的原版三色命令方块链（脉冲橙 impulse / 连锁绿 chain / 循环紫 repeat）
export const CMD_VAULTS = {
  adventure: [
    { pos: [-1, -2, -14], kind: 'impulse', cmd: 'gamemode adventure @a' },
    { pos: [0, -2, -14], kind: 'chain', cmd: 'give @p iron_pickaxe[can_break={blocks:["cracked_stone_bricks"]},custom_name="破墙镐"]' },
    { pos: [1, -2, -14], kind: 'chain', cmd: 'title @a actionbar "冒险模式"' },
  ],
  npc: [
    { pos: [-2, -2, -29], kind: 'impulse', cmd: 'summon villager ~ ~ ~ {NoAI:1b,Invulnerable:1b,Silent:1b,CustomName:"村长"}' },
    { pos: [-1, -2, -29], kind: 'chain', cmd: 'summon text_display ~ ~2.3 ~ {text:"村长"}' },
    { pos: [0, -2, -29], kind: 'chain', cmd: 'summon interaction ~ ~ ~ {width:1f,height:2f,response:1b}' },
    { pos: [1, -2, -29], kind: 'repeat', cmd: 'dialog show @p ashen:elder_talk' },
    { pos: [2, -2, -29], kind: 'chain', cmd: 'scoreboard players enable @a talk' },
    { pos: [3, -2, -29], kind: 'chain', cmd: 'trigger talk set 1' },
  ],
  quest: [
    { pos: [3, -2, -32], kind: 'impulse', cmd: 'scoreboard objectives add quest dummy "任务"' },
    { pos: [4, -2, -32], kind: 'chain', cmd: 'scoreboard objectives setdisplay sidebar quest' },
    { pos: [5, -2, -32], kind: 'repeat', cmd: 'execute as @a[scores={quest=1}] run function ashen:quest/step1' },
  ],
  weapon: [
    { pos: [-5, -2, -31], kind: 'impulse', cmd: 'give @p iron_sword[custom_name="余烬之刃",...]' },
    { pos: [-4, -2, -31], kind: 'chain', cmd: 'enchantment_glint_override=true' },
  ],
  trap: [
    { pos: [-1, -2, -55], kind: 'repeat', cmd: 'execute positioned 12 64 -80 if entity @a[distance=..3] run function ashen:trap' },
    { pos: [0, -2, -55], kind: 'chain', cmd: 'spawnpoint @a 12 64 -76' },
    { pos: [1, -2, -55], kind: 'chain', cmd: 'summon zombie 14 64 -86 {CustomName:"灰烬守卫",attributes:[{id:"max_health",base:40}],Health:40f}' },
    { pos: [2, -2, -55], kind: 'chain', cmd: 'fill iron_bars' },
  ],
  loot: [
    { pos: [-2, -2, -81], kind: 'impulse', cmd: 'setblock 10 64 -90 chest{LootTable:"ashen:chests/vault"}' },
    { pos: [-1, -2, -81], kind: 'chain', cmd: 'loot give' },
    { pos: [0, -2, -89], kind: 'impulse', cmd: 'setblock 12 64 -96 chest{lock:{components:{"minecraft:custom_name":"地牢钥匙"}}}' },
    { pos: [1, -2, -89], kind: 'chain', cmd: 'unlock vault' },
  ],
  boss: [
    { pos: [-3, -2, -116], kind: 'impulse', cmd: 'bossbar add ashen:boss "灰烬王"' },
    { pos: [-2, -2, -116], kind: 'chain', cmd: 'bossbar set ashen:boss max 300' },
    { pos: [-1, -2, -116], kind: 'chain', cmd: 'summon wither_skeleton ~ ~ ~ {Tags:["boss"],...}' },
    { pos: [0, -2, -116], kind: 'repeat', cmd: 'execute store result bossbar ashen:boss value run data get entity @e[tag=boss,limit=1] Health' },
    { pos: [1, -2, -116], kind: 'chain', cmd: 'execute store result score #hp boss run data get entity @e[tag=boss,limit=1] Health' },
    { pos: [2, -2, -116], kind: 'chain', cmd: 'execute if score #hp boss matches ..150 run function ashen:phase2' },
    { pos: [3, -2, -116], kind: 'chain', cmd: 'particle flame ~ ~0.1 ~ 3 0 3 0 40' },
    { pos: [4, -2, -116], kind: 'chain', cmd: 'damage @a[distance=..4] 8 minecraft:magic by @e[tag=boss,limit=1]' },
    { pos: [4, -2, -117], kind: 'chain', cmd: 'playsound entity.wither.shoot hostile @a' },
    { pos: [4, -2, -118], kind: 'chain', cmd: 'title @a title "灰烬王倒下了"' },
  ],
};

// 地下主干信号线路（loop 场景掀开整张地图地板时，脉冲光沿这条网每秒 20 刻奔跑）
export const CONDUIT_PATHS = [
  [[0.5, -1.5, -14], [0.5, -1.5, -29]],
  [[0.5, -1.5, -29], [4.5, -1.5, -32]],
  [[0.5, -1.5, -29], [-4.5, -1.5, -31]],
  [[0.5, -1.5, -29], [0.5, -1.5, -55]],
  [[0.5, -1.5, -55], [-1.5, -1.5, -81]],
  [[-1.5, -1.5, -81], [0.5, -1.5, -89]],
  [[0.5, -1.5, -89], [0.5, -1.5, -116]],
];

function house(M, x0, z0, w, d, h = 4, doorFace = 'east') {
  const { put, box, clear } = M;
  const x1 = x0 + w - 1, z1 = z0 + d - 1;
  box(x0, x1, 0, 0, z0, z1, 'cobble');
  box(x0, x1, 1, h, z0, z1, (x, y, z) => {
    const edgeX = x === x0 || x === x1, edgeZ = z === z0 || z === z1;
    if (!edgeX && !edgeZ) return null;
    if (edgeX && edgeZ) return 'log';
    if (y === 1) return 'cobble';
    if (y === h) return 'log';
    return 'plaster';
  });
  // 窗户
  const mx = Math.floor((x0 + x1) / 2), mz = Math.floor((z0 + z1) / 2);
  put(mx, 2, z0, 'glass'); put(mx, 2, z1, 'glass');
  put(x0, 2, mz, 'glass'); put(x1, 2, mz, 'glass');
  // 门
  if (doorFace === 'east') { clear(x1, x1, 1, 2, mz, mz); put(x1 + 1, 3, mz, 'lantern'); }
  else if (doorFace === 'west') { clear(x0, x0, 1, 2, mz, mz); put(x0 - 1, 3, mz, 'lantern'); }
  else { clear(mx, mx, 1, 2, z0, z0); put(mx, 3, z0 - 1, 'lantern'); }
  // 尖顶屋顶
  const steps = Math.ceil(w / 2);
  for (let s = 0; s <= steps; s++) {
    const rx0 = x0 - 1 + s, rx1 = x1 + 1 - s;
    if (rx0 > rx1) break;
    box(rx0, rx1, h + 1 + s, h + 1 + s, z0 - 1, z1 + 1, 'roof');
  }
}

function lampPost(M, x, z) {
  M.box(x, x, 1, 3, z, z, 'fence');
  M.put(x, 4, z, 'lantern');
}

export function buildRpgMap() {
  const M = makeMap();
  const { CELLS, put, box, clear, disc } = M;
  const GATES = {};
  const CRACK_BLOCKS = [];
  const TRAP_BARS = [];
  const BARRIER_CELLS = [];

  // ============ 1. 灰烬村广场 & 裂纹石砖暗墙 (z: +8 .. -17) ============
  box(-14, 15, -1, -1, -17, 8, 'dirt');
  box(-14, 15, 0, 0, -17, 8, (x, y, z) => {
    const road = x >= -2 && x <= 3;
    if (road) return hash(x, z) < 0.25 ? 'mossy_cobble' : (hash(x + 9, z) < 0.45 ? 'stone_bricks' : 'cobble');
    return hash(x, z) < 0.14 ? 'cobble' : 'grass';
  });
  // 村口木门楼
  box(-4, -4, 1, 5, 6, 6, 'log'); box(5, 5, 1, 5, 6, 6, 'log');
  box(-4, 5, 5, 5, 6, 6, 'dark_planks'); box(-3, 4, 6, 6, 6, 6, 'roof');
  put(-3, 4, 6, 'lantern'); put(4, 4, 6, 'lantern');
  // 两侧民居
  house(M, -13, -10, 6, 8, 4, 'east');
  house(M, 8, -10, 6, 8, 4, 'west');
  house(M, -13, -1, 5, 6, 4, 'east');
  house(M, 9, -1, 5, 6, 4, 'west');
  // 路灯与破墙镐取物台
  for (const z of [2, -5, -12]) { lampPost(M, -4, z); lampPost(M, 5, z); }
  // 村口工具台（破墙镐展示台）
  box(-5, -3, 1, 1, -12, -11, 'dark_planks');
  put(-4, 2, -11, 'craft');
  // 裂纹石砖古墙（z = -16）：整面坚固石砖墙，只有中间 2×3 块是裂纹石砖
  box(-8, 9, 1, 5, -16, -16, 'stone_bricks');
  for (let x = -8; x <= 9; x += 2) put(x, 6, -16, 'stone_bricks');
  put(-2, 4, -15, 'lantern'); put(3, 4, -15, 'lantern');
  for (let x = 0; x <= 1; x++) {
    for (let y = 1; y <= 3; y++) {
      put(x, y, -16, 'cracked_stone_bricks');
      GATES[`${x},${y},-16`] = 'crack_wall';
      CRACK_BLOCKS.push([x, y, -16]);
    }
  }

  // ============ 2. 村长庭院 & 铁匠武器台 (z: -17 .. -46) ============
  box(-14, 15, -1, -1, -46, -17, 'dirt');
  box(-14, 15, 0, 0, -46, -17, (x, y, z) => {
    const plaza = Math.hypot(x - 0.5, z + 29.5) < 8.5;
    if (plaza) return (x + z) % 3 === 0 ? 'stone_bricks' : 'cobble';
    if (x >= -2 && x <= 3) return hash(x, z) < 0.25 ? 'mossy_cobble' : 'cobble';
    return 'grass';
  });
  // 村长亭子（四周立柱 + 木檐，无正面遮挡）
  for (const [px, pz] of [[-3, -27], [4, -27], [-3, -32], [4, -32]]) {
    box(px, px, 1, 4, pz, pz, 'log');
  }
  box(-4, 5, 5, 5, -33, -26, 'dark_planks');
  box(-3, 4, 6, 6, -32, -27, 'roof');
  put(-2, 4, -27, 'lantern'); put(3, 4, -27, 'lantern');
  // 铁匠武器台（西侧：余烬之刃锻炉）
  box(-9, -6, 1, 1, -33, -28, 'stone_bricks');
  put(-8, 1, -30, 'lava');
  box(-9, -9, 2, 4, -33, -28, 'stone_dark');
  put(-7, 2, -31, 'lantern');
  box(-5, -4, 1, 1, -31, -30, 'ember_brick');
  // 任务告示板（东侧）
  box(5, 7, 1, 3, -31, -31, 'dark_planks');
  put(6, 2, -30, 'planks');
  put(5, 4, -31, 'lantern'); put(7, 4, -31, 'lantern');
  // 林间通道灯柱
  for (const z of [-21, -37, -43]) { lampPost(M, -4, z); lampPost(M, 5, z); }
  // 地牢石门入口（嵌在 DUNGEON_HILL 坡脚 z = -47）
  box(-5, 6, 1, 6, -47, -47, (x, y) => (x >= -2 && x <= 3 && y <= 4 ? null : 'deepslate'));
  box(-3, 4, 5, 5, -47, -47, 'stone_bricks');
  put(-3, 3, -46, 'lantern'); put(4, 3, -46, 'lantern');

  // ============ 3. 地牢机关大厅 (z: -48 .. -73, 在 DUNGEON_HILL 内) ============
  box(-4, 5, -1, -1, -73, -48, 'deepslate');
  box(-4, 5, 0, 0, -73, -48, (x, y, z) => {
    if (z === -55 && x >= -2 && x <= 3) return 'stone_dark'; // 触发检测线（无压力板！）
    return hash(x, z) < 0.28 ? 'mossy_cobble' : 'deepslate';
  });
  box(-4, 5, 5, 5, -73, -48, 'deepslate');
  // 两侧墙与隐藏侧龛（东侧 x=3..4, z=-57..-61 放看不见的屏障墙）
  box(-4, -4, 1, 4, -73, -48, (x, y, z) => (hash(y, z) < 0.25 ? 'mossy_cobble' : 'stone_bricks'));
  box(5, 5, 1, 4, -73, -48, (x, y, z) => (hash(y + 5, z) < 0.25 ? 'mossy_cobble' : 'stone_bricks'));
  // 东侧屏障墙（正常隐形，蓝图模式下显露红色禁止符号；墙后藏发光金币/铁块引人注目）
  put(4, 1, -59, 'gold'); put(4, 2, -59, 'glow_gold');
  for (let z = -61; z <= -57; z++) {
    for (let y = 1; y <= 4; y++) BARRIER_CELLS.push([3, y, z]);
  }
  // 地牢挂灯
  for (const z of [-50, -56, -63, -70]) { put(-3, 4, z, 'lantern'); put(4, 4, z, 'lantern'); }
  // 铁栏杆机关门（z = -51）：玩家走过后落下封路
  for (let x = -2; x <= 3; x++) {
    for (let y = 1; y <= 4; y++) {
      TRAP_BARS.push([x, y, -51]);
    }
  }

  // ============ 4. 宝箱密室 (z: -74 .. -95) ============
  box(-7, 8, -1, -1, -95, -74, 'deepslate');
  box(-7, 8, 0, 0, -95, -74, (x, y, z) => {
    if (x >= -1 && x <= 2) return 'stone_bricks';
    return (x + z) % 2 === 0 ? 'deepslate' : 'stone_dark';
  });
  box(-7, -7, 1, 5, -95, -74, 'stone_bricks');
  box(8, 8, 1, 5, -95, -74, 'stone_bricks');
  box(-7, 8, 1, 5, -74, -74, (x, y) => (x >= -2 && x <= 3 && y <= 4 ? null : 'stone_bricks'));
  box(-7, 8, 1, 5, -95, -95, (x, y) => (x >= -2 && x <= 3 && y <= 4 ? null : 'ember_brick'));
  // 书架与金边柱子装饰密室
  for (const z of [-78, -84, -90]) {
    box(-6, -6, 1, 4, z, z, 'obsidian'); put(-5, 3, z, 'lantern');
    box(7, 7, 1, 4, z, z, 'obsidian'); put(6, 3, z, 'lantern');
  }
  // 锁箱底座祭台（z = -89）
  box(-1, 2, 0, 0, -91, -88, 'gold');

  // ============ 5. 灰烬王座祭坛 (z: -96 .. -132, 中心 [0.5, 0, -116], 半径 15) ============
  box(-3, 4, -1, 0, -101, -96, 'ember_brick');
  disc(0.5, -116, 15.5, -1, 'obsidian');
  disc(0.5, -116, 15.5, 0, (x, z, d) => {
    if (d > 14.3) return 'obsidian';
    if (Math.abs(d - 8.2) < 0.65) return 'magma';
    if (Math.abs(d - 12.2) < 0.55) return 'gold';
    const ang = Math.atan2(z + 116, x - 0.5);
    const spoke = Math.abs(Math.sin(ang * 4)) < 0.08 && d > 3.5 && d < 14;
    if (spoke) return 'magma';
    return hash(x, z) < 0.35 ? 'blackstone' : 'ember_brick';
  });
  // 8 根祭坛黑曜石烈焰柱
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.round(0.5 + Math.cos(a) * 13.2);
    const pz = Math.round(-116 + Math.sin(a) * 13.2);
    box(px, px, 1, 8, pz, pz, (x, y) => (y === 1 || y === 7 ? 'gold' : y === 8 ? 'magma' : 'obsidian'));
    put(px, 9, pz, 'glow_gold');
  }
  // 灰烬王座高台（北侧边缘）
  disc(0.5, -125, 3.6, 0, 'ember_brick');
  box(-2, 3, 1, 4, -128, -128, 'obsidian');
  put(-2, 5, -128, 'magma'); put(3, 5, -128, 'magma');
  put(0, 4, -128, 'gold'); put(1, 4, -128, 'gold');

  // 外围低矮矮墙（防止视觉掉进边缘）
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const px = Math.round(0.5 + Math.cos(a) * 15);
    const pz = Math.round(-116 + Math.sin(a) * 15);
    if (pz > -103 && px >= -3 && px <= 4) continue;
    put(px, 1, pz, (i % 3 === 0) ? 'ember_brick' : 'obsidian');
  }

  return {
    CELLS,
    GATES,
    CRACK_BLOCKS,
    TRAP_BARS,
    BARRIER_CELLS,
    ANCHORS,
    CMD_VAULTS,
    CONDUIT_PATHS,
  };
}

let _cached = null;
export function getRpgMap() {
  return _cached || (_cached = buildRpgMap());
}
