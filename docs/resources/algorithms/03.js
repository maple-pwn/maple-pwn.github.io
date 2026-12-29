(() => {
  const {demo, bars, row, grid, svg} = window.AlgoLab;
  demo('factorial', '阶乘的调用栈', () => {
    const frames = [], stack = [];
    function fact(n) {
      stack.push(n + '!');
      frames.push({title: '调用 ' + n + '!', note: n > 1 ? '暂时保留乘数 ' + n + '，先求 ' + (n - 1) + '!。' : '到达边界，1! = 1，开始逐层返回。',
        view: row('调用栈', stack, {[stack.length - 1]: 'hot'})});
      const prev = n > 1 ? fact(n - 1) : 1;
      stack.pop();
      if (n > 1) frames.push({title: '返回 ' + n + '!', note: '取回 ' + prev + '，计算 ' + n + ' × ' + prev + ' = ' + n * prev + '。',
        view: row('调用栈', stack.length ? stack : ['空']) + row('返回值', [n * prev], ['ok'])});
      return n * prev;
    }
    fact(3);
    return frames;
  });

  demo('hanoi', '汉诺塔', () => {
    const rods = {A: [3, 2, 1], B: [], C: []}, frames = [];
    let moves = 0;
    function show(title, note, active) {
      let parts = '';
      Object.entries(rods).forEach(([name, disks], i) => {
        const x = 54 + 106 * i;
        parts += '<path d="M' + x + ' 20v98m-46 0h92" fill="none" stroke="var(--al-line)" stroke-linecap="round" stroke-width="6"/>';
        parts += '<text x="' + x + '" y="146" font-size="16" text-anchor="middle" fill="var(--al-fg)">' + name + '</text>';
        disks.forEach((d, level) => {
          const w = d * 22 + 27, y = 89 - level * 28;
          const color = d === active ? 'hot' : i === 1 ? 'ok' : 'done';
          parts += '<rect x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="25" rx="6" fill="var(--al-bg)" stroke="var(--al-' + color + ')" stroke-width="2"/>';
          parts += '<text x="' + x + '" y="' + (y + 18) + '" font-size="16" text-anchor="middle" fill="var(--al-' + color + ')">' + d + '</text>';
        });
      });
      frames.push({title, note, view: svg(320, 156, parts) + row('目标 A → B', ['已移动 ' + moves + ' 次'])});
    }
    function move(n, from, to, via) {
      if (!n) return;
      move(n - 1, from, via, to);
      rods[to].push(rods[from].pop());
      moves++;
      show('第 ' + moves + ' 步 · ' + from + ' → ' + to, '把 ' + n + ' 号盘从 ' + from + ' 移到 ' + to + (n === 3 ? '，接下来把 C 上的两盘移到 B。' : '。'), n);
      move(n - 1, via, to, from);
    }
    show('借助 C 柱移到 B 柱', '先把 1、2 号盘移到 C 柱，给最大的 3 号盘让路。');
    move(3, 'A', 'B', 'C');
    show('三个盘都在 B 柱', '两次搬运上面两盘各用 3 步，加上移动最大盘的 1 步，共 7 步。');
    return frames;
  });

  function recursiveSort(kind) {
    const a = [4, 1, 7, 3, 2], frames = [], stack = [];
    const show = (title, note, color) => frames.push({title, note, view: bars(a, a.map((_, k) => color(k))) + row('调用区间', stack, {[stack.length - 1]: 'hot'})});
    function sort(l, r) {
      stack.push('[' + l + ', ' + r + ']');
      if (l === r) {
        show('递归边界', '子区间只剩 ' + a[l] + ' 一个元素，直接返回。', k => k === l ? 'ok' : 'off');
      } else if (kind === 'insert') {
        const x = a[r];
        show('先排前 ' + r + ' 项', '暂时留下末尾的 ' + x + '，递归处理左侧前缀。', k => k === r ? 'hot' : k > r ? 'off' : '');
        sort(l, r - 1);
        let j = r;
        while (j && a[j - 1] > x) {
          a[j] = a[j - 1];
          j--;
        }
        a[j] = x;
        show('返回时插入 ' + x, '把 ' + x + ' 放到下标 ' + j + '，前 ' + (r + 1) + ' 项已有序。', k => k === j ? 'hot' : k <= r ? 'done' : 'off');
      } else if (kind === 'select') {
        let best = l;
        for (let j = l + 1; j <= r; j++) if (a[j] < a[best]) best = j;
        show('扫描区间', '最小值 ' + a[best] + ' 位于下标 ' + best + '。', k => k === best ? 'hot' : k < l ? 'done' : '');
        [a[best], a[l]] = [a[l], a[best]];
        show('先确定首项', a[l] + ' 放到下标 ' + l + '，递归处理右边的 ' + (r - l) + ' 项。', k => k <= l ? 'done' : '');
        sort(l + 1, r);
      } else {
        show('从左向右冒泡', '在前 ' + (r + 1) + ' 项中，依次交换逆序的相邻两项。', k => k > r ? 'done' : 'hot');
        for (let i = l; i < r; i++) if (a[i] > a[i + 1]) [a[i], a[i + 1]] = [a[i + 1], a[i]];
        show('先确定尾项', '最大值 ' + a[r] + ' 已沉到本段末尾，递归处理前 ' + r + ' 项。', k => k >= r ? 'done' : '');
        sort(l, r - 1);
      }
      stack.pop();
    }
    sort(0, a.length - 1);
    frames.push({title: '返回到最外层', note: kind === 'insert' ? '插入操作发生在递归返回时。' : '每次递归前都已确定一个位置，返回时无需再移动元素。', view: bars(a, a.map(() => 'ok'))});
    return frames;
  }
  demo('rec-select', '递归选择', () => recursiveSort('select'));
  demo('rec-insert', '递归插入', () => recursiveSort('insert'));
  demo('rec-bubble', '递归冒泡', () => recursiveSort('bubble'));

  demo('rec-binary', '递归二分', () => {
    const a = [1, 3, 7, 10, 12, 19, 22, 25, 30], target = 7, stack = [], frames = [];
    function find(l, r) {
      if (l > r) return -1;
      const m = Math.floor((l + r) / 2);
      stack.push('[' + l + ', ' + r + ']');
      const next = a[m] > target ? [l, m - 1] : [m + 1, r];
      frames.push({title: '中点下标 ' + m, note: a[m] === target ? '找到目标 7，按从 0 开始的下标返回 ' + m + '。' : '7 ' + (a[m] > target ? '< ' : '> ') + a[m] + '，递归查找 [' + next.join(', ') + ']。',
        view: bars(a, a.map((_, i) => i === m ? 'hot' : i < l || i > r ? 'off' : '')) + row('调用区间', stack)});
      const result = a[m] === target ? m : find(...next);
      stack.pop();
      frames.push({title: '返回下标 ' + result, note: stack.length ? '把结果交给上一层，无需重新比较。' : '最外层收到下标 2，A[2] = 7。',
        view: bars(a, {[result]: 'ok'}) + row('调用区间', stack.length ? stack : ['空'])});
      return result;
    }
    find(0, a.length - 1);
    return frames;
  });

  demo('permutation', '全排列与回溯', () => {
    const a = [1, 2, 3], frames = [], out = [];
    function show(title, note, k) {
      frames.push({title, note, view: row('当前排列', a, a.map((_, i) => i < k ? 'done' : i === k ? 'hot' : ''))
        + row('已输出', out.length ? out : ['·'], {[out.length - 1]: 'ok'})});
    }
    function visit(k) {
      if (k === a.length - 1) {
        out.push(a.join(' '));
        show('输出第 ' + out.length + ' 种排列', '末尾只剩 ' + a[k] + '，得到 ' + a.join(' ') + '。', a.length);
        return;
      }
      for (let i = k; i < a.length; i++) {
        [a[k], a[i]] = [a[i], a[k]];
        show('固定下标 ' + k, '在第 ' + (k + 1) + ' 位放入 ' + a[k] + '，继续排列右边的数。', k);
        visit(k + 1);
        [a[k], a[i]] = [a[i], a[k]];
        if (k !== i) show('回溯', '再交换下标 ' + k + ' 和 ' + i + '，恢复进入这条分支前的顺序。', k);
      }
    }
    visit(0);
    show('共 3! = 6 种', '每个数各当过两次首项，原数组也已恢复。', -1);
    return frames;
  });

  demo('integer-partition', '整数划分', () => {
    const labels = [1, 2, 3, 4, 5, 6], memo = labels.map(() => labels.map(() => '·')), frames = [];
    const cell = (n, m) => (n - 1) + ',' + (m - 1);
    function show(n, m, note, marks = {}) {
      frames.push({title: 'p(' + n + ', ≤ ' + m + ')', note,
        view: grid(memo, {...marks, [cell(n, m)]: 'hot'}, labels, labels) + row('', ['行 · 总和 n', '列 · 上界 m'])});
    }
    function count(n, m) {
      if (m > n) {
        show(n, m, '加数不可能超过 ' + n + '，将上界从 ' + m + ' 缩小到 ' + n + '。');
        return count(n, n);
      }
      const saved = memo[n - 1][m - 1];
      if (saved !== '·') {
        show(n, m, '此格已算过，直接取出 ' + saved + '。');
        return saved;
      }
      if (m === 1) {
        memo[n - 1][0] = 1;
        show(n, m, '只能用 1，写成 ' + n + ' 个 1 相加，恰有一种。');
        return 1;
      }
      const skip = count(n, m - 1);
      const take = n === m ? 1 : count(n - m, m);
      memo[n - 1][m - 1] = skip + take;
      const marks = {[cell(n, m - 1)]: 'done'};
      if (m !== n) marks[cell(n - m, Math.min(n - m, m))] = 'done';
      show(n, m, '不用 ' + m + ' 有 ' + skip + ' 种，至少用一次有 ' + take + ' 种，合计 ' + (skip + take) + ' 种。', marks);
      return skip + take;
    }
    show(6, 6, '求 6 的划分数，先考虑不用 6 的情况，再加上单独的 6。');
    count(6, 6);
    return frames;
  });

  demo('rec-expand', '展开递推式', () => {
    const frames = [], terms = [];
    let n = 16;
    while (n > 1) {
      frames.push({title: '展开 T(' + n + ')', note: '将 T(' + n + ') 换成 ' + n + ' + T(' + n / 2 + ')，保留已展开的代价。',
        view: row('T(16)', [...terms, 'T(' + n + ')'], {[terms.length]: 'hot'})
          + row('展开后', [...terms, n, 'T(' + n / 2 + ')'], {[terms.length]: 'done', [terms.length + 1]: 'hot'})});
      terms.push(n);
      n /= 2;
    }
    terms.push(1);
    frames.push({title: '代入边界 T(1) = 1', note: '这里取 c = 1，等比数列之和为 31，推广到 n = 2ᵏ 得到 2n − 1。', view: row('相加', terms) + row('T(16)', [31], ['ok'])});
    return frames;
  });

  // Node slots are numbered in breadth-first order, with space for missing children.
  function tree(values, active) {
    function point(i) {
      const d = Math.floor(Math.log2(i));
      return [(i - 2 ** d + 0.5) * 320 / 2 ** d, 18 + d * 55];
    }
    let edges = '', nodes = '';
    values.forEach((x, i) => {
      if (!i || !x) return;
      const [cx, cy] = point(i);
      if (i > 1) {
        const [px, py] = point(Math.floor(i / 2));
        edges += '<path d="M' + px + ' ' + py + ' L' + cx + ' ' + cy + '" stroke="var(--al-line)" stroke-width="2"/>';
      }
      const color = active.includes(i) ? 'hot' : 'done';
      nodes += '<circle cx="' + cx + '" cy="' + cy + '" r="15" fill="var(--al-bg)" stroke="var(--al-' + color + ')" stroke-width="2"/>';
      nodes += '<text x="' + cx + '" y="' + (cy + 5) + '" fill="var(--al-fg)" text-anchor="middle" font-size="15">' + x + '</text>';
    });
    return svg(320, 204, edges + nodes);
  }
  demo('rec-tree', '递归树逐层求和', () => {
    const values = [0], totals = [], frames = [];
    for (let d = 0; d <= 3; d++) {
      const width = 2 ** d, cost = 8 / width;
      const layer = Array.from({length: width}, (_, i) => i + width);
      values.push(...layer.map(() => cost));
      totals.push(width * cost);
      frames.push({title: '第 ' + d + ' 层', note: (d === 0 ? '取 T(n) = 2T(n/2) + n，根的非递归代价为 8。'
        : '这一层有 ' + width + ' 个' + (d === 3 ? '叶子' : '子问题') + '，代价合计 ' + width + ' × ' + cost + ' = 8。'),
        view: tree(values, layer) + row('各层代价', totals, {[d]: 'hot'})});
    }
    frames.push({title: '总成本为 32', note: '每层代价都是 n，共 log₂ n + 1 层，故 T(n) = Θ(n log n)。',
      view: tree(values, []) + row('T(8)', ['8 + 8 + 8 + 8', '= 32'], {1: 'ok'})});
    return frames;
  });

  demo('fib-tree', '斐波那契递归树', () => {
    const calls = [0], counts = Array(6).fill(0), frames = [];
    function fib(n, slot) {
      calls[slot] = n;
      counts[n]++;
      const note = counts[n] > 1 ? '第 ' + counts[n] + ' 次计算 F(' + n + ')，相同的子问题再次出现。'
        : n <= 2 ? '到达边界，直接返回 1。' : '先调用 F(' + (n - 1) + ')，再调用 F(' + (n - 2) + ')，节点数字表示参数。';
      frames.push({title: '调用 F(' + n + ')', note, view: tree(calls, [slot]) + row('调用次数', counts.slice(1).map((x, i) => 'F' + (i + 1) + ' × ' + x), {[n - 1]: 'hot'})});
      return n <= 2 ? 1 : fib(n - 1, 2 * slot) + fib(n - 2, 2 * slot + 1);
    }
    const answer = fib(5, 1);
    frames.push({title: 'F(5) = ' + answer, note: '朴素递归调用 9 次，其中 F(3) 的整棵子树重复计算了两遍。',
      view: tree(calls, [3, 4]) + row('返回值', ['F(4) = 3', 'F(3) = 2', 'F(5) = 5'], {2: 'ok'})});
    return frames;
  });

  demo('fib-iter', '斐波那契迭代', () => {
    const frames = [];
    let prev = 1, curr = 1;
    frames.push({title: '保留相邻两项', note: '从 F(1) = F(2) = 1 开始，向右计算到 F(5)。',
      view: row('滚动变量', ['前项 1', '当前项 1'])});
    for (let i = 3; i <= 5; i++) {
      const next = prev + curr;
      frames.push({title: '计算 F(' + i + ')', note: prev + ' + ' + curr + ' = ' + next + '，接下来只需保留后两项。',
        view: row('相加前', ['前项 ' + prev, '当前项 ' + curr], ['off', 'done'])
          + row('更新后', ['前项 ' + curr, '当前项 ' + next], ['done', 'ok'])});
      prev = curr;
      curr = next;
    }
    return frames;
  });

  demo('master-theorem', '主定理的三种情形', () => {
    const frames = [], compare = [];
    for (const [power, name, bound, reason] of [[0, '1', 'Θ(n)', '每层翻倍，叶子层的代价占主导'], [1, 'n', 'Θ(n log n)', '各层代价相同，还要乘以层数'], [2, 'n²', 'Θ(n²)', '每层减半，根的代价占主导']]) {
      const costs = [0, 1, 2, 3].map(d => 2 ** d * (8 / 2 ** d) ** power);
      compare.push(costs);
      frames.push({title: 'T(n) = 2T(n/2) + ' + name, note: '取 n = 8、T(1) = 1，' + reason + '，因此为 ' + bound + '。',
        view: bars(costs, costs.map(x => x === Math.max(...costs) ? 'hot' : ''), ['第 0 层', '第 1 层', '第 2 层', '叶子层'])
          + grid(compare, {}, ['1', 'n', 'n²'].slice(0, compare.length), [0, 1, 2, 3])});
    }
    return frames;
  });
})();
