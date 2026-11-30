// 纯函数：Java 26.3 命令语法高亮词法切分与智能折行（不依赖 THREE/DOM，供浏览器与 Node 单元测试共用）。
const CMD_VERBS = new Set([
  'gamemode', 'give', 'summon', 'dialog', 'scoreboard', 'trigger', 'execute',
  'spawnpoint', 'setblock', 'bossbar', 'particle', 'damage', 'playsound', 'title',
  'function', 'data', 'run', 'if', 'as', 'at', 'positioned', 'store', 'result',
  'objectives', 'players', 'add', 'set', 'enable', 'setdisplay', 'show', 'get',
  'entity', 'score', 'matches', 'by', 'value', 'max', 'color', 'sidebar', 'dummy',
  'adventure', 'hostile', 'minecraft:magic',
]);

export function tokenizeCommand(cmd) {
  const out = [];
  let i = 0;
  while (i < cmd.length) {
    const ch = cmd[i];
    if (ch === ' ') {
      let j = i + 1; while (j < cmd.length && cmd[j] === ' ') j++;
      out.push({ text: cmd.slice(i, j), color: '#e6eef8' }); i = j; continue;
    }
    if (ch === '"') {
      let j = i + 1;
      while (j < cmd.length && cmd[j] !== '"') { if (cmd[j] === '\\') j++; j++; }
      if (j < cmd.length) j++;
      out.push({ text: cmd.slice(i, j), color: '#7ef2a6' }); i = j; continue;
    }
    if (ch === '@' && i + 1 < cmd.length && /[aesprn]/.test(cmd[i + 1])) {
      out.push({ text: cmd.slice(i, i + 2), color: '#ffd56a' }); i += 2; continue;
    }
    if (ch === '#' && i + 1 < cmd.length && /\w/.test(cmd[i + 1])) {
      let j = i + 1; while (j < cmd.length && /[\w:_-]/.test(cmd[j])) j++;
      out.push({ text: cmd.slice(i, j), color: '#ffb86c' }); i = j; continue;
    }
    if ('{}[]=,;:~.'.includes(ch)) {
      out.push({ text: ch, color: '#9ab4d4' }); i++; continue;
    }
    if ((ch === '-' || /[0-9]/.test(ch)) && (i === 0 || /[\s\[{:=,]/.test(cmd[i - 1]))) {
      let j = i + 1; while (j < cmd.length && /[0-9.bfdl]/.test(cmd[j])) j++;
      const tok = cmd.slice(i, j);
      if (/^-?[0-9]+(\.[0-9]+)?[bfdl]?$/.test(tok)) {
        out.push({ text: tok, color: '#ffae5c' }); i = j; continue;
      }
    }
    let j = i + 1;
    while (j < cmd.length && !' "{}[]=,;:'.includes(cmd[j])) j++;
    const word = cmd.slice(i, j);
    const nextCh = cmd[j];
    let color = '#e8f2ff';
    if (i === 0 || CMD_VERBS.has(word)) color = '#58e2ff';
    else if (nextCh === ':' || nextCh === '=') color = '#c99eff';
    else if (word.includes(':')) color = '#8be4ff';
    else if (word === 'true' || word === 'false') color = '#ffae5c';
    out.push({ text: word, color });
    i = j;
  }
  return out;
}

export function wrapCommand(cmd, maxCols = 58) {
  if (cmd.length <= maxCols) return [cmd];
  const lines = [];
  let rest = cmd;
  while (rest.length > maxCols) {
    let cut = -1;
    for (let k = maxCols; k >= Math.floor(maxCols * 0.45); k--) {
      if (rest[k] === ' ' || rest[k] === ',' || rest[k] === '[') { cut = rest[k] === ' ' ? k : k + 1; break; }
    }
    if (cut < 0) cut = maxCols;
    lines.push(rest.slice(0, cut).trimEnd());
    rest = '  ' + rest.slice(cut).trimStart();
  }
  if (rest.trim()) lines.push(rest);
  return lines;
}
