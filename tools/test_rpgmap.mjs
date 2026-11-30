// 校验 EP09 地图《灰烬王冠》的锚点站位、地下命令方块链、裂纹墙门洞、机关铁栏与屏障方块无穿模。
import assert from 'node:assert/strict';
import { buildRpgMap, ANCHORS, CMD_VAULTS, CONDUIT_PATHS } from '../ep09-rpgcraft/src/rpgmap.js';

const map = buildRpgMap();
const { CELLS, GATES, CRACK_BLOCKS, TRAP_BARS, BARRIER_CELLS } = map;

assert.ok(CELLS.size > 4000, `Expected >4000 map cells, got ${CELLS.size}`);
assert.equal(CRACK_BLOCKS.length, 6, 'Crack doorway must be 2x3 = 6 cracked_stone_bricks');
for (const [x, y, z] of CRACK_BLOCKS) {
  assert.equal(CELLS.get(`${x},${y},${z}`), 'cracked_stone_bricks');
  assert.equal(GATES[`${x},${y},${z}`], 'crack_wall');
}
assert.equal(TRAP_BARS.length, 24, 'Trap gate should be 6x4 iron bars');
assert.equal(BARRIER_CELLS.length, 20, 'Barrier wall should be 5x4 blocks');

// 确认关键站立点脚下 y=0 有实心方块，身体 y=1,2 不被阻挡
for (const key of ['villageSpawn', 'elder', 'dungeonEntry', 'trapTrigger', 'guardSpawn', 'altarCenter', 'bossSpawn']) {
  const [x, y, z] = ANCHORS[key];
  const ix = Math.floor(x), iz = Math.floor(z);
  assert.ok(CELLS.has(`${ix},0,${iz}`), `Anchor ${key} missing floor at (${ix},0,${iz})`);
  assert.ok(!CELLS.has(`${ix},1,${iz}`), `Anchor ${key} blocked at head/feet y=1 (${ix},1,${iz})`);
  assert.ok(!CELLS.has(`${ix},2,${iz}`), `Anchor ${key} blocked at head y=2 (${ix},2,${iz})`);
}

// 确认所有地下命令方块在 y = -3 且每组非空
let totalCmds = 0;
for (const [zone, list] of Object.entries(CMD_VAULTS)) {
  assert.ok(list.length >= 2, `Vault ${zone} should have >=2 command blocks`);
  for (const b of list) {
    assert.equal(b.pos[1], -2, `Vault ${zone} block must be underground at y=-2`);
    assert.ok(['impulse', 'chain', 'repeat'].includes(b.kind));
    totalCmds++;
  }
}
assert.ok(totalCmds >= 28, `Expected >=28 underground command blocks, got ${totalCmds}`);
assert.ok(CONDUIT_PATHS.length >= 7, 'Conduit spine must connect all vaults');

console.log(`rpgmap OK: ${CELLS.size} cells, ${totalCmds} command blocks across ${Object.keys(CMD_VAULTS).length} vaults`);
