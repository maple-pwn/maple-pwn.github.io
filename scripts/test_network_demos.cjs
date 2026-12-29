// After mkdocs build, run with node scripts/test_network_demos.cjs.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const site = path.join(__dirname, '..', 'site');
const course = path.join(site, 'courses', 'networks');
const read = file => fs.readFileSync(file, 'utf8');
const demos = new Map();
const names = ['01', '02', '03', '04', '05', '06', 'wireless'];

for (const chapter of names) {
  const html = read(path.join(course, chapter, 'index.html'));
  const imports = [...html.matchAll(/<script defer src="[^"]*resources\/((?:algorithms|networks)\/\w+\.js)\?/g)];
  const scripts = imports.map(m => m[1]);
  assert.deepEqual(scripts, ['algorithms/lab.js', 'networks/sim.js', 'networks/' + chapter + '.js']);
  const ids = new Set();
  const context = vm.createContext({
    window: {matchMedia: () => ({matches: false}), addEventListener() {}},
    document: {addEventListener() {}}
  });
  for (const script of scripts) {
    vm.runInContext(read(path.join(site, 'resources', script)), context, {filename: script});
    if (script !== 'networks/sim.js') continue;
    const api = context.window.NetLab;
    context.window.NetLab = {...api, demo(id, name, controls, make) {
      assert.ok(!demos.has(id), 'duplicate ' + id);
      const defaults = Object.fromEntries(controls.map(([k,,,v]) => [k,v]));
      ids.add(id);
      demos.set(id, {controls, defaults, make});
    }};
  }
  test(chapter + ' · 页面中的实验与脚本逐一对应', () => {
    const embedded = [...html.matchAll(/data-algos="([^"]+)"/g)].flatMap(m => m[1].split(' '));
    assert.ok(embedded.length);
    assert.equal(embedded.length, ids.size);
    assert.deepEqual(new Set(embedded), ids);
  });
}
test('每组参数均能生成完整的演示步骤', () => {
  for (const [id, {controls, make}] of demos) {
    let args = [{}];
    assert.ok(controls.length, id);
    for (const [key, label, options, initial] of controls) {
      const values = options.map(v => Array.isArray(v) ? v[0] : v);
      assert.ok(label && values.includes(initial) && values.length >= 2, id);
      args = args.flatMap(a => values.map(v => ({...a, [key]:v})));
    }
    for (const a of args) {
      const frames = make(a);
      assert.ok(frames.length >= 3, id);
      for (const f of frames) {
        assert.ok(f.title && f.note && f.view, id);
        assert.doesNotMatch(f.title + f.note + f.view, /\b(?:NaN|undefined|Infinity)\b|\[object Object\]/, id);
      }
    }
  }
});

function run(id, input = {}) {
  const {make, defaults} = demos.get(id);
  return make({...defaults, ...input});
}

test('五个分组中恰好一个首次丢失，确认均能返回', () => {
  for (const w of [2,3,4]) {
    for (const protocol of ['GBN','SR']) {
      for (let loss = -1; loss <= 4; ++loss) {
        const end = run('arq', {protocol, w, loss}).at(-1);
        const count = loss < 0 ? 0 : protocol === 'SR' ? 1 : Math.min(5-loss,w);
        assert.match(end.title, new RegExp('重传 ' + count + ' 次'));
        assert.equal(end.view.match(/已交/g).length, 5);
      }
    }
  }
});

test('默认 Reno 曲线与讲义中的 26 轮序列一致', () => {
  const values = Array.from(run('reno'), f => Number(f.view.match(/cwnd = (\d+)/)[1]));
  assert.deepEqual(values, [1,2,4,8,16,32,33,34,35,36,37,38,39,40,41,42,21,22,23,24,25,26,1,2,4,8]);
});

test('核对讲义中的传输时延、检验和、确认号和 NAV', () => {
  assert.match(run('switching').at(-1).title, /7\.03 s/);
  assert.match(run('udp-sum').at(-1).title, /0x6912/);
  assert.match(run('handshake').at(-1).title, /ack = 1201/);
  assert.match(run('close-tcp').at(-2).title, /seq = 1202/);
  assert.match(run('rto').at(-1).view, /231\.688/);
  assert.match(run('wifi-nav').at(-1).view, /290[\s\S]*250[\s\S]*40/);
});
