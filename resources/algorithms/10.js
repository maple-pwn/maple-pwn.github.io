(() => {
  const { demo, row, grid, svg } = window.AlgoLab;
  const paint = (ids,color) => Object.fromEntries(ids.map(i => [i,color]));

  demo('ranking-inversions','归并计数',() => {
    const frames = [], ranks = [2,4,1,3,5], pairs = [];
    frames.push({title:'比较两次排名',note:'按第一次的顺序读第二次的名次，要数出所有左边比右边大的数对。',
      view:grid([ranks],{},['名次'],[1,2,3,4,5])});
    function merge(a) {
      if (a.length === 1) return a;
      const mid = Math.ceil(a.length/2);
      const left = a.slice(0,mid), right = a.slice(mid);
      frames.push({title:'从中间分成两段',note:'先分别处理左边 ' + left.length + ' 项和右边 ' + right.length + ' 项，最后再数跨段的逆序对。',
        view:row('待排序',a,a.map((v,i) => i < mid ? 'done' : 'hot')) + row('左段',left) + row('右段',right)});
      const l = merge(left), r = merge(right), out = [];
      let i = 0, j = 0;
      function show(title,note,marks = {}) {
        const pad = arr => arr.concat(Array(Math.max(l.length,r.length)-arr.length).fill(''));
        frames.push({title,note,view:grid([pad(l),pad(r)],marks,['左','右']) +
          row('归并结果',out,{[out.length-1]:'hot'}) + row('累计 ' + pairs.length + ' 对',pairs)});
      }
      while (i < l.length && j < r.length) {
        const marks = {};
        for (let k = 0; k < i; k++) marks[[0,k]] = 'off';
        for (let k = 0; k < j; k++) marks[[1,k]] = 'off';
        if (l[i] <= r[j]) {
          marks[[0,i]] = 'hot';
          marks[[1,j]] = 'done';
          out.push(l[i]);
          show('输出左侧的 ' + l[i],l[i] + ' 小于 ' + r[j] + '，也小于右段余下的数，本轮不增加逆序对。',marks);
          i++;
        } else {
          marks[[1,j]] = 'hot';
          for (let k = i; k < l.length; k++) {
            pairs.push('(' + l[k] + ', ' + r[j] + ')');
            marks[[0,k]] = 'done';
          }
          out.push(r[j]);
          show('输出右侧的 ' + r[j],r[j] + ' 比左段剩下的 ' + l.slice(i).join('、') + ' 都小，一次增加 ' + (l.length-i) + ' 对。',marks);
          j++;
        }
      }
      const tail = l.slice(i).concat(r.slice(j));
      out.push(...tail);
      show('补上剩余元素','一侧已经取空，直接追加 ' + tail.join('、') + '，计数保持不变。');
      return out;
    }
    const sorted = merge(ranks);
    frames.push({title:'共有 ' + pairs.length + ' 对选手交换了先后顺序',note:'左半段内有 2 对，右半段内没有，最后一次归并再发现 (4, 3)。',
      view:row('原序列',ranks) + row('排序后',sorted) + row('逆序对',pairs,['ok','ok','ok'])});
    return frames;
  });

  const events = [['A',0,2,2],['B',1,4,8],['C',2,5,2],['D',4,6,6],['E',5,7,3]];
  const names = events.map(e => e[0]);
  function timeline(colors = {}, cursor) {
    const x = t => 33+t*34;
    function label(cx,cy,value,color = 'muted') {
      return '<text x="' + cx + '" y="' + cy + '" text-anchor="middle" font-size="15" font-weight="600" fill="var(--al-' + color + ')">' + value + '</text>';
    }
    let body = label(300,17,'收益');
    for (let t = 0; t <= 7; t++) {
      const highlight = t === cursor;
      body += label(x(t),17,t,highlight ? 'hot' : 'muted');
      body += '<path d="M' + x(t) + ' 25 V189" stroke="var(--al-' + (highlight ? 'hot' : 'line') +
        ')" stroke-width="' + (highlight ? 2 : 1) + '" stroke-dasharray="4 3"/>';
    }
    events.forEach(([id,start,end,value],i) => {
      const y = 28+i*33, color = colors[i] || 'muted';
      body += label(13,y+17,id,color) + label(300,y+17,value,color);
      body += '<rect x="' + x(start) + '" y="' + y + '" width="' + (end-start)*34 +
        '" height="23" rx="4" stroke="var(--al-' + color + ')" fill="var(--al-' + color + ')" fill-opacity="' + (colors[i] ? 0.18 : 0.06) + '"/>';
      body += label((x(start)+x(end))/2,y+17,'[' + start + ', ' + end + ')',color);
    });
    return svg(322,193,body);
  }
  demo('interval-greedy','最多场次',() => {
    const frames = [], chosen = [];
    let free = 0;
    frames.push({title:'按结束时间排序',note:'只有一间教室，上一场结束时就能开始下一场。先找最早结束的活动。',view:timeline()});
    events.forEach(([name,start,end],i) => {
      const accept = start >= free;
      const note = '活动 ' + name + ' 从 ' + start + ' 开始，' + (accept ? '教室从 ' + free + ' 起空闲，可以排入。' : '上一场到 ' + free + ' 才结束，时间重叠。');
      if (accept) { chosen.push(i); free = end; }
      frames.push({title:(accept ? '选入 ' : '跳过 ') + name,note,
        view:timeline({...paint(chosen,'done'),[i]:accept ? 'ok' : 'bad'},free) + row('已排',chosen.map(k => names[k]))});
    });
    frames.push({title:'最多能排 ' + chosen.length + ' 场',note:'A、C、E 首尾相接，收益为 2 + 2 + 3 = 7。换一个目标，再看怎样让收益最高。',
      view:timeline(paint(chosen,'ok')) + row('场次优先',['3 场','收益 7'])});
    return frames;
  });

  demo('interval-weighted','最高收益',() => {
    const frames = [], p = ['–'], f = [0], chosen = [];
    const table = marks => grid([p,f].map(r => r.concat(Array(6-r.length).fill(''))),marks,['p','F'],['空',...names]);
    frames.push({title:'改为比较收益',note:'F 记录前几场的最高收益。选当前活动时，先找它前面最后一场结束时间不晚于它开始时间的活动。',
      view:timeline() + table({'1,0':'done'})});
    events.forEach(([name,start,end,reward],i) => {
      let lo = 0, hi = i;
      while (lo < hi) {
        const mid = (lo+hi) >> 1;
        if (events[mid][2] <= start) lo = mid+1;
        else hi = mid;
      }
      p.push(lo);
      const take = f[lo]+reward, skip = f[i];
      f.push(Math.max(take,skip));
      const colors = events.map((_,k) => k < lo ? 'done' : k < i ? 'bad' : k === i ? 'hot' : '');
      frames.push({title:'考虑 ' + name + '，p = ' + lo,
        note:(lo ? '可接在前 ' + lo + ' 场的最优安排后。' : '前面没有兼容的活动。') +
          '选它得 ' + f[lo] + ' + ' + reward + ' = ' + take + '，跳过得 ' + skip + '，取 ' + f[i+1] + '。',
        view:timeline(colors,start) + table({[[0,i+1]]:'hot',[[1,lo]]:'done',[[1,i+1]]:'ok'})});
    });
    let k = events.length;
    while (k) {
      const take = f[k] > f[k-1], next = take ? p[k] : k-1;
      if (take) chosen.unshift(k-1);
      frames.push({title:'回溯，' + (take ? '选择 ' : '跳过 ') + names[k-1],
        note:take ? '选它使最优值从 ' + f[k-1] + ' 提高到 ' + f[k] + '，沿 p 回到第 ' + next + ' 项。' :
          '前 ' + next + ' 场已经能取得 ' + f[k] + '，可以跳过当前活动。',
        view:timeline({...paint(chosen,'ok'),[k-1]:take ? 'ok' : 'bad'}) + table({[[1,k]]:'hot',[[1,next]]:'done'})});
      k = next;
    }
    frames.push({title:'最高收益为 ' + f[events.length],note:'B 和 D 在时刻 4 交接，收益 8 + 6 = 14。比安排 A、C、E 少一场，收益多 7。',
      view:timeline(paint(chosen,'ok')) + row('收益优先',['2 场','收益 14'])});
    return frames;
  });

  demo('volunteer-assignment','志愿者指派',() => {
    const costs = [[1,2,4],[1,3,2],[2,1,3]], names = ['A','B','C'], sites = ['甲','乙','丙'];
    const frames = [], picks = {};
    function show(title,note,values,marks = {}) {
      frames.push({title,note,view:grid(values,marks,names,sites)});
    }
    show('读出每人的最短步数','从三个人各自的起点分别做 BFS，每人选一列，站点不能重复。',costs);
    const reduced = costs.map(r => r.map(v => v-Math.min(...r)));
    show('每行减去最小值','三行的最小值都是 1。任何方案都要在每行选一个数，所以至少需要 3 步。',reduced,{'0,0':'hot','1,0':'hot','2,1':'hot'});
    const matrix = reduced.map(r => r.map((v,j) => v-Math.min(...reduced.map(a => a[j]))));
    show('丙列再减 1','丙列的最小值为 1，总步数下界升到 4。现在要找三个互不同行、互不同列的零。',matrix,{'0,0':'done','1,0':'done','1,2':'hot','2,1':'done'});
    for (const [i,j,why] of [[0,0,'A 行只有甲列是零'],[1,2,'甲已分给 A，B 只剩丙列可选'],[2,1,'最后 C 行的零正好在乙列']]) {
      picks[[i,j]] = 'ok';
      show('选 ' + names[i] + ' → ' + sites[j],why + '。',matrix,picks);
    }
    show('回原表验算','A、B、C 分别走 1、2、1 步，合计 4 步，达到行列归约给出的下界。',costs,picks);
    for (const limit of [2,1]) {
      const marks = {};
      const allowed = costs.map((r,i) => r.map((v,j) => {
        marks[[i,j]] = v > limit ? 'off' : limit === 2 ? picks[[i,j]] : j === 0 ? 'bad' : 'done';
        return v > limit ? '×' : v;
      }));
      show('每人至多走 ' + limit + ' 步',limit === 2 ? '删去超过 2 步的选项，刚才的三对都保留下来，可以安排。' :
        '若再收紧到 1 步，A 和 B 都只能去甲，同一个站点不能分给两人，因此无解。',allowed,marks);
    }
    return frames;
  });
})();
