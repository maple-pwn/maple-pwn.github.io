(() => {
  const { demo, row, grid } = window.AlgoLab;
  const seq = n => Array.from({length:n}, (_,i) => i);
  const table = (m,n) => seq(m).map(() => Array(n).fill(''));

  demo('fib-roll', '斐波那契数列', () => {
    const frames = [], f = [0,1,'','','','','',''];
    function show(i, note) {
      const marks = {};
      for (let j = 0; j <= i; j++) marks['0,' + j] = j < i-1 ? 'off' : j === i ? 'ok' : 'done';
      frames.push({
        title: i === 1 ? '先存下两个初值' : '算出 f(' + i + ') = ' + f[i],
        note,
        view: grid([f], marks, ['f'], seq(8)) + row('保留', ['f₁ = ' + f[i-1], 'f₂ = ' + f[i]], ['done','ok'])
      });
    }
    show(1, '从 f(0) = 0、f(1) = 1 开始，灰色位置只用来回看历史。');
    for (let i = 2; i < f.length; i++) {
      f[i] = f[i-1] + f[i-2];
      show(i, f[i-2] + ' + ' + f[i-1] + ' = ' + f[i] + '，' +
        (i === 7 ? '只用两个变量就算出了第 7 项。' : '把后一个数和新算出的和留给下一轮。'));
    }
    return frames;
  });

  demo('robot-paths', '网格路径', () => {
    const frames = [], a = table(3,7);
    const draw = marks => grid(a, marks, seq(3), seq(7));
    a[0].fill(1);
    a[0][0] = 0;
    a[1][0] = a[2][0] = 1;
    frames.push({ title:'先填两条边', note:'按本节约定，起点记作 0，首行和首列的其余位置都只有一种走法。', view:draw({'0,0':'off'}) });
    for (let i = 1; i <= 2; i++) {
      for (let j = 1; j <= 6; j++) {
        const up = a[i-1][j], left = a[i][j-1], last = i === 2 && j === 6;
        a[i][j] = up + left;
        frames.push({
          title:last ? '到达终点，共 28 条路径' : '计算格子 (' + i + ', ' + j + ')',
          note:'从上方来的有 ' + up + ' 条，从左侧来的有 ' + left + ' 条，合计 ' + a[i][j] + ' 条。',
          view:draw({[[i-1,j]]:'done', [[i,j-1]]:'done', [[i,j]]:last ? 'ok' : 'hot'})
        });
      }
    }
    return frames;
  });

  demo('kadane', '最大子段和', () => {
    const frames = [], x = [6,-9,7,-2,9,-5], b = Array(6).fill('');
    let start = 0, best = -Infinity, p, q;
    for (let i = 0; i < x.length; i++) {
      const restart = !i || b[i-1] < 0;
      if (restart) start = i;
      b[i] = (restart ? 0 : b[i-1]) + x[i];
      if (b[i] > best) { best = b[i]; p = start; q = i; }
      const marks = {[[1,i]]:'hot'};
      for (let k = start; k <= i; k++) marks['0,' + k] = 'done';
      frames.push({
        title:'以第 ' + (i+1) + ' 项结尾，和为 ' + b[i],
        note:!i ? '用第一项初始化，b 只记录必须在当前位置结束的最大和。' :
          restart ? '前一段和为 ' + b[i-1] + '，接上它会拉低总和，从 ' + x[i] + ' 重新开始。' :
          '前一段能贡献 ' + b[i-1] + '，接上当前项 ' + x[i] + ' 得到 ' + b[i] + '。',
        view:grid([x,b],marks,['x','b'],[1,2,3,4,5,6]) + row('目前最大',['第 ' + (p+1) + '～' + (q+1) + ' 项','和 ' + best], ['','ok'])
      });
    }
    frames.push({
      title:'取所有结尾中的最大值 ' + best,
      note:'最后一项把和降到 9，最优子段在第 5 项结束，7 − 2 + 9 = 14。',
      view:grid([x,b],{'0,2':'ok','0,3':'ok','0,4':'ok','1,4':'ok'},['x','b'],[1,2,3,4,5,6])
    });
    return frames;
  });

  demo('knapsack-dp', '0-1 背包', () => {
    const names = ['∅','a','b','c','d','e'], w = [0,3,2,4,4,6], v = [0,5,4,4,7,5];
    const m = table(6,11), frames = [], selected = [];
    // Transpose the table to keep all capacities visible on a narrow screen.
    function show(title, note, marks, extra) {
      frames.push({title,note,view:grid(seq(11).map(j => m.map(r => r[j])),marks,seq(11),names) + extra});
    }
    m[0].fill(0);
    show('先看空背包','左侧是容量，表头表示考虑到哪件物品。没有物品时，每一档容量的价值都是 0。',{},
      row('重量 / 价值', names.slice(1).map((name,i) => name + ' ' + w[i+1] + '/' + v[i+1])));
    for (let i = 1; i <= 5; i++) {
      const marks = {};
      for (let j = 0; j <= 10; j++) {
        const skip = m[i-1][j], take = j >= w[i] ? m[i-1][j-w[i]] + v[i] : -1;
        m[i][j] = Math.max(skip,take);
        marks[[j,i]] = take > skip ? 'done' : 'off';
      }
      const j = i === 4 ? 9 : 10, left = j-w[i];
      marks[[j,i-1]] = marks[[left,i-1]] = 'hot';
      marks[[j,i]] = 'ok';
      show('考虑 ' + names[i] + '，重量 ' + w[i] + '，价值 ' + v[i],
        '容量 ' + j + ' 时，不拿得 ' + m[i-1][j] + '，拿则得 ' + m[i-1][left] + ' + ' + v[i] + '，取较大值 ' + m[i][j] + '。', marks,
        row('',['价值提高','比较来源','当前答案'],['done','hot','ok']));
    }
    let j = 10;
    for (let i = 5; i > 0; i--) {
      const take = m[i][j] > m[i-1][j], next = take ? j-w[i] : j;
      if (take) selected.unshift(names[i]);
      show('回溯，' + (take ? '选取 ' : '跳过 ') + names[i],
        take ? '当前价值 ' + m[i][j] + ' 来自 ' + m[i-1][next] + ' + ' + v[i] + '，退回容量 ' + next + '。' :
          '少考虑这件物品也能得到 ' + m[i][j] + '，容量仍是 ' + j + '。',
        {[[j,i]]:'hot', [[next,i-1]]:'done'},row('已选',selected.length ? selected : ['∅']));
      j = next;
    }
    show('最大价值为 ' + m[5][10], '选 a、b、d，总重 3 + 2 + 4 = 9，剩余 1 单位容量。',{'10,5':'ok'},
      row('选择向量',names.slice(1).map(name => selected.includes(name) ? 1 : 0),['ok','ok','','ok','']));
    return frames;
  });

  demo('lcs', '最长公共子序列', () => {
    const x = '∅ABCBDAB', y = '∅BDCABA', a = table(x.length,y.length);
    const frames = [], result = [], path = {};
    function show(title,note,marks) {
      frames.push({title,note,view:grid(a,marks,[...x],[...y]) + row('已还原',result.length ? result : ['∅'])});
    }
    a[0].fill(0);
    a.forEach(r => r[0] = 0);
    show('先填空串','任一前缀为空，公共子序列的长度就为 0。',{});
    for (let i = 1; i < x.length; i++) {
      const marks = {};
      for (let j = 1; j < y.length; j++) {
        const match = x[i] === y[j];
        a[i][j] = match ? a[i-1][j-1]+1 : Math.max(a[i-1][j],a[i][j-1]);
        marks[[i,j]] = match ? 'hot' : 'done';
      }
      show('读入 ' + x[i] + '，前缀为 ' + x.slice(1,i+1),
        '橙色格字符相同，取左上角加 1。蓝色格取上方与左方的较大值，这一行末尾得到 ' + a[i][6] + '。', marks);
    }
    let i = 7, j = 6;
    while (i && j) {
      const match = x[i] === y[j], up = a[i-1][j] >= a[i][j-1];
      if (match) result.unshift(x[i]);
      const head = '回溯 (' + i + ', ' + j + ')';
      const note = match ? '两边都读到 ' + x[i] + '，把它放到答案开头，移向左上角。' :
        x[i] + ' 与 ' + y[j] + ' 不同，上方为 ' + a[i-1][j] + '，左方为 ' + a[i][j-1] + '，向' + (up ? '上' : '左') + '走。';
      path[[i,j]] = match ? 'ok' : 'done';
      if (match || up) i--;
      if (match || !up) j--;
      show(head,note,{...path,[[i,j]]:'hot'});
    }
    show('得到 ' + result.join(''),'只取绿色格对应的字符。它们在两个串中的先后顺序相同，长度为 ' + a[7][6] + '。',path);
    return frames;
  });

  demo('held-karp', '旅行商 · 状态压缩', () => {
    const d = [[0,10,15,20],[5,0,9,10],[6,13,0,12],[8,8,9,0]];
    const masks = [1,2,4,3,5,6,7], bits = masks.map(m => m.toString(2).padStart(3,'0'));
    const dp = table(7,3), paths = table(7,3), frames = [];
    const draw = marks => grid(dp,marks,bits,['停在 2','停在 3','停在 4']);
    masks.forEach((mask,i) => seq(3).forEach(j => {
      if (!(mask & (1 << j))) dp[i][j] = '–';
    }));
    frames.push({title:'从城市 1 出发',note:'三位从右到左分别代表城市 2、3、4。比如 101 表示访问过 2、4，终点不能是 3。', view:draw({'4,1':'off'})});
    masks.forEach((mask,i) => seq(3).forEach(j => {
      if (!(mask & (1 << j))) return;
      const prev = masks.indexOf(mask ^ (1 << j)), marks = {[[i,j]]:'hot'};
      const choices = [];
      if (prev < 0) choices.push({cost:d[0][j+1],path:[1],expr:'直接出发'});
      else seq(3).forEach(k => {
        if (typeof dp[prev][k] !== 'number') return;
        const edge = d[k+1][j+1];
        marks[[prev,k]] = 'done';
        choices.push({cost:dp[prev][k]+edge,path:paths[prev][k],expr:dp[prev][k] + ' + ' + edge});
      });
      const best = choices.reduce((a,b) => a.cost <= b.cost ? a : b);
      dp[i][j] = best.cost;
      paths[i][j] = best.path.concat(j+2);
      frames.push({
        title:bits[i] + '，最后到城市 ' + (j+2),
        note:(prev < 0 ? '从城市 1 直达' : '去掉末站，查 ' + bits[prev] + ' 行，候选费用为 ' + choices.map(c => c.expr).join(' 和 ')) + '，最短距离为 ' + best.cost + '。',
        view:draw(marks) + row('路径',[paths[i][j].join(' → ')])
      });
    }));
    const costs = dp[6].map((v,i) => v+d[i+1][0]), k = costs.indexOf(Math.min(...costs));
    frames.push({
      title:'补上回程，最短总长 ' + costs[k],
      note:'分别从 2、3、4 返回，得到 ' + costs.join('、') + '。从城市 ' + (k+2) + ' 回来最短。',
      view:draw({[[6,k]]:'ok'}) + row('回路',[paths[6][k].concat(1).join(' → ')],['ok'])
    });
    return frames;
  });
})();
