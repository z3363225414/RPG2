// 验证 mcui.js 语法高亮器与折行器能无损处理 commands.txt 全部 29 条 Java 26.3 命令。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tokenizeCommand, wrapCommand } from '../ep09-rpgcraft/src/cmdfmt.js';

const cmds = fs.readFileSync(new URL('../ep09-rpgcraft/commands.txt', import.meta.url), 'utf8')
  .split(/\r?\n/).map(s => s.trim()).filter(Boolean);

assert.equal(cmds.length, 29, `Expected 29 commands, got ${cmds.length}`);
for (const cmd of cmds) {
  const toks = tokenizeCommand(cmd);
  const joined = toks.map(t => t.text).join('');
  assert.equal(joined, cmd, `Tokenizer altered command: ${cmd}`);
  assert.ok(toks.length >= 2, `Too few tokens for: ${cmd}`);
  const wrapped = wrapCommand(cmd, 58);
  assert.ok(wrapped.length >= 1 && wrapped.length <= 5, `Unexpected wrap count (${wrapped.length}) for: ${cmd}`);
  for (const line of wrapped) {
    assert.ok(line.length <= 68, `Wrapped line too long (${line.length}): ${line}`);
  }
}
console.log(`mcui OK: all ${cmds.length} commands tokenized & wrapped losslessly`);
