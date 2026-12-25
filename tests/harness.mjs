// Minimal CDP harness: headless Chrome against the local preview server.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE || 'http://127.0.0.1:4180';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0, failed = 0;
export function check(name, ok, detail = '') { ok ? passed++ : failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? '  — ' + String(detail).slice(0, 400) : ''}`); }
export async function start({ globalMs = 300000 } = {}) {
  const prof = mkdtempSync(join(tmpdir(), 'qa-chrome-'));
  const port = 9300 + Math.floor(Math.random() * 500);
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });
  const kill = () => { try { chrome.kill('SIGKILL'); } catch {} };
  const crash = (e) => { console.log('CRASH ' + (e?.stack || e?.message || e) + '\nLAST EXPR: ' + (api && api.lastExpr) + '\nURL check pending'); kill(); process.exit(3); }; process.on('uncaughtException', crash); process.on('unhandledRejection', crash);
  const timer = setTimeout(() => { console.log('TIMEOUT global'); kill(); process.exit(2); }, globalMs);
  let targets; for (let i = 0; i < 60; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.some((x) => x.type === 'page')) break; } catch {} await sleep(150); }
  const page = targets.find((x) => x.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0; const waiters = new Map(); const dialogs = [];
  const send = (method, params = {}, timeout = 20000) => new Promise((res, rej) => { const i = ++id; const tm = setTimeout(() => { waiters.delete(i); rej(new Error(`TIMEOUT ${method}`)); }, timeout); waiters.set(i, (msg) => { clearTimeout(tm); msg.error ? rej(new Error(`${method}: ${msg.error.message}`)) : res(msg.result); }); ws.send(JSON.stringify({ id: i, method, params })); });
  ws.addEventListener('message', (e) => { const msg = JSON.parse(e.data); if (msg.id && waiters.has(msg.id)) { waiters.get(msg.id)(msg); waiters.delete(msg.id); } else if (msg.method === 'Page.javascriptDialogOpening') { dialogs.push(msg.params.message); send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); } });
  await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {});
  const ev = async (expr, timeout = 10000) => { api && (api.lastExpr = String(expr).slice(0, 160)); const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, timeout); if (r.exceptionDetails) throw new Error('Eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 200)); return r.result.value; };
  const api = {
    dialogs, ev, send,
    async viewport(w, h) { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 800 }); },
    async waitFor(expr, ms = 8000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`, 4000)) return true; } catch {} await sleep(150); } return false; },
    async go(path, { until } = {}) { try { await ev('window.__oldPage = true', 3000); } catch {} await send('Page.navigate', { url: BASE + path }); await sleep(150); await api.waitFor("!window.__oldPage && document.readyState === 'complete'", 15000); if (until) return api.waitFor(until, 10000); return true; },
    async click(sel) { return ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('no ' + ${JSON.stringify(sel)}); e.click(); return true; })()`); },
    async clickText(sel, text) { return ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(x => x.innerText.includes(${JSON.stringify(text)})); if (!e) throw new Error('no ' + ${JSON.stringify(sel + ' ~ ' + text)}); e.click(); return true; })()`); },
    async type(sel, value) { return ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); const proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(e, ${JSON.stringify(value)}); e.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); },
    async text(sel = 'main') { return ev(`(document.querySelector(${JSON.stringify(sel)})?.innerText || '')`); },
    async overflow() { return ev('document.documentElement.scrollWidth - window.innerWidth'); },
    async shot(name, full = false) { const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full }); writeFileSync(join(HERE, 'shots', name + '.png'), Buffer.from(r.data, 'base64')); },
    async demoLogin(role = 'student') { await api.go('/signin', { until: "!!document.querySelector('.demo-choices')" }); await api.waitFor(`[...document.querySelectorAll('.demo-choices .btn')].some(x => x.innerText.toLowerCase().includes(${JSON.stringify(role)}))`, 10000); await api.ev(`(() => { const b = [...document.querySelectorAll('.demo-choices .btn')].find(x => x.innerText.toLowerCase().includes(${JSON.stringify(role)})); if (!b) throw new Error('demo button missing: ' + location.pathname + ' :: ' + (document.querySelector('.demo-choices')?.innerText || 'no .demo-choices').slice(0, 200).split(String.fromCharCode(10)).join(' / ')); b.click(); return true; })()`); return api.waitFor(role === 'student' ? "location.pathname === '/dashboard'" : "location.pathname === '/admin'", 10000); },
    async logout() { await ev("localStorage.removeItem('academy-demo-session'); true"); },
    finish() { clearTimeout(timer); console.log(`DONE: ${passed + failed} checks, ${failed} failed`); try { ws.close(); } catch {} kill(); process.exit(failed ? 1 : 0); },
  };
  return api;
}
