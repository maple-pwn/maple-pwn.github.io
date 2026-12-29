(() => {
  const {demo, row, grid, graph} = window.AlgoLab;
  const paint = (keys, color) => Object.fromEntries(keys.map(k => [k,color]));
  const active = (key,color='hot') => key == null ? {} : {[key]:color};
  const show = n => n === Infinity ? '∞' : n;
  const arrow = path => path.join('→');
  const plus = x => x < 0 ? ' + (' + x + ')' : ' + ' + x;
  const dfsNodes = [['a',50,50],['b',100,0],['d',0,0],['c',0,100],['e',100,100]];
  const dfsEdges = ['ab','bd','da','ac','ca','cd','ce','eb','ae'].map(s=>[...s]);

  function walk(classify) {
    const frames = [], pre = {}, post = {}, stack = [], marks = {}, names = [...'abcde'];
    const snap = (title, note, i, kind) => {
      const marksNow = {...marks};
      if(i != null) marksNow[i] = 'hot';
      frames.push({title, note, view:
        graph(dfsNodes, dfsEdges, {directed:true, edges:marksNow,
          nodes:{...paint(stack,'done'), ...paint(Object.keys(post),'ok'), ...active(stack.at(-1))}}) +
        grid([names.map(v=>pre[v]||'·'),names.map(v=>post[v]||'·')],{},['先序','后序'],names) +
        (classify ? row('边的类型',['树边','回边','横跨边','前向边'],kind == null ? {} : {[kind]:'hot'})
          : row('递归栈', stack.length ? stack : ['空'],{[stack.length-1]:'hot'}))});
    };
    function visit(u, edge) {
      pre[u] = Object.keys(pre).length+1;
      stack.push(u);
      if(!classify) snap('进入 '+u,'首次访问 '+u+'，记先序号 '+pre[u]+'，再按字母顺序检查出边。',edge);
      dfsEdges.forEach(([from,v],i)=>{
        if(from !== u) return;
        const kind = !pre[v] ? 0 : !post[v] ? 1 : pre[v]<pre[u] ? 2 : 3;
        const text = [v+' 尚未被访问，沿这条边进入新的子树。',v+' 还在递归栈中，是 '+u+' 的祖先。',
          v+' 已退出递归，且先于 '+u+' 被访问，两者分属不同分支。',v+' 在 '+u+' 之后进入，已经退出，是 '+u+' 的后裔。'];
        if(classify) snap(arrow([u,v])+' 是'+['树边','回边','横跨边','前向边'][kind], text[kind],i,kind);
        marks[i] = ['done','bad','off','ok'][kind];
        if(!kind) visit(v,i);
      });
      post[u] = Object.keys(post).length+1;
      stack.pop();
      if(!classify) snap('退出 '+u,'所有出边已处理，记后序号 '+post[u]+(stack.length?'，回到 '+stack.at(-1)+'。':'，递归结束。'));
    }
    snap('从 a 出发','顶点第一次入栈时记先序号，退出时单独按完成次序编号。');
    visit('a');
    snap(classify?'九条边归类完毕':'先序与后序',classify?'蓝色为 4 条树边，红色为 2 条回边，灰色为 2 条横跨边，绿色为 1 条前向边。':'先访问 a、b、d、c、e，退出的顺序为 d、b、e、c、a。');
    return frames;
  }
  demo('dfs','深度优先搜索',()=>walk(false));
  demo('dfs-classify','DFS 四类边',()=>walk(true));

  demo('dfs-cut','寻找关节点',()=>{
    const nodes = [['a',56,0],['b',26,0],['c',0,25],['d',0,75],['e',26,100],['f',26,50],
      ['g',43,37],['h',72,37],['i',72,70],['j',100,70],['k',86,100]];
    const edges = ['ab','bc','cd','de','ef','fb','bg','gh','ha','hi','ij','jk','ki'].map(s=>[...s]);
    const frames=[], first={}, low={}, cuts=new Set(), marks={};
    const snap = (title,note,u,i) => frames.push({title,note,view:
      graph(nodes,edges,{height:298,edges:{...marks,...active(i)},nodes:{
        ...paint(Object.keys(first),'done'), ...active(u), ...paint([...cuts],'ok')}}) +
      row('当前记录',u ? [u,'α = '+first[u],'β = '+low[u]] : ['关节点',...[...cuts].sort()],{0:u?'hot':''})});
    function dfs(u,parent) {
      first[u] = low[u] = Object.keys(first).length+1;
      let children=0;
      snap('首次访问 '+u,'按访问次序给 '+u+' 编号，先把 α 和 β 都设为 '+first[u]+'。',u);
      edges.forEach(([a,b],i)=>{
        const v=a===u?b:b===u?a:null;
        if(!v || v===parent) return;
        if(first[v]){
          if(first[v]<first[u]){
            low[u]=Math.min(low[u],first[v]);
            marks[i]='bad';
            snap('回边 '+u+'—'+v,'可直接回到祖先 '+v+'，把 '+u+' 的 β 降到 '+low[u]+'。',u,i);
          }
          return;
        }
        marks[i]='done';
        children++;
        dfs(v,u);
        low[u]=Math.min(low[u],low[v]);
        const cut = parent ? low[v]>=first[u] : children>=2;
        if(cut) cuts.add(u);
        const test = parent ? v+'.β = '+low[v]+(cut?' ≥ ':' < ')+u+'.α = '+first[u] : '根 a 只有一个 DFS 树孩子';
        snap(v+' 返回 '+u,test+(cut?'，删掉 '+u+' 会断开这棵子树。':cuts.has(u)?'，但左子树已确认 b 是关节点。':'，这次返回未发现新的关节点。'),u,i);
      });
    }
    dfs('a');
    snap('关节点 b、h、i','绿色顶点中任意一个被移除，剩余图都会分裂成多个连通分量。');
    return frames;
  });

  function topo(cyclic){
    const frames=[], nodes=[['a',0,50],['b',34,0],['c',34,100],['d',66,50],['e',100,50]];
    const edges=['ab','ac','bd','cd','de',...(cyclic?['da']:[])].map(s=>[...s]);
    const stack=[], order=[], marks={};
    const snap = (title,note,i)=>frames.push({title,note,view:graph(nodes,edges,{directed:true,
      nodes:{...paint(order,'ok'),...paint(stack,'done'),...active(stack.at(-1))},edges:{...marks,...active(i,'bad')}})+
      row('递归栈',stack.length?stack:['空'])+row('逆后序',order.length?order:['空'],{0:'ok'})});
    function visit(u){
      stack.push(u);
      snap('进入 '+u,'在 '+u+' 的所有后继完成之前，先保留它在递归栈中的位置。');
      for(const [i,[from,v]] of edges.entries()){
        if(from!==u) continue;
        if(stack.includes(v)){
          snap('发现回边 '+u+'→'+v,'沿栈中的路径和回边得到环 '+arrow([...stack.slice(stack.indexOf(v)),v])+'，不存在拓扑序。',i);
          return false;
        }
        marks[i]='done';
        if(!order.includes(v)&&!visit(v)) return false;
      }
      order.unshift(stack.pop());
      snap('完成 '+u,'把 '+u+' 插入已完成序列的最前面，确保它排在所有后继之前。');
      return true;
    }
    if(visit('a')) snap('得到拓扑序','沿 '+arrow(order)+' 逐个处理，每条边的起点都在终点之前。');
    return frames;
  }
  demo('topo-sort','拓扑排序',()=>topo(false));
  demo('directed-cycle','有向环检测',()=>topo(true));

  function breadth(count){
    const nodes=count?[['s',0,50],['a',50,0],['b',50,100],['t',100,50]]:
      [['s',0,50],['a',33,0],['b',33,100],['c',66,0],['d',66,100],['t',100,50]];
    const edges=(count?['sa','sb','at','bt']:['sa','sb','ac','ad','bd','ct','dt']).map(s=>[...s]);
    const frames=[], queue=['s'], order=[], dist={s:0}, ways={s:1}, marks={};
    const snap=(title,note,u,i)=>frames.push({title,note,view:
      graph(nodes,edges,{directed:true,labels:dist,nodes:{...paint(queue,'done'),...paint(order,'ok'),...active(u)},edges:{...marks,...active(i)}})+
      row('队列',queue.length?queue:['空'],{0:'done'})+
      (count ? row('最短路径条数',nodes.map(([v])=>v+' × '+(ways[v]||0)),{3:'ok'}) : row('出队顺序',order.length?order:['—']))});
    snap('源点 s 入队','顶点下方标注到 s 的最短跳数，s 到自己为 0 跳。');
    while(queue.length){
      const u=queue.shift();
      order.push(u);
      snap(u+' 出队',u==='t'?'终点没有出边，本次不再产生新顶点。':'当前层为 '+dist[u]+'，新发现的顶点将进入第 '+(dist[u]+1)+' 层。',u);
      edges.forEach(([from,v],i)=>{
        if(from!==u) return;
        if(dist[v]==null){
          dist[v]=dist[u]+1;
          ways[v]=ways[u];
          queue.push(v);
          marks[i]='done';
          snap('发现 '+v,arrow([u,v])+' 首次到达 '+v+'，记 '+dist[v]+' 跳并加入队尾。',u,i);
        }else if(count && dist[v]===dist[u]+1){
          ways[v]+=ways[u];
          marks[i]='done';
          snap('同样长的另一条路','经 '+u+' 仍需 '+dist[v]+' 跳，路径条数增加 '+ways[u]+'，无需重复入队。',u,i);
        }
      });
    }
    snap('队列清空',count?'s→a→t 和 s→b→t 都只走 2 跳，共 2 条最短路。':'按层依次访问 s、{a,b}、{c,d}、t，最少走 3 跳能到 t。');
    return frames;
  }
  demo('bfs','广度优先搜索',()=>breadth(false));
  demo('bfs-count','最短路计数',()=>breadth(true));


  function relax(mode){
    const nodes = [[1,0,50],[2,100,0],[3,100,100]];
    const edges = [[3,2,-4],[1,2,2],[1,3,3]];
    if(mode==='cycle') edges.push([2,3,1]);
    const dist = [null,0,Infinity,Infinity], queue=[1], frames=[];
    const snap = (title,note,i,u) => frames.push({title,note,view:
      graph(nodes,edges,{directed:true,edges:active(i),nodes:active(u)}) +
      row('当前距离',[1,2,3].map(j=>'d'+j+' = '+show(dist[j])),{[u-1]:'hot'})+
      (mode==='queue'?row('队列',queue.length?queue:['空'],{0:'done'}):'')});
    snap('从顶点 1 出发','直达 2 的代价为 2，但经 3 还有一条权值为 −4 的边通向 2。');
    function scan(i,round){
      const [u,v,w] = edges[i], prev=dist[v], next=dist[u]+w;
      if(next < prev){
        dist[v]=next;
        const add = mode==='queue' && !queue.includes(v);
        if(add) queue.push(v);
        snap(round+'松弛 '+u+'→'+v,show(dist[u])+plus(w)+' = '+next+' < '+show(prev)+'，更新 d'+v+(add?' 并把 '+v+' 放入队尾。':'。'),i,v);
      }else snap(round+'检查 '+u+'→'+v,dist[u]===Infinity?'起点 '+u+' 还不可达，本轮先跳过。':
        dist[u]+plus(w)+' ≥ '+show(prev)+'，保留 d'+v+'。',i,v);
    }
    if(mode==='queue'){
      while(queue.length){
        const u=queue.shift();
        snap('顶点 '+u+' 出队',u===2?'顶点 2 没有出边，接着检查队列。':'只检查顶点 '+u+' 的出边。',null,u);
        edges.forEach(([a],i)=>{if(a===u) scan(i,'');});
      }
    }else{
      for(let r=1;r<=2;r++) edges.forEach((_,i)=>scan(i,'第 '+r+' 轮 · '));
      const i = edges.findIndex(([u,v,w])=>dist[u]+w<dist[v]);
      if(i!==-1){
        snap('第三轮仍能松弛','3→2 还能把距离降到 '+(dist[3]-4)+'，每绕 2→3→2 一圈就少 3，没有有限最短路。',i,2);
        return frames;
      }
    }
    snap(mode==='queue'?'队列清空':'第三轮检查通过','1→3→2 的代价为 3 − 4 = −1，所有边都无法再缩短距离。');
    return frames;
  }
  demo('bellman-ford','Bellman-Ford',()=>relax('all'));
  demo('negative-cycle','检测负环',()=>relax('cycle'));
  demo('spfa','SPFA 队列松弛',()=>relax('queue'));

  demo('difference-system','差分约束',()=>{
    const edges=[[1,2,-2],[3,1,-1],[3,2,4],[2,4,5],[4,3,2],[3,4,-2],[4,5,3],[3,5,-3]];
    const nodes=[[1,0,0],[2,60,0],[3,0,100],[4,60,100],[5,100,50]];
    const frames=[], x=Array(6).fill(0);
    const snap=(title,note,i,v)=>frames.push({title,note,view:
      graph(nodes,edges,{directed:true,edges:active(i),nodes:active(v)})+
      row('变量取值',[1,2,3,4,5].map(j=>'x'+j+' = '+x[j]),{[v-1]:'hot'})});
    snap('虚拟源点连向所有顶点','五条虚拟边的权值都是 0，先把每个变量初始化为 0。');
    for(let r=1;r<=5;r++){
      let change=false;
      edges.forEach(([u,v,w],i)=>{
        if(x[u]+w>=x[v]) return;
        const prev=x[v];
        x[v]=x[u]+w;
        change=true;
        snap('第 '+r+' 轮 · '+u+'→'+v,'要满足 x'+v+' − x'+u+' ≤ '+w+'，将 x'+v+' 从 '+prev+' 降为 '+x[v]+'。',i,v);
      });
      if(!change) break;
    }
    snap('八条约束全部满足','再扫一轮没有改变，得到可行解 ('+x.slice(1).join(', ')+')。');
    return frames;
  });

  const ids=[1,2,3,4];
  const matrix=(m,marks)=>grid(m.map(r=>r.map(show)),marks,ids,ids);
  demo('floyd','Floyd-Warshall',()=>{
    const I=Infinity;
    const d=[[0,4,8,6],[I,0,3,I],[7,I,0,9],[5,I,3,0]];
    const frames=[{title:'初始矩阵 D₀',note:'行是起点，列是终点，∞ 表示没有直达边。',view:matrix(d)}];
    for(let k=0;k<4;k++){
      const marks={};
      for(let i=0;i<4;i++) marks[i+','+k]=marks[k+','+i]='done';
      frames.push({title:'允许经顶点 '+(k+1)+' 中转',note:'取蓝色列的入程与蓝色行的出程相加，和原距离比较。',view:matrix(d,marks)});
      for(let i=0;i<4;i++) for(let j=0;j<4;j++){
        const old=d[i][j], sum=d[i][k]+d[k][j];
        if(old<=sum) continue;
        d[i][j]=sum;
        frames.push({title:arrow([i+1,k+1,j+1]),note:d[i][k]+' + '+d[k][j]+' = '+sum+' < '+show(old)+'，更新第 '+(i+1)+' 行第 '+(j+1)+' 列。',
          view:matrix(d,{[i+','+k]:'done',[k+','+j]:'done',[i+','+j]:'ok'})});
      }
    }
    frames.push({title:'最终矩阵 D₄',note:'经过顶点 4 没有新的改进，所有起点到终点的最短距离都已确定。',view:matrix(d)});
    return frames;
  });

  demo('johnson','Johnson 重赋权',()=>{
    const nodes=[[1,0,0],[3,100,0],[2,100,100],[4,0,100]];
    const edges=[[1,3,1],[3,2,-2],[2,4,2],[4,1,3],[1,2,5]];
    const h=[0,0,0,0,0], frames=[];
    const snap=(title,note,e,i)=>frames.push({title,note,view:
      graph(nodes,e,{directed:true,edges:active(i)})+row('势函数',ids.map(j=>'h'+j+' = '+h[j]))});
    snap('建立虚拟源点','从虚拟源点向四个顶点各连一条权为 0 的边，用 Bellman-Ford 求势函数。',edges);
    for(let r=0;r<4;r++){
      for(const [i,[u,v,w]] of edges.entries()){
        if(h[v]<=h[u]+w) continue;
        h[v]=h[u]+w;
        snap('更新 h'+v,'沿 '+u+'→'+v+' 松弛，h'+v+' 降为 '+h[v]+'。',edges,i);
      }
    }
    const changed=edges.map(([u,v,w])=>[u,v,w+h[u]-h[v]]);
    snap('所有新边权都非负','边 3→2 重赋权后为 −2 + 0 − (−2) = 0，可以逐点运行 Dijkstra。',changed,1);
    const result = ids.map(()=>ids.map(()=>'·'));
    for(const s of ids){
      const dist=Array(5).fill(Infinity), done=new Set();
      dist[s]=0;
      while(done.size<4){
        const u=ids.filter(x=>!done.has(x)).sort((a,b)=>dist[a]-dist[b])[0];
        done.add(u);
        for(const [from,v,w] of changed) if(from===u) dist[v]=Math.min(dist[v],dist[u]+w);
      }
      result[s-1]=ids.map(t=>dist[t]-h[s]+h[t]);
      frames.push({title:'还原起点 '+s+' 的距离',note:'逐列减去 h'+s+'，再加上终点的势函数，得到原图中第 '+s+' 行的距离。',
        view:row('重赋权后的距离',dist.slice(1))+matrix(result,paint(ids.map(t=>[s-1,t-1]),'ok'))});
    }
    frames.push({title:'还原全部最短距离',note:'原图中 1→3→2 的代价为 −1，比直达的 5 更小。',view:matrix(result,{'0,1':'ok'})});
    return frames;
  });
})();

// 图 7-4. A frame settles a vertex and records all successful relaxations.
(() => {
  const {demo,graph,row}=window.AlgoLab;
  demo('dijkstra','Dijkstra 单源最短路',()=>{
    const nodes=[[0,0,50],[1,27,0],[2,27,100],[3,73,0],[4,73,100],[5,100,50]];
    const edges=[[0,1,9],[0,2,1],[2,1,3],[1,3,4],[2,4,4],[3,2,2],[3,4,5],[4,3,2],[3,5,8],[4,5,2]];
    const frames=[], settled=[], d=nodes.map(([v])=>v?Infinity:0), prev=[];
    function record(u,title,note,emphasis={}) {
      const marks={},labels={},tree={};
      for(const [v] of nodes) {
        labels[v]='距离 '+(isFinite(d[v])?d[v]:'∞');
        if(v===u) marks[v]='hot';
        else if(settled.includes(v)) marks[v]='done';
      }
      edges.forEach(([a,b],i)=>{if(prev[b]===a && settled.includes(b)) tree[i]='done';});
      const order=nodes.map((_,i)=>settled[i]??'·');
      frames.push({title,note,view:graph(nodes,edges,{directed:true,dijkstra:true,focus:u,
        nodes:marks,labels,edges:{...tree,...emphasis}})+
        row('确定顺序',order,order.map(v=>v==='·'?'off':v===u?'hot':'done'))});
    }
    record(0,'从顶点 0 出发','圆外的数字是从 0 出发的当前最短距离。除了起点，其余顶点的距离暂记为 ∞。');
    const notes=[
      '0 到 1 和 2 的边权分别是 9 和 1。下一轮先处理距离更小的 2。',
      '经过 2 到 1 只要 1 + 3 = 4，比直达的 9 短。到 4 的距离也更新为 5。',
      '沿 1 → 3 得到 4 + 4 = 8。此时 4 的距离只有 5，先确定 4。',
      '经 4 到 3 把距离从 8 改成 7。到 5 也是 7，平局时先取编号较小的 3。',
      '走 3 → 5 的总长为 7 + 8 = 15，无法改进已有的 7。红色虚线表示这次尝试。',
      '从 5 沿前驱回溯，得到最短路 0 → 2 → 4 → 5，总长度为 1 + 4 + 2 = 7。'
    ];
    while(settled.length<nodes.length) {
      const u=nodes.map(([v])=>v).filter(v=>!settled.includes(v)).sort((a,b)=>d[a]-d[b]||a-b)[0];
      settled.push(u);
      const changed={};
      edges.forEach(([a,b,w],i)=>{
        if(a!==u||settled.includes(b)) return;
        if(d[a]+w<d[b]) {
          d[b]=d[a]+w;
          prev[b]=a;
          changed[i]='hot';
        } else changed[i]='bad';
      });
      const last=settled.length===nodes.length;
      record(last?null:u,'第 '+settled.length+' 轮 · 确定顶点 '+u+'，距离 '+d[u],notes[settled.length-1],changed);
    }
    return frames;
  });
})();
