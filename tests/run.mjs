// Runs the suite in short batches, each with a fresh browser (long single sessions can stall headless Chrome).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const file = fileURLToPath(new URL('./site.test.mjs', import.meta.url));
const batches = [
  { name: 'sweep · light · phones', env: { SWEEP_ONLY: '1', SWEEP_THEME: 'light', SWEEP_WIDTHS: '360,390,430' } },
  { name: 'sweep · light · tablet/desktop', env: { SWEEP_ONLY: '1', SWEEP_THEME: 'light', SWEEP_WIDTHS: '768,1024,1440' } },
  { name: 'sweep · dark · phones', env: { SWEEP_ONLY: '1', SWEEP_THEME: 'dark', SWEEP_WIDTHS: '360,390,430' } },
  { name: 'sweep · dark · tablet/desktop', env: { SWEEP_ONLY: '1', SWEEP_THEME: 'dark', SWEEP_WIDTHS: '768,1024,1440' } },
  { name: 'features, content and flows', env: { SKIP_SWEEP: '1' } },
];
let total = 0, failed = 0, crashed = false;
for (const b of batches) {
  const r = spawnSync(process.execPath, [file], { env: { ...process.env, ...b.env }, encoding: 'utf8', maxBuffer: 1 << 26 });
  const out = (r.stdout || '') + (r.stderr || '');
  out.split('\n').filter((l) => /^(FAIL|CRASH|LAST EXPR)/.test(l)).forEach((l) => console.log(l));
  const m = out.match(/DONE: (\d+) checks, (\d+) failed/);
  if (m) { total += +m[1]; failed += +m[2]; console.log(`✓ ${b.name}: ${m[1]} checks, ${m[2]} failed`); } else { crashed = true; console.log(`✗ ${b.name}: did not finish`); }
}
console.log(`TOTAL: ${total} checks, ${failed} failed${crashed ? ', a batch crashed' : ''}`);
process.exit(failed || crashed ? 1 : 0);
