// After mkdocs build, run with node --test scripts/test_algorithm_demos.cjs.
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync, readdirSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');

const site = join(__dirname, '..', 'site');
const chapters = join(site, 'courses', 'algorithms');
const read = path => readFileSync(path, 'utf8');
const scripts = join(site, 'resources', 'algorithms');
const catalog = new Map();

test('Every published chapter loads the right demos in order', () => {
  const used = new Set();
  for (const dir of readdirSync(chapters).filter(x => /^\d\d$/.test(x))) {
    const html = read(join(chapters, dir, 'index.html'));
    const sources = [...html.matchAll(/<script defer src="[^"]*resources\/algorithms\/(\w+\.js)\?/g)];
    const labs = [...html.matchAll(/class="algo-lab" id="([^"]+)" data-algos="([^"]+)"/g)];
    if (!labs.length) {
      assert.equal(sources.length, 0);
      continue;
    }
    const context = vm.createContext({
      document: {addEventListener() {}},
      window: {matchMedia: () => ({matches: false}), addEventListener() {}}
    });
    const registered = new Set();
    assert.equal(sources[0][1], 'lab.js');
    for (const [, file] of sources) {
      vm.runInContext(read(join(scripts, file)), context, {filename: file});
      if (file === 'lab.js') {
        const api = context.window.AlgoLab;
        context.window.AlgoLab = {...api, demo(id, name, make) {
          api.demo(id, name, make);
          registered.add(id);
          catalog.set(id, make);
        }};
      }
    }
    const anchors = new Set();
    for (const [, anchor, group] of labs) {
      assert.ok(!anchors.has(anchor), dir + ' duplicate #' + anchor);
      anchors.add(anchor);
      for (const id of group.split(' ')) {
        assert.ok(registered.has(id), dir + ' missing ' + id);
        used.add(id);
      }
    }
  }
  assert.ok(used.size > 0);
  assert.deepEqual(used, new Set(catalog.keys()));
});

test('Frames are complete and contain renderable values', () => {
  for (const [id, make] of catalog) {
    const frames = make();
    assert.ok(frames.length >= 3, id);
    for (const frame of frames) {
      assert.ok(frame.title && frame.note && frame.view, id);
      assert.doesNotMatch(JSON.stringify(frame), /undefined|NaN|\[object Object\]/, id);
    }
  }
});

test('Sorting preserves every value, including duplicates', () => {
  const numbers = f => Array.from(f.view.matchAll(/data-value="(\d+)"/g), m => Number(m[1]));
  for (const id of ['bubble-sort','insertion-sort','shell-sort','quick-sort','merge-sort','merge-divide']) {
    const frames = catalog.get(id)();
    const input = numbers(frames[0]);
    assert.ok(input.length > 1, id);
    assert.deepEqual(numbers(frames.at(-1)), input.sort((a,b) => a-b), id);
  }
});

test('Figure 7-4 settles all six vertices and improves both tentative routes', () => {
  const frames = catalog.get('dijkstra')();
  const distances = f => Array.from(f.view.matchAll(/距离 (\d+|∞)/g), m => m[1]).join(' ');
  assert.equal(frames.length, 7);
  assert.equal(distances(frames[1]), '0 9 1 ∞ ∞ ∞');
  assert.equal(distances(frames[3]), '0 4 1 8 5 ∞');
  assert.equal(distances(frames[6]), '0 4 1 7 5 7');
  assert.deepEqual(Array.from(frames.slice(1), f => f.title.match(/顶点 (\d)/)[1]), ['0','2','1','4','3','5']);
});
