(() => {
  const { demo, row, grid, svg } = window.AlgoLab;
  const seq = n => Array.from({length:n},(_,i) => i);
  const sum = a => a.reduce((s,v) => s+v,0);

  // Return an augmenting path as the new pairs in traversal order.
  function search(adj, owner, start) {
    const left = new Set(), right = new Set();
    function visit(i) {
      left.add(i);
      const neighbors = adj[i].filter(j => !right.has(j));
      const free = neighbors.find(j => owner[j] === undefined);
      if (free !== undefined) return [[i,free]];
      for (const j of neighbors) {
        if (right.has(j)) continue;
        right.add(j);
        const rest = visit(owner[j]);
        if (rest) return [[i,j],...rest];
      }
      return null;
    }
    return {path:visit(start),left,right};
  }

  function unweighted(dorm) {
    const frames = [], owner = [];
    const edges = dorm ? [[1,2,3],[1],[2],[2,3,4],[5]] : [[1,2],[1,2,3],[1],[1,2,3,4,5,6],[1,2]];
    const adj = edges.map(ns => ns.map(j => j-1));
    const lhs = adj.map((_,i) => (dorm ? '学' : 'b') + (i+1));
    const rhs = seq(dorm ? 5 : 6).map(j => (dorm ? '舍' : 'w') + (j+1));
    function show(title,note,extra = {},ready = false) {
      const marks = {};
      const values = adj.map((ns,i) => rhs.map((_,j) => {
        if (owner[j] === i) { marks[[i,j]] = ready ? 'ok' : 'done'; return '✓'; }
        if (extra[[i,j]] === 'hot') return '+';
        return ns.includes(j) ? '·' : '';
      }));
      frames.push({title,note,view:grid(values,{...marks,...extra},lhs,rhs) +
        row('匹配数',[owner.filter(i => i !== undefined).length,'· 可选','✓ 已配'],[ready ? 'ok' : 'done','','done'])});
    }
    show(dorm ? '5 名学生选宿舍' : '5 个黑点支配 6 个白点',
      dorm ? '每行是一名学生，每列是一间宿舍。先看有没有空位，再考虑换房。' : '黑点的两个坐标都不小于白点时可以配对，每个点只能使用一次。');
    adj.forEach((ns,i) => {
      const {path,left} = search(adj,owner,i);
      const extra = {};
      if (!path) {
        left.forEach(a => adj[a].forEach(b => extra[[a,b]] = 'bad'));
        show(lhs[i] + ' 无法增广','b1、b3、b5 只有 w1、w2 两个邻居，至少要有一个黑点落单。',extra);
        return;
      }
      for (const [a,b] of path) {
        extra[[a,b]] = 'hot';
        if (owner[b] !== undefined) extra[[owner[b],b]] = 'bad';
      }
      const chain = path.map(([a,b]) => lhs[a] + ' → ' + rhs[b]).join(' → ');
      show('从 ' + lhs[i] + ' 出发', chain + (path.length === 1 ? '，直接找到空位。' : '，加入橙色边，移除红色边。'),extra);
      for (const [a,b] of path) owner[b] = a;
      show(path.length === 1 ? '直接配对' : '翻转增广路径',
        '新增 ' + path.length + ' 对，拆开 ' + (path.length-1) + ' 对，匹配数增加 1。');
    });
    show(dorm ? '找到完美匹配' : '最大匹配数为 4',
      dorm ? '学生 1 到 5 依次入住 3、1、2、4、5 号宿舍，每个人都符合意愿。' : '已经配成 4 对，且 b1、b3、b5 最多匹配其中两个，无法再增加。',{},true);
    return frames;
  }
  demo('dorms','学生选宿舍',() => unweighted(true));
  demo('domination','黑点支配白点',() => unweighted(false));

  function km(adjust) {
    const frames = [], w = [[2,0,7],[6,adjust ? 5 : 2,5],[5,4,6]];
    const ids = seq(3), a = [0,0,0], b = ids.map(j => Math.max(...w.map(r => r[j]))), owner = [];
    const slack = (i,j) => a[i]+b[j]-w[i][j];
    function show(title,note,overrides = {}) {
      const marks = {};
      ids.forEach(i => ids.forEach(j => {
        if (!slack(i,j)) marks[[i,j]] = owner[i] === j ? 'ok' : 'done';
      }));
      frames.push({title,note,view:grid(w,{...marks,...overrides},
        a.map((v,i) => 'A' + (i+1) + ' (' + v + ')'),b.map((v,j) => 'B' + (j+1) + ' (' + v + ')')) +
        row('',['括号内为顶标','平等边','已匹配'],['','done','ok'])});
    }
    show('先给行、列赋顶标',
      (adjust ? '只把图 9-2 中 A2、B2 的边权从 2 改成 5。' : '使用图 9-2 的边权。') + '行顶标从 0 开始，列顶标取各列最大值。');
    for (const j of ids) {
      while (true) {
        // Columns are the search roots. A failed search gives the alternating tree.
        const adj = ids.map(col => ids.filter(i => slack(i,col) === 0));
        const {path,left:cols,right:rows} = search(adj,owner,j);
        if (path) {
          for (const [col,i] of path) owner[i] = col;
          show('给 B' + (j+1) + ' 配对',path.map(([col,i]) => 'B' + (col+1) + ' → A' + (i+1)).join(' → ') +
            '，平等边上的权重恰好等于两端顶标之和。');
          break;
        }
        const crossing = [...cols].flatMap(col => ids.filter(i => !rows.has(i)).map(i => [i,col]));
        const delta = Math.min(...crossing.map(([i,col]) => slack(i,col)));
        const marks = {};
        for (const [i,col] of crossing) if (slack(i,col) === delta) marks[[i,col]] = 'hot';
        show('没有可用的增广路','B1、B2 都只连向 A2。橙色位置的松弛量最小，δ = ' + delta + '。',marks);
        for (const i of rows) a[i] += delta;
        for (const col of cols) b[col] -= delta;
        show('调整顶标','A2 加 ' + delta + '，B1、B2 各减 ' + delta + '。A3 现在可以和这两列相连。');
      }
    }
    const chosen = owner.map((col,i) => w[i][col]);
    show('最大权重为 ' + sum(chosen),'匹配权重 ' + chosen.join(' + ') + ' = ' + sum(chosen) +
      '，达到所有顶标之和 ' + (sum(a)+sum(b)) + '。');
    return frames;
  }
  demo('km','KM · 图 9-2',() => km(false));
  demo('km-adjust','KM · 调整顶标',() => km(true));

  // Lines pass behind the entries so intersections and primes remain legible.
  function matrix(values, {stars = [], primes = [], rows = [], cols = [], checkRows = [], checkCols = [], min, final = false}) {
    const n = values.length, ids = seq(n), x = j => 39+(j+0.5)*68, y = i => 34+(i+0.5)*47;
    const width = 42+68*n, height = 38+47*n;
    let cells = '', lines = '', labels = '';
    function text(cx,cy,value,color) {
      return '<text x="' + cx + '" y="' + (cy+5) + '" text-anchor="middle" font-size="16" font-weight="600" fill="var(--al-' + color + ')">' + value + '</text>';
    }
    for (const i of ids) {
      labels += text(18,y(i),(i+1) + (checkRows.includes(i) ? '✓' : ''),'muted');
      labels += text(x(i),18,(i+1) + (checkCols.includes(i) ? '✓' : ''),'muted');
      if (rows.includes(i)) lines += '<path d="M36 ' + y(i) + ' H' + width + '"/>';
      if (cols.includes(i)) lines += '<path d="M' + x(i) + ' 31 V' + height + '"/>';
      for (const j of ids) {
        const v = values[i][j], starred = stars[i] === j;
        const prime = primes.some(([r,c]) => r === i && c === j);
        const focus = min === v && !rows.includes(i) && !cols.includes(j);
        const color = starred ? (final ? 'ok' : 'done') : prime || focus ? 'hot' : 'line';
        const suffix = final ? '' : starred ? '*' : prime ? '′' : '';
        cells += '<rect x="' + (x(j)-30) + '" y="' + (y(i)-20) + '" width="60" height="40" rx="6" fill="var(--al-' +
          (color === 'line' ? 'soft' : color) + ')" fill-opacity="' + (color === 'line' ? 0.45 : 0.12) + '" stroke="var(--al-' + color + ')"/>';
        labels += text(x(j),y(i),v + suffix,color === 'line' ? 'fg' : color);
      }
    }
    return svg(width,height,cells + '<g stroke="var(--al-done)" stroke-width="6" opacity="0.32">' + lines + '</g>' + labels);
  }

  function assignment(input,mode) {
    const n = input.length, ids = seq(n), frames = [], maximize = mode === 'max';
    let values = input;
    function show(title,note,opts = {}) {
      frames.push({title,note,view:matrix(values,opts)});
    }
    show(maximize ? '先看原始效率' : '先看原始费用',
      '每行、每列各选一个数，让总' + (maximize ? '效率尽可能高。' : '费用尽可能低。'));
    if (maximize) {
      const max = Math.max(...values.flat());
      values = values.map(r => r.map(v => max-v));
      show('用 ' + max + ' 减去每个数','固定选 4 个数，转换后的费用之和就是 400 减去总效率。');
    }
    const rMin = values.map(r => Math.min(...r));
    values = values.map((r,i) => r.map(v => v-rMin[i]));
    show('行归约','每行依次减去 ' + rMin.join('、') + '，使每行至少有一个零。');
    const cMin = ids.map(j => Math.min(...values.map(r => r[j])));
    values = values.map(r => r.map((v,j) => v-cMin[j]));
    show('列归约','每列依次减去 ' + cMin.join('、') + '，使每列也至少有一个零。');
    let stars = [];
    function adjust(rows,cols,primes = []) {
      const free = values.flatMap((r,i) => rows.includes(i) ? [] : r.filter((v,j) => !cols.includes(j)));
      const min = Math.min(...free);
      show('未覆盖的最小值为 ' + min,'橙色数字是最小值，未覆盖处减 ' + min + '，两线相交处加 ' + min + '，单线经过的数保持不变。',{rows,cols,stars,primes,min});
      values = values.map((r,i) => r.map((v,j) => v + min*(Number(rows.includes(i))+Number(cols.includes(j))-1)));
      show('检查新出现的零','新出现的零提供了更多可选位置，原来的独立零仍然保留。',{rows,cols,stars,primes});
    }
    if (mode === 'stars') {
      // The 3×3 worked example follows the star/prime trace in figure 9-4.
      stars = [2,0];
      show('标出两个独立零','依次给 (1,3)、(2,1) 加星，先覆盖含星的第 1、3 列。',{stars,cols:[0,2]});
      const primes = [[1,1]];
      show('给 (2,2) 加撇','第 2 列没有覆盖线，找到零后加撇，检查这一行有没有星号。',{stars,cols:[0,2],primes});
      show('移动覆盖线','第 2 行已有星号，覆盖第 2 行，撤去第 1 列的线。',{stars,rows:[1],cols:[2],primes});
      adjust([1],[2],primes);
      primes.push([2,0]);
      show('给 (3,1) 加撇','第 3 行没有星号，沿 (3,1) → (2,1) → (2,2) 交替翻转撇号和星号。',{stars,primes});
      stars = [2,1,0];
      show('三列都有星号','去掉 (2,1) 的星号，把两个带撇的零都改成星号，得到 3 个独立零。',{stars,cols:ids});
    } else {
      if (!maximize) {
        stars = n === 4 ? [0,2,1] : [0,1];
        for (let round = 1; round <= n-2; round++) {
          const checkRows = [n-1], checkCols = [];
          show('第 ' + round + ' 轮，标出独立零','星号所在的行和列互不重复，第 ' + n + ' 行没有星号，先给它打勾。',{stars,checkRows});
          for (const i of checkRows) {
            for (const j of ids) {
              if (values[i][j] !== 0 || checkCols.includes(j)) continue;
              checkCols.push(j);
              const r = stars.indexOf(j);
              if (!checkRows.includes(r)) checkRows.push(r);
              show('从第 ' + (i+1) + ' 行找到第 ' + (j+1) + ' 列',
                '沿零标记这一列，再沿该列中的星号给第 ' + (r+1) + ' 行打勾。',{stars,checkRows,checkCols});
            }
          }
          const rows = ids.filter(i => !checkRows.includes(i));
          show('画出 ' + (rows.length+checkCols.length) + ' 条覆盖线','没打勾的行画横线，打勾的列画竖线。线数小于 ' + n + '，还要调数。',{rows,cols:checkCols,stars,checkRows,checkCols});
          adjust(rows,checkCols);
        }
      }
      const order = maximize ? [[2,1],[3,0],[0,3],[1,2]] : n === 4 ? [[2,1],[0,3],[1,0],[3,2]] : [[1,2],[0,0],[2,1]];
      stars = [];
      for (const [i,j] of order) {
        const choices = ids.filter(c => values[i][c] === 0 && !stars.includes(c));
        const colChoices = ids.filter(r => values[r][j] === 0 && stars[r] === undefined);
        const reason = choices.length === 1 ? '本行只剩这一个可用的零' : colChoices.length === 1 ? '本列只剩这一个可用的零' : '剩余两行有相同的两个选择，先选第一列';
        stars[i] = j;
        show('选定 ' + (i+1) + ' → ' + (j+1),reason + '，划去对应的行和列。',{stars,rows:ids.filter(r => stars[r] !== undefined),cols:stars});
      }
    }
    values = input;
    const result = stars.map((j,i) => input[i][j]);
    show((maximize ? '最大效率为 ' : '最小费用为 ') + sum(result),
      '回到原矩阵，按行相加得到 ' + result.join(' + ') + ' = ' + sum(result) + '。',{stars,final:true});
    return frames;
  }
  demo('hungarian-stars','星号与撇号',() => assignment([[12,14,7],[8,10,11],[9,12,8]],'stars'));
  demo('hungarian-cover','最少划线',() => assignment([[10,19,8,15],[10,18,7,17],[13,16,9,14],[12,19,8,18]],'cover'));
  demo('stadium','足球场报价',() => assignment([[1,4,5],[5,7,6],[5,8,8]],'cover'));
  demo('hungarian-max','效率最大化',() => assignment([[20,60,50,55],[60,30,80,75],[80,100,90,80],[65,80,75,70]],'max'));
})();
