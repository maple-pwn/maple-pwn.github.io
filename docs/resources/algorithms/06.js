(() => {
  const { demo, row, grid, graph } = window.AlgoLab;
  const paint = (keys,color) => Object.fromEntries(keys.map(k => [k,color]));

  demo('change-compare', '兑换硬币', () => {
    const frames = [], coins = [4,3,1], greedy = [], paths = [[]];
    const amounts = [0,1,2,3,4,5,6], count = amounts.map(i => i ? '' : 0);
    const draw = marks => grid([count],marks,['枚数'],amounts);
    let left = 6;
    frames.push({title:'用 1、3、4 凑 6', note:'每种硬币数量不限，先试着每次都取不超过剩余金额的最大面值。',view:row('面值',coins) + row('还差',[left])});
    while (left) {
      const c = coins.find(c => c <= left);
      greedy.push(c);
      left -= c;
      frames.push({title:'贪心取 ' + c, note:'已经取了 ' + greedy.length + ' 枚，' + (left ? '剩下的 ' + left + ' 只能用 1 来补。' : '刚好凑齐 6。'),
        view:row('取到的硬币',greedy,{[greedy.length-1]:'hot'}) + row('还差',[left])});
    }
    for (let i = 1; i <= 6; i++) {
      const choices = coins.filter(c => c <= i), marks = {};
      const pick = choices.reduce((a,b) => count[i-a] <= count[i-b] ? a : b);
      count[i] = count[i-pick]+1;
      paths[i] = paths[i-pick].concat(pick);
      choices.forEach(c => marks[[0,i-c]] = c === pick ? 'done' : 'off');
      marks[[0,i]] = 'hot';
      frames.push({title:'动态规划凑 ' + i,
        note:'最后一枚取 ' + pick + '，金额 ' + (i-pick) + ' 已知最少用 ' + count[i-pick] + ' 枚，合计 ' + count[i] + ' 枚。',
        view:draw(marks) + row('最后一枚 → 总枚数',choices.map(c => c + ' → ' + (count[i-c]+1)),{[choices.indexOf(pick)]:'done'})});
    }
    frames.push({title:'两枚就够了',note:'先拿 4 会多用一枚，两个 3 恰好凑齐 6。',
      view:draw({'0,6':'ok'}) + row('贪心',greedy) + row('动态规划',paths[6],['ok','ok'])});
    return frames;
  });

  const w = [10,20,30,40,50], v = [20,30,65,40,60];
  function fractional(order) {
    const frames = [], taken = w.map(() => 0);
    let left = 100, total = 0;
    function show(title,note,focus) {
      const marks = {};
      taken.forEach((a,i) => {
        if (a) marks[[3,i]] = i === focus ? 'hot' : 'done';
      });
      if (focus !== undefined) marks[[2,focus]] = 'hot';
      frames.push({title,note,view:
        grid([w,v,v.map((val,i) => (val/w[i]).toFixed(2)),taken],marks,['重量','价值','单价','已装重量'],[1,2,3,4,5]) +
        row('',['剩余容量 ' + left, '总价值 ' + total],['',left ? 'done' : 'ok'])});
    }
    show('背包容量 100','按 ' + order.map(i => i+1).join(' → ') + ' 的顺序取，可以只取一部分。');
    for (const i of order) {
      if (!left) break;
      taken[i] = Math.min(left,w[i]);
      const gain = taken[i]*v[i]/w[i];
      left -= taken[i];
      total += gain;
      show('装入物品 ' + (i+1), '取' + (taken[i] === w[i] ? '整件' : '其中的 ' + taken[i] + '/' + w[i]) + '，增加价值 ' + gain + '，' +
        (left ? '还能再装 ' + left + ' 单位重量。' : '装满后总价值为 ' + total + '。'),i);
    }
    return frames;
  }
  demo('fraction-ratio','单价优先',() => fractional([0,1,2,3,4].sort((a,b) => v[b]/w[b]-v[a]/w[a])));
  demo('fraction-value','价值优先',() => fractional([0,1,2,3,4].sort((a,b) => v[b]-v[a])));
  demo('fraction-weight','轻件优先',() => fractional([0,1,2,3,4].sort((a,b) => w[a]-w[b])));

  demo('knapsack-counter', '整件背包反例', () => {
    const frames = [], weights = [3,4,5], values = [4,5,6];
    function show(title,note,picks,blocked) {
      const marks = paint(picks.map(i => [3,i]),'done');
      if (blocked !== undefined) marks[[3,blocked]] = 'bad';
      const total = arr => picks.reduce((sum,i) => sum + arr[i],0);
      frames.push({title,note,view:grid([weights,values,['1.33','1.25','1.20'],weights.map((_,i) => picks.includes(i) ? '✓' : i === blocked ? '×' : '–')],
        marks,['重量','价值','单价','选择'],[1,2,3]) + row('',['剩余容量 ' + (9-total(weights)),'总价值 ' + total(values)],['',picks.includes(2) ? 'ok' : 'done'])});
    }
    show('容量 9，只能整件拿','按单价从高到低，顺序为 1、2、3。',[]);
    show('拿 1 号','单价最高的 1 号占 3 单位容量，得到 4。',[0]);
    show('拿 2 号','2 号再占 4 单位容量，总价值升至 9。',[0,1]);
    show('3 号装不下','3 号重 5，超过剩余的 2，贪心到这里就停了。',[0,1],2);
    show('退回 1 号','暂时放弃单价最高的一件，刚好腾出 3 单位容量。',[1]);
    show('换成 2 号和 3 号','重量 4 + 5 = 9，价值 5 + 6 = 11，比贪心多 2。',[1,2]);
    return frames;
  });

  function mst(prim) {
    const nodes = [['A',0,45],['B',30,0],['C',39,100],['D',76,10],['E',100,87]];
    const edges = [['A','B',1],['C','D',2],['A','C',3],['B','C',4],['B','D',5],['D','E',6],['C','E',7]];
    const frames = [], chosen = [], reached = new Set(['A']), parent = {};
    const find = x => parent[x] ? find(parent[x]) : x;
    const name = i => edges[i][0] + edges[i][1];
    const total = () => chosen.reduce((s,i) => s + edges[i][2],0);
    function show(title,note,marks = {},active = {}) {
      frames.push({title,note,view:
        graph(nodes,edges,{edges:{...paint(chosen,'done'),...marks},nodes:{...paint(prim ? [...reached] : [],'done'),...active}}) +
        row('已选',chosen.map(name).concat('总权 ' + total()),{[chosen.length]:chosen.length === 4 ? 'ok' : 'done'})});
    }
    if (prim) {
      show('从 A 开始','蓝点属于当前树，每轮只比较一端在树内、另一端在树外的边。');
      while (chosen.length < 4) {
        const cut = edges.map((_,i) => i).filter(i => reached.has(edges[i][0]) !== reached.has(edges[i][1]));
        const i = cut[0], [a,b,w] = edges[i], next = reached.has(a) ? b : a;
        show('找最轻的跨割边',cut.map(k => name(k) + ' = ' + edges[k][2]).join('、') + '，选 ' + name(i) + '。',
          {...paint(cut,'hot'),[i]:'ok'});
        reached.add(next);
        chosen.push(i);
        show('接入 ' + next,'沿 ' + name(i) + ' 扩展，增加权重 ' + w + '，树里已有 ' + reached.size + ' 个点。', {[i]:'ok'},{[next]:'ok'});
      }
    } else {
      show('先将边按权重排序','边权从 1 到 7，起初每个点都在独立的集合里。');
      for (const [i,[a,b,w]] of edges.entries()) {
        const u = find(a), v = find(b);
        if (u === v) {
          show('跳过 ' + name(i), a + ' 与 ' + b + ' 已经连通，再加入这条权重为 ' + w + ' 的边会成环。',{[i]:'bad'});
          continue;
        }
        parent[u] = v;
        chosen.push(i);
        show('选取 ' + name(i), '这条边连接两个不同的集合，合并后还剩 ' + (5-chosen.length) + ' 个集合。',{[i]:'hot'},{[a]:'hot',[b]:'hot'});
        if (chosen.length === 4) break;
      }
    }
    show('最小生成树，总权 ' + total(),'5 个点用 4 条边连通，按选取顺序相加为 ' + chosen.map(i => edges[i][2]).join(' + ') + ' = ' + total() + '。',paint(chosen,'ok'));
    return frames;
  }
  demo('kruskal','Kruskal',() => mst(false));
  demo('prim','Prim',() => mst(true));

  demo('huffman','霍夫曼编码',() => {
    const frames = [], nodes = [['a',22,100],['b',47,100],['c',100,66],['d',0,66],['e',71,66]];
    const parents = [['f',34,66],['g',16,33],['h',86,33],['i',50,0]];
    const freq = {a:10,b:15,c:30,d:16,e:29}, edges = [], children = {};
    const queue = Object.keys(freq), compare = (a,b) => freq[a]-freq[b];
    queue.sort(compare);
    const draw = (marks,links) => graph(nodes,edges,{height:270,nodes:marks,edges:links});
    function show(title,note,marks,links) {
      frames.push({title,note,view:draw(marks,links) + row('队列',queue.map(k => k + ' ' + freq[k] + '%'))});
    }
    show('按频率从小到大排','每次弹出队首的两棵树，左边标 0，右边标 1。',{a:'hot',b:'hot'});
    for (const node of parents) {
      const [p] = node, [a,b] = queue.splice(0,2);
      nodes.push(node);
      children[p] = [a,b];
      edges.push([p,a,0],[p,b,1]);
      freq[p] = freq[a]+freq[b];
      queue.push(p);
      queue.sort(compare);
      show('合并 ' + a + ' 和 ' + b, freq[a] + '% + ' + freq[b] + '% = ' + freq[p] + '%，' +
        (queue.length > 1 ? '把新节点 ' + p + ' 按频率放回。' : '只剩根节点 ' + p + '。'),
        {[a]:'hot',[b]:'hot',[p]:'ok'},{[edges.length-2]:'done',[edges.length-1]:'done'});
    }
    const codes = {};
    function walk(k,bits) {
      if (children[k]) children[k].forEach((c,i) => walk(c,bits+i));
      else codes[k] = bits;
    }
    walk('i','');
    const chars = Object.keys(codes).sort();
    const mean = chars.reduce((s,c) => s + freq[c]*codes[c].length,0)/100;
    frames.push({title:'平均每个字符 ' + mean + ' 位',note:'从根走到叶子，依次读出边上的数字，得到每个字符的编码。',
      view:draw(paint(chars,'done')) + row('编码',chars.map(c => c + ' ' + codes[c]))});
    const bits = '01101000';
    let pos = 0, decoded = '';
    while (pos < bits.length) {
      let k = 'i';
      const links = {}, start = pos;
      while (children[k]) {
        const next = children[k][Number(bits[pos++])];
        links[edges.findIndex(e => e[0] === k && e[1] === next)] = 'done';
        k = next;
      }
      decoded += k;
      frames.push({title:'解码 ' + bits.slice(start,pos) + ' → ' + k,
        note:pos === bits.length ? '最后两位 00 落在 d，整串译为 ' + decoded + '。' : '到达叶子 ' + k + '，下一位重新从根节点出发。',
        view:draw({[k]:'ok'},links) + row('输入',[...bits],[...bits].map((_,i) => i < start ? 'off' : i < pos ? 'hot' : '')) + row('输出',[...decoded])});
    }
    return frames;
  });
})();
