import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { setTimeout as sleep } from 'node:timers/promises';
import { join } from 'node:path';
import { existsSync, readdirSync, statSync } from 'node:fs';

function cli() {
  const base = join(process.env.LOCALAPPDATA, 'OpenAI', 'Codex', 'bin');
  if (!existsSync(base)) return 'codex.exe';
  return (
    readdirSync(base)
      .map((dir) => join(base, dir, 'codex.exe'))
      .filter(existsSync)
      .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0] || 'codex.exe'
  );
}

export async function connect() {
  const proc = spawn(cli(), ['app-server', '--stdio'], {
    windowsHide: true,
    stdio: ['pipe', 'pipe', 'ignore'],
  });
  const pending = new Map();
  let seq = 0,
    denied = false;
  const send = (m) => proc.stdin.write(JSON.stringify(m) + '\n');
  function request(method, params) {
    const id = ++seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(Error('Timeout on ' + method));
      }, 150000);
      pending.set(id, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(Error('Cannot run ' + method + ' (' + msg.error.code + ')'));
        else resolve(msg.result);
      });
      send({ method, id, params });
    });
  }
  const lines = createInterface({ input: proc.stdout });
  lines.on('line', (line) => {
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      return;
    }
    if (msg.id === undefined) return;
    if (msg.method) {
      denied = true;
      send({ id: msg.id, error: { code: -32603, message: 'Interactive approval required' } });
      return;
    }
    pending.get(msg.id)?.(msg);
    pending.delete(msg.id);
  });
  const close = () => {
    lines.close();
    proc.stdin.end();
    proc.kill();
  };
  try {
    await request('initialize', { clientInfo: { name: 'chargepath_publisher', version: '1.0.0' } });
    send({ method: 'initialized', params: {} });
    const { thread } = await request('thread/start', {
      ephemeral: true,
      cwd: process.cwd(),
      sandbox: 'read-only',
    });
    const threadId = thread.id;
    for (let i = 0; i < 5; i++) {
      const { data } = await request('mcpServerStatus/list', { threadId, detail: 'toolsAndAuthOnly' });
      const item = data.find((e) => e.name === 'codex_apps' && e.tools?.['sites.get_site']);
      if (item) {
        const names = Object.keys(item.tools);
        return {
          close,
          async call(name, args) {
            const tool = names.find((n) => n === 'sites.' + name);
            if (!tool) throw Error('Missing Sites tool ' + name);
            const result = await request('mcpServer/tool/call', {
              threadId,
              server: item.name,
              tool,
              arguments: args,
            });
            if (denied || result.isError)
              throw Error(denied ? 'User approval required' : 'Sites action failed: ' + name);
            return result.structuredContent || JSON.parse(result.content[0].text);
          },
        };
      }
      if (i < 4) await sleep(4500);
    }
    throw Error('Sites unavailable');
  } catch (e) {
    close();
    throw e;
  }
}
