(() => {
  const {demo, bars, row, grid, graph} = window.AlgoLab;
  const example = [21, 16, 10, 13, 29, 12, 7, 18];
  const sample = [6, 3, 8, 2, 9, 1];
  function swap(a, i, j) { [a[i], a[j]] = [a[j], a[i]]; }
  function recorder(a) {
    const frames = [];
    const show = (title, note, color, extra = '') => frames.push({
      title, note, view: bars(a, a.map((_, i) => color(i))) + extra
    });
    const finish = note => {
      show('排序完成', note, () => 'ok');
      return frames;
    };
    return {show, finish};
  }
  demo('bubble-sort', '冒泡排序', () => {
    const a = example.slice(), {show, finish} = recorder(a);
    let count = 0;
    show('从左往右扫描', '相邻两数逆序时才交换，较大的数会继续向右。', () => '');
    for (let end = a.length - 1; end > 0; end--) {
      let changed = false;
      for (let i = 0; i < end; i++) {
        const x = a[i], y = a[i + 1];
        if (x > y) {
          swap(a, i, i + 1);
          count++;
          changed = true;
        }
        show('第 ' + (a.length - end) + ' 趟', x + (x > y ? ' > ' + y + '，交换后 ' + x + ' 向右移动一格。' : ' ≤ ' + y + '，保持原顺序。'),
          j => j > end ? 'done' : j === i || j === i + 1 ? 'hot' : '');
      }
      show('确定右端', changed ? a[end] + ' 是这一趟的最大值，后续无需再比较它。' : '本趟没有交换，可以提前结束。', i => i >= end ? 'done' : '');
      if (!changed) break;
    }
    return finish('相邻元素共交换了 ' + count + ' 次，所有逆序对都已消除。');
  });

  function insertion(shell) {
    const a = example.slice(), {show, finish} = recorder(a);
    for (let gap = shell ? Math.floor(a.length / 2) : 1; gap; gap = Math.floor(gap / 2)) {
      show('步长 h = ' + gap, gap === 1 ? '从第二项开始，把每个数插入左侧有序区。' : '相隔 ' + gap + ' 个位置的元素属于同一组，先看下标 0 所在的组。', k => k % gap ? 'off' : 'hot');
      for (let i = gap; i < a.length; i++) {
        const key = a[i];
        let j = i;
        while (j >= gap && a[j - gap] > key) {
          a[j] = a[j - gap];
          j -= gap;
        }
        a[j] = key;
        const note = i === j ? key + ' 不小于前面的 ' + a[j - gap] + '，留在原位。'
          : '下标 ' + i + ' 的 ' + key + ' 插到下标 ' + j + '，同组有 ' + (i - j) / gap + ' 项向右移动。';
        show('按步长 ' + gap + ' 插入 ' + key, note,
          k => k === j ? 'hot' : (i - k) % gap ? 'off' : k <= i ? 'done' : '',
          row('本组下标', a.map((_, k) => k).filter(k => (k - i) % gap === 0), {[Math.floor(j / gap)]: 'hot'}));
      }
    }
    return finish(shell ? '步长依次为 4、2、1，最后一趟完成整个数组的插入排序。' : '有序前缀已覆盖全部 8 个元素。');
  }
  demo('insertion-sort', '直接插入排序', () => insertion(false));
  demo('shell-sort', '希尔排序', () => insertion(true));

  demo('heap-sort', '堆排序', () => {
    const a = [4, 1, 7, 3, 2], frames = [];
    let size = a.length;
    function show(title, note, hot = []) {
      const active = a.slice(0, size);
      const nodes = active.map((x, i) => [x, [55, 20, 90, 0, 40][i], i < 1 ? 0 : i < 3 ? 50 : 100]);
      const edges = active.slice(1).map((x, i) => [a[Math.floor(i / 2)], x]);
      const marks = a.map((_, i) => i >= size ? 'done' : hot.includes(i) ? 'hot' : '');
      frames.push({title, note, view: graph(nodes, edges, {
        nodes: Object.fromEntries(active.map((x, i) => [x, marks[i]])), height: 180
      }) + row('数组', a, marks)});
    }
    function down(i) {
      while (2 * i + 1 < size) {
        let j = 2 * i + 1;
        if (j + 1 < size && a[j + 1] > a[j]) j++;
        if (a[i] >= a[j]) break;
        swap(a, i, j);
        show('向下调整', '将 ' + a[j] + ' 与最大的孩子 ' + a[i] + ' 交换。', [i, j]);
        i = j;
      }
    }
    show('自底向上建堆', '先检查 1 的孩子，再调整根节点 4。', [1]);
    for (let i = Math.floor(size / 2) - 1; i >= 0; i--) down(i);
    while (size > 1) {
      show('堆顶是 ' + a[0], '把堆顶与堆中最后一项 ' + a[size - 1] + ' 交换。', [0, size - 1]);
      swap(a, 0, --size);
      show('缩小堆', a[size] + ' 进入有序后缀，树中还剩 ' + size + ' 项。', [0]);
      down(0);
    }
    frames.push({title: '排序完成', note: '最后剩下的 1 是最小值，整个数组升序排列。', view: bars(a, a.map(() => 'ok'))});
    return frames;
  });

  demo('quick-sort', '快速排序', () => {
    const a = sample.slice(), {show, finish} = recorder(a), fixed = new Set();
    function sort(l, r) {
      if (l > r) return;
      let i = l, j = r;
      const pivot = a[l];
      const step = (title, note) => show(title, note,
        k => fixed.has(k) ? 'done' : k < l || k > r ? 'off' : k === l ? 'ok' : k === i || k === j ? 'hot' : '',
        row('区间 [' + l + ', ' + r + ']', ['基准 ' + pivot, 'i = ' + i, 'j = ' + j], ['ok', 'hot', 'hot']));
      if (l === r) {
        fixed.add(l);
        step('单元素区间', pivot + ' 已在最终位置。');
        return;
      }
      step('选择首元素 ' + pivot, '先从右侧寻找小于 ' + pivot + ' 的数，再从左侧寻找大于它的数。');
      while (i < j) {
        while (i < j && a[j] >= pivot) j--;
        while (i < j && a[i] <= pivot) i++;
        if (i < j) {
          step('两个指针停下', '左边的 ' + a[i] + ' 偏大，右边的 ' + a[j] + ' 偏小。');
          swap(a, i, j);
          step('交换 ' + a[j] + ' 和 ' + a[i], '两项交换后继续从右向左扫描。');
        }
      }
      step('在下标 ' + i + ' 相遇', l === i ? '相遇点就是基准位置，基准无需移动。' : '将首元素 ' + pivot + ' 与相遇点的 ' + a[i] + ' 交换。');
      swap(a, l, i);
      fixed.add(i);
      show('基准 ' + pivot + ' 归位', '下标 ' + i + ' 左右两侧的子区间分开递归，蓝色位置已确定。', k => fixed.has(k) ? 'done' : k < l || k > r ? 'off' : '');
      sort(l, i - 1);
      sort(i + 1, r);
    }
    sort(0, a.length - 1);
    return finish('所有子区间都处理完毕，基准依次落在下标 3、1、5。');
  });

  demo('merge-sort', '归并排序', () => {
    const a = sample.slice(), {show, finish} = recorder(a);
    function sort(l, r) {
      if (l >= r) return;
      const m = Math.floor((l + r) / 2);
      show('拆分 [' + l + ', ' + r + ']', '以中点 ' + m + ' 为界，先排左半段，再排右半段。', k => k < l || k > r ? 'off' : k <= m ? 'done' : 'hot');
      sort(l, m);
      sort(m + 1, r);
      let i = l, j = m + 1;
      const tmp = [];
      while (i <= m || j <= r) {
        const left = j > r || (i <= m && a[i] <= a[j]);
        const note = i > m || j > r ? (left ? '右' : '左') + '段已空，依次取另一段的剩余元素。'
          : '比较 ' + a[i] + ' 和 ' + a[j] + '，先取' + (left ? '左' : '右') + '段的 ' + (left ? a[i] : a[j]) + '。';
        const take = left ? i++ : j++;
        tmp.push(a[take]);
        show('合并 [' + l + ', ' + r + ']', note, k => k === take ? 'hot' : (k >= i && k <= m) || (k >= j && k <= r) ? 'done' : 'off',
          row('辅助数组', tmp, {[tmp.length - 1]: 'hot'}));
      }
      a.splice(l, tmp.length, ...tmp);
      show('写回原数组', '下标 ' + l + ' 到 ' + r + ' 的 ' + tmp.length + ' 个元素已按升序合并。', k => k >= l && k <= r ? 'done' : 'off');
    }
    sort(0, a.length - 1);
    return finish('最后一次合并只扫描了两个有序段各一遍，相等时优先取左段。');
  });

  // Four sorted runs use +∞ as the head after exhaustion.
  function mergeRuns(kind) {
    const runs = [[1, 5], [2, 8], [3, 6], [4, 7]], letters = ['A', 'B', 'C', 'D'];
    const frames = [], output = [], tree = [];
    let count = 0;
    const value = i => runs[i][0] ?? Infinity;
    const label = i => i == null ? '·' : letters[i] + (value(i) === Infinity ? '∞' : value(i));
    function show(title, note, hot, winner) {
      const nodes = [['根', 50, 0], ['左', 16, 48], ['右', 84, 48], ['A', 0, 100], ['B', 32, 100], ['C', 68, 100], ['D', 100, 100]];
      const edges = [['根', '左'], ['根', '右'], ['左', 'A'], ['左', 'B'], ['右', 'C'], ['右', 'D']];
      const labels = {根: label(tree[1]), 左: label(tree[2]), 右: label(tree[3])};
      letters.forEach((s, i) => { labels[s] = runs[i].join('·') || '∞'; });
      const marks = Object.fromEntries(hot.map(s => [s, 'hot']));
      let view = kind === 'scan'
        ? grid([letters.map((_, i) => label(i)), runs.map(run => run[1] ?? '·')],
          Object.fromEntries(hot.map(s => ['0,' + letters.indexOf(s), 'hot'])), ['队首', '下一项'])
        : graph(nodes, edges, {labels, nodes: marks, height: 240});
      view += row('比较 ' + count + ' 次', ['胜者 ' + label(winner)], winner == null ? {} : ['ok']);
      view += row('输出', output.length ? output : ['·'], {[output.length - 1]: 'done'});
      frames.push({title, note, view});
    }
    function play(a, b, p) {
      count++;
      const [win, lose] = value(a) <= value(b) ? [a, b] : [b, a];
      tree[p] = kind === 'loser' ? lose : win;
      return win;
    }
    let winner;
    show('四路有序输入', '每路只比较队首，耗尽后用 ∞ 补位，较小的数获胜。', []);
    if (kind !== 'scan') {
      const left = play(0, 1, 2), right = play(2, 3, 3);
      show('先比左右两组', 'A1 和 C3 胜出，两个内部节点分别保存' + (kind === 'loser' ? '败者 B2 和 D4。' : '胜者 A1 和 C3。'), ['左', '右']);
      winner = play(left, right, 1);
      show('决出首个最小值', 'A1 胜过 C3，' + (kind === 'loser' ? '根节点记录败者 C3，胜者单独保存。' : '根节点记录胜者 A1。'), ['根'], winner);
    }
    while (output.length < 8) {
      if (kind === 'scan') {
        winner = 0;
        for (let i = 1; i < 4; i++) {
          const prev = winner;
          if (value(i) < value(winner)) winner = i;
          count++;
          show('逐个比较队首', '比较 ' + label(prev) + ' 和 ' + label(i) + '，暂时保留 ' + label(winner) + '。', [letters[prev], letters[i]], winner);
        }
      }
      const old = winner;
      output.push(runs[old].shift());
      if (kind === 'winner') {
        tree[1] = undefined;
        tree[old < 2 ? 2 : 3] = undefined;
      }
      if (output.length === 8) break;
      show('输出 ' + output[output.length - 1], letters[old] + ' 路更新为 ' + label(old) + (kind === 'scan' ? '，重新扫描四个队首。' : '，仅重赛这条路径上的两场。'), [letters[old]]);
      if (kind === 'scan') continue;
      const p = old < 2 ? 2 : 3;
      const other = kind === 'loser' ? tree[p] : old ^ 1;
      const finalist = play(old, other, p);
      show('重赛第一层', label(old) + ' 与' + (kind === 'loser' ? '原败者 ' : '兄弟节点 ') + label(other) + ' 比较，' + label(finalist) + ' 晋级。', [p === 2 ? '左' : '右']);
      const opponent = kind === 'loser' ? tree[1] : tree[5 - p];
      winner = play(finalist, opponent, 1);
      show('重赛到根', label(finalist) + ' 与 ' + label(opponent) + ' 比较，下一项取 ' + label(winner) + '。', ['根'], winner);
    }
    frames.push({title: '归并完成', note: (kind === 'scan' ? '逐次扫描用了 8 × 3' : '建树和七轮重赛用了 3 + 7 × 2') + ' = ' + count + ' 次比较。',
      view: bars(output, output.map(() => 'ok'))});
    return frames;
  }
  demo('multi-merge', '朴素四路归并', () => mergeRuns('scan'));
  demo('winner-tree', '胜者树', () => mergeRuns('winner'));
  demo('loser-tree', '败者树', () => mergeRuns('loser'));

  demo('bucket-sort', '桶排序', () => {
    const a = [66, 74, 83, 14, 8, 92, 11, 64, 46, 44], buckets = Array.from({length: 10}, () => []);
    const frames = [], out = [];
    function show(title, note, b, source) {
      const ranges = buckets.map((_, k) => k * 10 + '–' + (k * 10 + 9));
      const cells = buckets.map(xs => xs.join(' ') || '·');
      const table = [ranges.slice(0, 5), cells.slice(0, 5), ranges.slice(5), cells.slice(5)];
      frames.push({title, note, view: row('输入', a, a.map((_, k) => k === source ? 'hot' : k < source ? 'off' : ''))
        + grid(table, {[(b < 5 ? 1 : 3) + ',' + (b % 5)]: 'hot'}) + row('输出', out.length ? out : ['·'])});
    }
    a.forEach((x, i) => {
      const b = Math.floor(x / 10);
      buckets[b].push(x);
      show('分配 ' + x, x + ' 落在区间 [' + b * 10 + ', ' + (b + 1) * 10 + ')，放进第 ' + (b + 1) + ' 个桶。', b, i);
    });
    buckets.forEach((xs, b) => {
      if (!xs.length) return;
      xs.sort((x, y) => x - y);
      out.push(...xs);
      show('回收第 ' + (b + 1) + ' 个桶', (xs.length === 1 ? '只有一项，直接追加 ' : '按升序排好后追加 ') + xs.join('、') + '。', b, a.length);
    });
    frames.push({title: '回收完成', note: '非空桶按区间从小到大拼接，得到升序序列。', view: bars(out, out.map(() => 'ok'))});
    return frames;
  });

  demo('counting-sort', '计数排序', () => {
    const a = [2, 5, 3, 0, 2, 3, 0, 3], c = Array(6).fill(0), out = Array(8).fill('·'), frames = [];
    function show(title, note, k, i, j) {
      frames.push({title, note, view: row('输入', a, {[i]: 'hot'})
        + grid([c], {['0,' + k]: 'hot'}, ['计数'], [0, 1, 2, 3, 4, 5])
        + row('输出', out, {[j]: 'ok'})});
    }
    a.forEach((x, i) => {
      c[x]++;
      show('统计频次', '读入 ' + x + '，它已出现 ' + c[x] + ' 次。', x, i);
    });
    for (let k = 1; k < c.length; k++) {
      c[k] += c[k - 1];
      show('累加前缀', '不超过 ' + k + ' 的元素共有 ' + c[k] + ' 个。', k);
    }
    for (let i = a.length - 1; i >= 0; i--) {
      const x = a[i], j = --c[x];
      out[j] = x;
      show('从右向左回填', '把 ' + x + ' 的计数减至 ' + j + '，将第 ' + (i + 1) + ' 项填入输出下标 ' + j + '。', x, i, j);
    }
    frames.push({title: '稳定排序完成', note: '输入中的三个 3 依次落在输出下标 4、5、6，相对顺序不变。',
      view: row('输入', a, {2: 'done', 5: 'done', 7: 'done'}) + row('输出', out, {4: 'ok', 5: 'ok', 6: 'ok'})});
    return frames;
  });

  demo('radix-sort', '基数排序', () => {
    let a = ['530', '469', '418', '324', '157', '261', '293', '112', '096'];
    const frames = [], names = ['百位', '十位', '个位'];
    for (let k = 2; k >= 0; k--) {
      const out = [];
      const show = (title, note, digit) => frames.push({title, note,
        view: row('上轮顺序', a, a.map(x => x[k] === digit ? 'hot' : ''))
          + row(names[k], a.map(x => x[k]), a.map(x => x[k] === digit ? 'hot' : ''))
          + row('本轮输出', out.length ? out : ['·'], out.map(x => x[k] === digit ? 'done' : ''))});
      show('按' + names[k] + '稳定排序', '依次取出' + names[k] + '相同的数，同组内保持原顺序。');
      for (const digit of new Set(a.map(x => x[k]).sort())) {
        const group = a.filter(x => x[k] === digit);
        out.push(...group);
        show(names[k] + '为 ' + digit, '按出现顺序追加 ' + group.join('、') + '。', digit);
      }
      a = out;
    }
    frames.push({title: '三轮结束', note: '个位、十位、百位依次稳定排序后，三个数位共同决定最终次序。', view: row('输出', a, a.map(() => 'ok'))});
    return frames;
  });
})();
