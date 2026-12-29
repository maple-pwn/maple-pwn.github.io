(() => {
  const {demo, bars, row, graph} = window.AlgoLab;

  demo('binary-search', '二分搜索', () => {
    const a = [1, 3, 7, 10, 12, 19, 22, 25, 30], t = 7, frames = [];
    let l = 1, r = a.length;
    const show = (title, note, mid) => frames.push({
      title, note,
      view: bars(a, a.map((x, i) => i + 1 === mid ? x === t ? 'ok' : 'hot'
        : i + 1 < l || i + 1 > r ? 'off' : ''), a.map((_, i) => i + 1))
        + row('查找 7', ['左端 ' + l, '中点 ' + (mid || '？'), '右端 ' + r])
    });
    show('从整个有序数组开始', '下标从 1 开始，每次只检查当前区间的中点。');
    while (l <= r) {
      const m = Math.floor((l + r) / 2), x = a[m - 1];
      if (x === t) {
        show('第 3 次比较命中', 'A[' + m + '] = 7，返回下标 ' + m + '。', m);
        break;
      }
      if (x > t) {
        show('缩小右边界', x + ' > 7，排除中点及右侧，下一轮右端为 ' + (m - 1) + '。', m);
        r = m - 1;
      } else {
        show('提高左边界', x + ' < 7，排除中点及左侧，下一轮左端为 ' + (m + 1) + '。', m);
        l = m + 1;
      }
    }
    return frames;
  });

  demo('selection-sort', '选择排序', () => {
    const a = [4, 1, 7, 3, 2], frames = [];
    let count = 0;
    function show(fixed, title, note, best, probe) {
      frames.push({title, note,
        view: bars(a, a.map((_, k) => k < fixed ? 'done' : k === best ? 'ok' : k === probe ? 'hot' : ''), [1, 2, 3, 4, 5])
          + row('进度', ['已确定 ' + fixed + ' 项', '比较 ' + count + ' 次'])
      });
    }
    show(0, '从第 1 个位置开始', '在未排序区寻找最小值，绿色标记当前最小值。', 0);
    for (let i = 0; i < a.length - 1; i++) {
      let best = i;
      for (let j = i + 1; j < a.length; j++) {
        const prev = best;
        count++;
        if (a[j] < a[best]) best = j;
        show(i, '第 ' + (i + 1) + ' 轮比较', '比较 ' + a[prev] + ' 和 ' + a[j] + '，当前最小值为 ' + a[best] + '。', best, best === j ? prev : j);
      }
      [a[i], a[best]] = [a[best], a[i]];
      show(i + 1, '确定第 ' + (i + 1) + ' 项', a[i] + (i === best ? ' 已在正确位置，无需交换。' : ' 与 ' + a[best] + ' 交换，蓝色部分已排好。'));
    }
    show(a.length, '最后一项自动确定', '共比较 4 + 3 + 2 + 1 = 10 次，等于 n(n−1)/2。');
    return frames;
  });

  function heap(mode) {
    const input = [4, 1, 7, 3, 2, 9, 5], frames = [];
    const a = {
      insert: [36, 19, 12, 15, 9, 10],
      remove: [36, 19, 12, 15, 9, 10, 7],
      delete: [36, 12, 19, 7, 9, 15, 18],
      bottom: input.slice(),
      top: []
    }[mode];
    function show(title, note, indices = [], color = 'hot') {
      const marks = a.map((_, k) => indices.includes(k) ? color : '');
      const nodes = a.map((x, k) => [x, [50, 16, 84, 0, 32, 68, 100][k], k === 0 ? 0 : k <= 2 ? 50 : 100]);
      const edges = a.slice(1).map((x, k) => [a[Math.floor(k / 2)], x]);
      frames.push({title, note, view: graph(nodes, edges, {
        nodes: Object.fromEntries(a.map((x, k) => [x, marks[k]])), height: 185
      }) + row('层序', a, marks)});
    }
    function up(i) {
      while (i > 0) {
        const p = Math.floor((i - 1) / 2);
        if (a[p] >= a[i]) {
          show('停止上移', '父节点 ' + a[p] + ' 已经不小于 ' + a[i] + '。', [p, i], 'done');
          return;
        }
        [a[i], a[p]] = [a[p], a[i]];
        show('上移一层', a[p] + ' 比原父节点 ' + a[i] + ' 大，两者交换。', [p, i]);
        i = p;
      }
    }
    function down(i) {
      while (2 * i + 1 < a.length) {
        let j = 2 * i + 1;
        if (j + 1 < a.length && a[j + 1] > a[j]) j++;
        if (a[i] >= a[j]) {
          show('停止下移', a[i] + ' 已经不小于最大的孩子 ' + a[j] + '。', [i, j], 'done');
          return;
        }
        [a[i], a[j]] = [a[j], a[i]];
        show('向下交换', a[j] + ' 小于较大的孩子 ' + a[i] + '，交换后沿这条分支继续检查。', [i, j]);
        i = j;
      }
    }
    if (mode === 'insert' || mode === 'top') {
      if (mode === 'insert') show('插入 40', '先把新元素放到下一个空位，保持完全二叉树的形状。');
      for (const x of mode === 'top' ? input : [40]) {
        a.push(x);
        show('追加 ' + x, x + ' 放在第 ' + a.length + ' 个位置' + (a.length > 1 ? '，向上检查父节点。' : '，成为堆顶。'), [a.length - 1]);
        up(a.length - 1);
      }
    } else if (mode === 'bottom') {
      show('跳过叶子', '7 个节点中，位置 4 到 7 已经各自成堆。', [3, 4, 5, 6], 'done');
      for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) {
        show('检查第 ' + (i + 1) + ' 个位置', '以 ' + a[i] + ' 为根的子树只需沿一条路径向下调整。', [i]);
        down(i);
      }
    } else {
      const i = mode === 'remove' ? 0 : 3, old = a[i];
      show('删除 ' + old, '取出第 ' + (i + 1) + ' 个位置的 ' + old + '，准备用末尾的 ' + a[a.length - 1] + ' 补位。', [i], 'bad');
      a[i] = a.pop();
      show('末尾元素补位', a[i] + (a[i] > old ? ' 比原值大，向上检查。' : ' 比原值小，向下检查。'), [i]);
      if (a[i] > old) up(i);
      else down(i);
    }
    show('最大堆调整完毕', '所有父节点都不小于各自的孩子，堆顶为 ' + a[0] + '。', [0], 'ok');
    return frames;
  }
  demo('heap-insert', '插入与上移', () => heap('insert'));
  demo('heap-remove', '删除堆顶', () => heap('remove'));
  demo('heap-delete', '删除指定位置', () => heap('delete'));
  demo('heap-bottom', '自底向上建堆', () => heap('bottom'));
  demo('heap-top', '逐个插入建堆', () => heap('top'));

  demo('union-rank', '按秩合并', () => {
    const nodes = [[1, 0, 100], [2, 20, 50], [3, 85, 58], [4, 56, 0], [5, 48, 100]];
    const rank = [0, 0, 0, 0, 0, 0], edges = [], frames = [];
    const show = (title, note, marks) => frames.push({title, note,
      view: graph(nodes, edges, {directed: true, nodes: marks, height: 202})
        + row('各根的秩', nodes.filter(([v]) => !edges.some(([u]) => u === v)).map(([v]) => v + ' 号根 · ' + rank[v]))
    });
    show('5 个单点集合', '每个节点都是自己的根，初始秩均为 0。', {});
    for (let [x, y] of [[1, 2], [3, 4], [2, 4], [4, 5]]) {
      if (rank[x] > rank[y]) [x, y] = [y, x];
      const equal = rank[x] === rank[y];
      show('比较根 ' + x + ' 和 ' + y, '两棵树的秩分别为 ' + rank[x] + ' 和 ' + rank[y] + '，把 ' + x + ' 挂到 ' + y + ' 下方。', {[x]: 'hot', [y]: 'hot'});
      edges.push([x, y]);
      if (equal) rank[y]++;
      show(x + ' 指向 ' + y, (equal ? '原来两根同秩，新根的秩增至 ' : '两根秩不同，新根的秩保持 ') + rank[y] + '。', {[y]: 'ok'});
    }
    return frames;
  });

  demo('path-compression', '路径压缩', () => {
    const nodes = [[1, 50, 0], [2, 0, 52], [6, 50, 100], [7, 100, 52]];
    const p = {7: 6, 6: 2, 2: 1, 1: 1}, frames = [], path = [];
    const show = (title, note, v, color) => frames.push({title, note,
      view: graph(nodes, [7, 6, 2].map(x => [x, p[x]]), {directed: true, nodes: {[v]: color}, height: 196})
        + row('父指针', [7, 6, 2].map(x => x + ' → ' + p[x]))
    });
    let root = 7;
    while (p[root] !== root) {
      path.push(root);
      show('查找根节点', '沿 ' + root + ' 的父指针走到 ' + p[root] + '。', root, 'hot');
      root = p[root];
    }
    show('找到根 1', '节点 1 指向自己，沿原路径从 7 开始改写父指针。', root, 'ok');
    for (const v of path) {
      const prev = p[v];
      p[v] = root;
      show('检查节点 ' + v, prev === root ? '2 已经指向根，下次从 7 查找只需走一条边。' : '暂存原父节点 ' + prev + '，再把 ' + v + ' 直接连到根 1。', v, 'done');
    }
    return frames;
  });
})();
