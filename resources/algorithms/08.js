(() => {
  const {demo, row, grid, graph} = window.AlgoLab;
  const paint=(items,color)=>Object.fromEntries(items.map(x=>[x,color]));
  const sum=a=>a.reduce((s,x)=>s+x,0);
  const set=a=>a.length?'{'+a.join(',')+'}':'∅';
  const arrow=a=>a.join('→');
  const nums=n=>Array.from({length:n},(_,i)=>i+1);

  demo('subset-sum','子集和',()=>{
    const frames=[], values=nums(6), found=[];
    function snap(title,note,path,fail){
      const marks=values.map(n=>path.includes(n)?'done':n===fail?'bad':'');
      frames.push({title,note,view:row('候选数字',values,marks)+row('解向量',values.map(n=>+path.includes(n)),marks)+
        row('当前和',[sum(path),'目标 6'],{0:sum(path)===6?'ok':'hot'})+row('已找到',found.length?found:['—'])});
    }
    function visit(path,start){
      const s=sum(path);
      if(s===6){
        found.push(set(path));
        snap('记录 '+set(path),'元素都是正数，再加入任何数都会超过 6，回溯到上一层。',path);
        return;
      }
      snap(path.length?'选入 '+path.at(-1):'目标和为 6','当前还差 '+(6-s)+'，只试比已选元素大的数字，避免重复。',path);
      for(let v=start;v<=6;v++){
        if(s+v>6){
          snap('跳过 '+v+' 及后续数字',s+' + '+v+' > 6，当前分支没有可行的后续选择。',path,v);
          break;
        }
        visit([...path,v],v+1);
      }
    }
    visit([],1);
    snap('共找到 '+found.length+' 个子集','每一位表示对应的数字是否选入，四个子集的和都为 6。',[]);
    return frames;
  });

  demo('graph-color','图的三着色',()=>{
    const frames=[], nodes=[['a',0,50],['b',50,0],['c',50,100],['d',100,50]];
    const edges=['ab','ac','bc','bd','cd'].map(s=>[...s]);
    const names=['红','白','蓝'], colors=['bad','','done'], chosen={};
    function snap(title,note,i){
      frames.push({title,note,view:graph(nodes,edges,{edges:i==null?{}:{[i]:'hot'},
        nodes:Object.fromEntries(nodes.map(([u])=>[u,colors[chosen[u]]??'off']))})+
        row('着色',nodes.map(([u])=>u+' · '+(names[chosen[u]]||'待选')))});
    }
    snap('按 a、b、c、d 着色','灰色表示还未着色，按红、白、蓝的次序尝试每个顶点。');
    for(const [u] of nodes){
      for(let c=0;c<3;c++){
        chosen[u]=c;
        const i=edges.findIndex(([a,b])=>b===u&&chosen[a]===c);
        if(i<0){
          snap(u+' 选'+names[c]+'色','相邻的已着色顶点都没有用这个颜色，保留当前选择。');
          break;
        }
        snap(u+' 试'+names[c]+'色',u+' 与相邻的 '+edges[i][0]+' 同色，剪去这一分支。',i);
      }
    }
    snap('找到第一组合法解','a 和 d 之间没有边，可以同时用红色。');
    return frames;
  });

  demo('knight-tour','骑士巡游',()=>{
    const frames=[], n=5, board=nums(n).map(()=>Array(n).fill('·'));
    const moves=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    const open=(x,y)=>moves.map(([a,b])=>[x+a,y+b]).filter(([r,c])=>board[r]?.[c]==='·');
    const path=[];
    let deadEnd=[];
    function visit(x,y){
      board[x][y]=path.length+1;
      path.push([x,y]);
      if(path.length===n*n) return true;
      const options=open(x,y);
      if(!options.length) deadEnd=path.slice();
      for(const next of options) if(visit(...next)) return true;
      board[x][y]='·';
      path.pop();
      return false;
    }
    visit(0,0);
    // 回放成功路径，以及找到首解前最后一次遇到的死路。
    const fork=path.findIndex((pos,i)=>pos!==deadEnd[i]);
    board.forEach(r=>r.fill('·'));
    function snap([x,y],i,detail){
      board[x][y]=i+1;
      const options=open(x,y), last=i===n*n-1;
      frames.push({title:'第 '+(i+1)+' 格 · ('+(x+1)+', '+(y+1)+')',
        note:detail||(last?'25 格全部访问过一次，得到一条完整巡游路线。':
          '蓝色是 '+options.length+' 个未访问过的合法落点，继续按方向表试探。'),
        view:grid(board,{...paint(options,'done'),[[x,y]]:last?'ok':options.length?'hot':'bad'},nums(n),nums(n))});
    }
    path.forEach((point,i)=>{
      if(i===fork){
        for(let j=fork;j<deadEnd.length;j++){
          snap(deadEnd[j],j,j===deadEnd.length-1?'还剩 '+(n*n-deadEnd.length)+' 格，但没有可走的下一步，开始回溯。':'先试这一支，看看能否走完。');
        }
        for(let j=deadEnd.length-1;j>=fork;j--){
          const [x,y]=deadEnd[j];
          board[x][y]='·';
          snap(deadEnd[j-1],j-1,'撤销第 '+(j+1)+' 格的标记，回到第 '+j+' 格'+(j===fork?'改试另一方向。':'继续回溯。'));
        }
      }
      snap(point,i,!i?'从左上角出发，蓝色为可走的位置，演示保留成功路线与最后一次回溯。':'');
    });
    return frames;
  });

  function knapsack(mode){
    const bt=mode==='bt', simple=mode==='simple', exam=mode==='exam';
    const w=exam?[10,7,8,4]:[4,7,5,3], v=exam?[100,63,56,12]:[40,42,25,12], cap=exam?16:10;
    const frames=[], queue=[];
    let best=0, answer;
    function node(path){
      const weight=sum(path.map((b,i)=>b*w[i])), value=sum(path.map((b,i)=>b*v[i]));
      let space=cap-weight, ub=value;
      for(let j=path.length;j<4&&space>0;j++){
        const fill=simple?space:Math.min(space,w[j]);
        ub+=fill*v[j]/w[j];
        space-=fill;
      }
      return {path,weight,value,ub};
    }
    function snap(title,note,{path,weight,value,ub},bad=false){
      const marks={};
      path.forEach((b,i)=>{for(let j=0;j<3;j++) marks[[j,i]]=bad&&i===path.length-1?'bad':b?'done':'off';});
      frames.push({title,note,view:grid([w,v,nums(4).map(i=>path[i-1]??'·')],marks,['重量','价值','选取'],nums(4))+
        row('当前方案',['重量 '+weight+'/'+cap,'价值 '+value,bad?'超重':'上界 '+ub],{0:bad?'bad':'',2:bad?'bad':'hot'})+
        (bt?row('最优价值',[best],{0:'ok'}):row('待选上界',queue.length?queue.map(x=>x.ub):['空'],{0:'done'}))});
    }
    function expand(cur){
      if(cur.path.length===4){
        best=cur.value;
        answer=cur;
        snap('得到完整方案','选择向量为 '+cur.path.join('')+'，价值为 '+cur.value+'。',cur);
        return;
      }
      const k=cur.path.length+1;
      for(const b of [1,0]){
        const next=node([...cur.path,b]);
        const title=(b?'装入':'跳过')+'物品 '+k;
        if(next.weight>cap){
          snap(title,next.weight+' > '+cap+'，这个分支超重，直接剪掉。',next,true);
        }else if(bt){
          if(next.ub<=best) snap(title,'即使允许分割物品，上界 '+next.ub+' 也不超过 '+best+'，回溯。',next);
          else {
            snap(title,'按单位价值从高到低填满可用容量，得到价值上界 '+next.ub+'。',next);
            expand(next);
          }
        }else{
          queue.push(next);
          queue.sort((a,b)=>b.ub-a.ub);
          snap(title,'将上界为 '+next.ub+' 的分支放入最大堆。',next);
        }
      }
    }
    const root=node([]);
    snap('容量 '+cap,simple?'按下一件物品的单位价值估计剩余容量的收益，根上界为 '+root.ub+'。':'允许最后一件物品只取一部分，根上界为 '+root.ub+'。',root);
    expand(root);
    while(queue.length&&!answer){
      const cur=queue.shift();
      snap('弹出上界 '+cur.ub,'目前上界最高的分支为 '+cur.path.join('')+'，优先检查。',cur);
      expand(cur);
    }
    snap('最优价值 '+best,'选取物品 '+nums(4).filter(i=>answer.path[i-1]).join('、')+'，总重 '+answer.weight+'，其余分支都不能取得更高价值。',answer);
    return frames;
  }
  demo('bt-knapsack','背包回溯剪枝',()=>knapsack('bt'));
  demo('bb-knapsack','最大堆选分支',()=>knapsack('simple'));
  demo('bag-exam','背包真题',()=>knapsack('exam'));

  function clique(bk){
    const frames=[], nodes=[[1,0,0],[2,0,100],[3,52,50],[4,100,50]], edges=[[1,2],[2,3],[1,3],[3,4]];
    const near=(u,v)=>edges.some(e=>u!==v&&e.includes(u)&&e.includes(v));
    let best=[];
    const answers=[];
    function snap(title,note,R,P=[],S=[]){
      frames.push({title,note,view:graph(nodes,edges,{nodes:{...paint(R,'done'),...paint(P,'hot'),...paint(S,'off')}})+
        (bk?row('集合',['R '+set(R),'P '+set(P),'S '+set(S)],['done','hot','off']):
          row('搜索',['当前 '+set(R),'候选 '+set(P),'最好 '+set(best)],['done','hot','ok']))});
    }
    function search(R,P,S){
      if(R.length>best.length) best=R;
      if(bk&&!P.length){
        if(!S.length) answers.push(set(R));
        snap(S.length?'不能输出 '+set(R):'记录 '+set(R),S.length?'排除集里的 '+S[0]+' 也与团内每个点相邻，它还可以扩充。':'P 和 S 都空，已经无法再扩充，这是极大团。',R,P,S);
        return;
      }
      snap('检查 '+set(R),bk?'把候选与排除集分别和新顶点的邻居取交集。':'当前团有 '+R.length+' 个顶点，尚有 '+P.length+' 个点待检查。',R,P,S);
      while(P.length){
        if(!bk&&R.length+P.length<=best.length){
          snap('剪去剩余分支','即使全部选入，团大小至多为 '+(R.length+P.length)+'，无法超过 '+best.length+'。',R,P,S);
          break;
        }
        const u=P.shift(), adjacent=v=>near(u,v);
        if(!bk&&!R.every(adjacent)){
          snap('排除顶点 '+u,u+' 与 '+R.find(v=>!adjacent(v))+' 不相邻，不能同时入团。',R,P,[u]);
          continue;
        }
        search([...R,u],bk?P.filter(adjacent):P.slice(),S.filter(adjacent));
        if(bk){
          S.push(u);
          snap(u+' 移入 S','含 '+u+' 的分支已处理完，将它移入排除集以免重复。',R,P,S);
        }
      }
    }
    search([],nums(4),[]);
    snap('最大团 '+set(best),bk?'找到极大团 '+answers.join(' 和 ')+'，其中规模最大的是前者。':'三个顶点两两相邻，顶点 4 只与 3 相邻。',best);
    return frames;
  }
  demo('max-clique','最大团回溯',()=>clique(false));
  demo('bron-kerbosch','Bron-Kerbosch',()=>clique(true));

  demo('bb-shortest','最短路分支限界',()=>{
    const nodes=[['a',0,50],['b',28,0],['c',28,50],['d',28,100],['e',72,0],['f',72,50],['g',72,100],['t',100,50]];
    const edges=[['a','b',1],['a','c',4],['a','d',4],['b','c',2],['b','e',9],['c','d',3],['c','e',6],['c','f',3],['c','g',4],
      ['d','g',7],['e','t',1],['f','e',2],['f','t',5],['g','f',1],['g','t',3]];
    const min=u=>u==='t'?0:Math.min(...edges.filter(e=>e[0]===u).map(e=>e[2]));
    const frames=[], queue=[{id:0,path:'a',dist:0,lb:min('a')}];
    let id=0;
    const desc=x=>x.id+' '+x.path.at(-1)+'('+x.lb+')';
    while(queue.length){
      const {path,dist,lb,id:cur}=queue.shift(), u=path.at(-1), opts=[];
      for(const [a,b,w] of edges){
        if(a!==u) continue;
        const next={id:++id,path:path+b,dist:dist+w,lb:dist+w+min(b)};
        opts.push(next);
        queue.push(next);
      }
      // 与图 8-3 一致，界相同时优先选更深的路径，再按生成顺序排列。
      queue.sort((a,b)=>a.lb-b.lb||b.path.length-a.path.length||a.id-b.id);
      const goal=opts.find(x=>x.path.endsWith('t')), done=u==='t';
      frames.push({title:'弹出 '+cur+' · '+u+'，下界 '+lb,
        note:done?'终点已经位于堆顶，路径 '+arrow([...path])+' 的长度 '+dist+' 即为最优值。':
          goal?'生成终点，代价为 '+goal.dist+'，等它从堆顶弹出时才能结束。':
          '已走 '+dist+'，最短出边权为 '+min(u)+'，生成 '+opts.length+' 条候选路径。',
        view:graph(nodes,edges,{directed:true,height:246,nodes:{...paint([...path],'done'),[u]:done?'ok':'hot'},
          edges:edges.map(([a,b])=>path.includes(a+b)?'done':a===u?'hot':'')})+
          (done?row('最短路径',[...path],paint(nums(path.length).map(i=>i-1),'ok')):
            row('生成节点（下界）',opts.map(desc))+row('堆中最小三项',queue.slice(0,3).map(desc),{0:'done'}))});
      if(done)break;
    }
    return frames;
  });

  demo('tsp-two','无向 TSP 下界',()=>{
    const nodes=[[1,50,0],[4,100,38],[2,80,100],[5,20,100],[3,0,38]];
    const edges=[[1,2,7],[1,3,5],[1,4,3],[1,5,6],[2,3,8],[2,4,2],[2,5,4],[3,4,9],[3,5,2],[4,5,5]];
    const frames=[], labels=nums(5);
    const choices=labels.map(j=>edges.filter(([u,v])=>u===j||v===j).sort((a,b)=>a[2]-b[2]));
    const pairs=choices.map(list=>list.slice(0,2));
    const table=(ps,marks={})=>grid(ps.map(pair=>[pair[0][2],pair[1][2],sum(pair.map(e=>e[2]))]),marks,labels.slice(0,ps.length),['边一','边二','小计']);
    for(let i=0;i<5;i++){
      const [a,b]=pairs[i];
      frames.push({title:'顶点 '+(i+1)+' 的两条最小边',note:'每条回路在这里都需要两条边，两条边的权重和至少是 '+a[2]+' + '+b[2]+' = '+(a[2]+b[2])+'。',
        view:table(pairs.slice(0,i+1),{[[i,2]]:'hot'})+
          row('所选边',pairs[i].map(([u,v,w])=>u+'—'+v+' ('+w+')'),['done','done'])});
    }
    frames.push({title:'根下界为 16',note:'所有顶点的小计之和为 32，每条边算了两次，除以 2 得 16。',view:table(pairs)});
    const forced=pairs.map((p,i)=>i<2?[edges[0],p[0]]:p);
    frames.push({title:'强制经过 1—2',note:'两端都必须计入权值 7，合计 37，除以 2 向上取整得到下界 19。',view:table(forced,{'0,0':'hot','1,0':'hot','0,2':'bad','1,2':'bad'})});
    const cycle=[1,4,2,5,3,1];
    const route=cycle.slice(1).map((b,i)=>edges.find(([u,v])=>u===cycle[i]&&v===b||u===b&&v===cycle[i]));
    frames.push({title:'找到长度 16 的回路',note:'回路达到根下界 16，已经最优，强制经过 1—2 的分支可以剪去。',
      view:graph(nodes,route,{edges:route.map(()=>'ok')})+row('回路',cycle)});
    return frames;
  });

  const I=Infinity;
  const costs=[[I,11,1,7,9],[5,I,3,12,3],[7,1,I,9,13],[14,9,5,I,4],[3,12,7,1,I]];
  function reduce(matrix){
    const min=r=>Math.min(...r)===I?0:Math.min(...r);
    const rows=matrix.map(min);
    const partial=matrix.map((r,i)=>r.map(e=>e-rows[i]));
    const cols=rows.map((_,j)=>min(partial.map(r=>r[j])));
    const m=partial.map(r=>r.map((e,j)=>e-cols[j]));
    return {m,rows,cols,partial,delta:sum(rows)+sum(cols)};
  }
  function erase(matrix,u,v,ban){
    return matrix.map((r,i)=>r.map((e,j)=>i===u||j===v||(ban&&i===ban[0]&&j===ban[1])?I:e));
  }
  const mat=(m,marks={})=>grid(m.map(r=>r.map(x=>x===I?'∞':x)),marks,nums(m.length),nums(m.length));
  const tour=path=>arrow(path.map(i=>i+1));
  const fee=(m,path)=>sum(path.slice(1).map((u,i)=>m[path[i]][u]));
  const lower=(a,b)=>a.lb-b.lb;
  function tsp(m){
    const frames=[], n=m.length, root=reduce(m);
    const snap=(title,note,m,marks,extra='')=>frames.push({title,note,view:mat(m,marks)+extra});
    snap('从城市 1 出发','行对应出发城市，列对应到达城市，∞ 表示不能走这条边。',m);
    snap('先减去每行最小值','每个城市恰好出发一次，行规约让下界增加 '+sum(root.rows)+'。',root.partial,{},row('行最小值',root.rows));
    snap('再减去每列最小值','每个城市恰好到达一次，根下界为 '+sum(root.rows)+' + '+sum(root.cols)+' = '+root.delta+'。',root.m,{},row('列最小值',root.cols));
    const queue=[{path:[0],lb:root.delta,m:root.m}];
    while(queue.length){
      queue.sort(lower);
      const cur=queue.shift(), {path,lb}=cur, u=path.at(-1);
      if(path.length===n){
        const cycle=[...path,0];
        snap('最优回路 '+tour(cycle),'完整回路从堆顶弹出，按原矩阵验算，总费用为 '+fee(m,cycle)+'。',m,paint(path.map((v,i)=>[v,cycle[i+1]]),'ok'));
        break;
      }
      snap('展开 '+tour(path),'当前最小下界为 '+lb+'，只检查还没去过的城市。',cur.m,
        paint(cur.m[u].flatMap((e,j)=>e<I?[[u,j]]:[]),'hot'));
      for(let v=1;v<n;v++){
        if(path.includes(v))continue;
        const ban=path.length+1<n?[v,0]:null;
        const r=reduce(erase(cur.m,u,v,ban)), inc=cur.m[u][v];
        const next={path:[...path,v],m:r.m,lb:lb+inc+r.delta};
        queue.push(next);
        snap('试走 '+tour(next.path),'删去第 '+(u+1)+' 行、第 '+(v+1)+' 列'+(ban?'并禁止提前回到 1':'')+'，新下界 '+lb+' + '+inc+' + '+r.delta+' = '+next.lb+'。',
          r.m,ban?{[ban]:'bad'}:{},row('下界组成',['原界 '+lb,'边权 '+inc,'规约 '+r.delta],{2:'hot'}));
      }
    }
    return frames;
  }
  demo('tsp-reduce','有向 TSP 规约',()=>tsp(costs));
  demo('tsp-exam','四城 TSP 真题',()=>tsp([[I,10,15,20],[5,I,9,10],[6,13,I,12],[8,8,9,I]]));

  demo('tsp-little','Little 算法',()=>{
    const root=reduce(costs), frames=[], queue=[{m:root.m,lb:root.delta,edges:[]}];
    const snap=(title,note,{m,edges,lb},marks={})=>frames.push({title,note,view:mat(m,marks)+
      row('已选边',edges.length?edges.map(tour):['无'])+row('下界',[lb],['done'])});
    snap('在规约矩阵里找零边','先从行列规约得到下界 12，再比较每个零位置的后悔值。',queue[0]);
    while(queue.length){
      queue.sort(lower);
      const cur=queue.shift(),{m,lb,edges}=cur;
      if(edges.length===3){
        const path=[0];
        while(path.length<=5){
          const u=path.at(-1);
          path.push(edges.find(e=>e[0]===u)?.[1]??m[u].indexOf(0));
        }
        snap('最优回路 '+tour(path),'补全两条剩余边，总费用 '+fee(costs,path)+'，其余分支下界至少为 '+queue[0].lb+'。',{m:costs,edges,lb},
          paint(path.slice(1).map((v,i)=>[path[i],v]),'ok'));
        break;
      }
      const zeros=[];
      m.forEach((r,i)=>r.forEach((e,j)=>{
        if(e!==0)return;
        const a=Math.min(...r.filter((_,k)=>k!==j)), b=Math.min(...m.filter((_,k)=>k!==i).map(t=>t[j]));
        zeros.push({i,j,a,b,regret:a+b});
      }));
      const {i,j,a,b,regret}=zeros.sort((x,y)=>y.regret-x.regret)[0], edge=tour([i,j]);
      snap('选中零边 '+edge,'排除该格后，同行最小值 '+a+' 加同列最小值 '+b+' 得 '+regret+'，是当前最大后悔值。',cur,{[[i,j]]:'hot'});
      const refused=m.map(r=>r.slice());
      refused[i][j]=I;
      const exclude={m:reduce(refused).m,lb:lb+regret,edges};
      const chosen=[...edges,[i,j]];
      let first=i, last=j;
      while(edges.some(e=>e[1]===first)) first=edges.find(e=>e[1]===first)[0];
      while(edges.some(e=>e[0]===last)) last=edges.find(e=>e[0]===last)[1];
      const ban=[last,first], r=reduce(erase(m,i,j,ban));
      const include={m:r.m,lb:lb+r.delta,edges:chosen};
      queue.push(include,exclude);
      snap('排除 '+edge,'把该格设为 ∞，下界增加 '+regret+'，得到 '+exclude.lb+'。',exclude,{[[i,j]]:'bad'});
      snap('包含 '+edge,'禁止 '+tour(ban)+' 提前闭环，再规约后下界为 '+include.lb+'，下一步取全堆最小下界 '+Math.min(...queue.map(x=>x.lb))+'。',include,{[ban]:'bad'});
    }
    return frames;
  });

  demo('bb-assignment','任务指派的两种下界',()=>{
    const costs=[[29,19,17,12],[32,30,26,28],[3,21,7,9],[18,13,10,15]];
    const frames=[];
    function branch(path){
      const cost=sum(path.map((j,i)=>costs[i][j]));
      const rest=costs.slice(path.length);
      const loose=cost+sum(rest.map(r=>Math.min(...r)));
      const open=rest.map(r=>r.filter((_,j)=>!path.includes(j)));
      const lb=cost+reduce(open).delta;
      return {path,loose,lb,cost};
    }
    const snap=(title,note,{path,loose,lb,cost})=>{
      const marks={};
      path.forEach((j,i)=>{
        for(let k=0;k<4;k++) marks[[i,k]]=marks[[k,j]]='off';
        marks[[i,j]]='ok';
      });
      frames.push({title,note,view:grid(costs,marks,nums(4).map(j=>'p'+j),nums(4).map(j=>'j'+j))+
        row('费用',['已分 '+cost,'行最小 '+loose,'规约 '+lb],['','hot','done'])});
    };
    const queue=[branch([])];
    snap('根节点的两个下界','各行最小值的和为 51，但第二列还可以减去 3，规约后下界为 54。',queue[0]);
    while(queue.length){
      queue.sort(lower);
      const best=queue.shift(), {path,lb}=best;
      if(path.length===4){
        snap('最小费用 '+lb,'按人员顺序分配任务 '+path.map(i=>i+1).join('、')+'，费用 12 + 26 + 3 + 13 = 54。',best);
        break;
      }
      if(path.length) snap('展开下界为 '+lb+' 的分支','已分配的行列标成灰色，继续为 p'+(path.length+1)+' 分配任务。',best);
      for(let j=0;j<4;j++){
        if(path.includes(j))continue;
        const b=branch([...path,j]);
        queue.push(b);
        snap('试分配 p'+(path.length+1)+'→j'+(j+1),'只取每行最小值可能重复使用同一列，去掉已占列再规约，下界'+
          (b.lb===b.loose?'同为 '+b.lb:'从 '+b.loose+' 提高到 '+b.lb)+'。',b);
      }
    }
    return frames;
  });

  function puzzle(exam){
    const goal='123456780', start=exam?'321468075':'250163478';
    const frames=[], queue=[], seen=new Set();
    const x=i=>Math.floor(i/3), y=i=>i%3;
    const distance=(a,b)=>Math.abs(x(a)-x(b))+Math.abs(y(a)-y(b));
    let id=0;
    function push(s,g,move){
      const h=sum([...s].map((c,i)=>c==='0'?0:distance(i,goal.indexOf(c))));
      const node={id:id++,s,g,h,f:g+h,move};
      queue.push(node);
      return node;
    }
    const snap=(title,note,{s,g,h,f})=>{
      const marks={};
      const board=[0,1,2].map(i=>[0,1,2].map(j=>{
        const k=3*i+j;
        marks[[i,j]]=s[k]==='0'?'hot':s[k]===goal[k]?'ok':'';
        return s[k]==='0'?'□':s[k];
      }));
      frames.push({title,note,view:grid(board,marks)+row('空格不计入距离',['g = '+g,'h = '+h,'f = '+f],['','done','hot'])});
    };
    const root=push(start,0,'');
    snap('初始棋盘','目标为按行排好 1 到 8，空格在右下角，当前曼哈顿距离之和为 '+root.h+'。',root);
    while(queue.length){
      queue.sort((a,b)=>a.f-b.f||a.h-b.h);
      const cur=queue.shift(), {s,g}=cur;
      if(seen.has(s))continue;
      seen.add(s);
      if(s===goal){
        snap('最少移动 '+g+' 次','目标棋盘出现在堆顶，所有数字归位，剩余距离为 0。',cur);
        break;
      }
      if(g>0) snap('取节点 '+cur.id+' · 空格'+cur.move,'这个状态的 f = '+cur.f+'，在待检查的状态中最小。',cur);
      if(exam&&g===2){
        snap('真题只要求前三层','节点 4 的 f 为 10，原题初始盘面有 7 个逆序对，无法到达逆序数为 0 的目标。',cur);
        break;
      }
      const z=s.indexOf('0'), next=[];
      for(const [d,move] of [[-3,'上移'],[3,'下移'],[-1,'左移'],[1,'右移']]){
        const j=z+d;
        if(j<0||j>=9||distance(z,j)!==1) continue;
        const a=[...s];
        [a[z],a[j]]=[a[j],a[z]];
        if(seen.has(a.join('')))continue;
        const node=push(a.join(''),g+1,move);
        next.push(node);
        if(exam) snap('生成节点 '+node.id+' · 空格'+move,'与 '+s[j]+' 交换后，曼哈顿距离从 '+cur.h+' 变为 '+node.h+'，已移动 '+node.g+' 次。',node);
      }
      if(!exam) snap('比较候选移动',next.map(n=>n.move+'得到 '+n.f).join('，')+'，从整个队列中选最小的 f。',cur);
    }
    return frames;
  }
  demo('puzzle','八数码求解',()=>puzzle(false));
  demo('puzzle-exam','真题前三层',()=>puzzle(true));

  demo('restore-ip','还原 IP 地址',()=>{
    const s='112013', frames=[], found=[];
    function snap(title,note,path,bad=''){
      const pos=path.join('').length;
      const marks=[...s].map((_,i)=>i<pos?'done':i<pos+bad.length?'bad':'');
      frames.push({title,note,view:row('数字串',[...s],marks)+row('分段',nums(4).map(i=>path[i-1]||'·'))+
        row('可行解',found.length?found:['—'])});
    }
    function visit(pos,path){
      if(path.length===4){
        found.push(path.join('.'));
        snap('得到 '+path.join('.'),'四段长度合法，所有数字都恰好用完，记录后退回上一层。',path);
        return;
      }
      const rest=3-path.length;
      for(let len=1;len<=3&&pos+len<=s.length;len++){
        const seg=s.slice(pos,pos+len), left=s.length-pos-len;
        if(len>1&&seg[0]==='0'){
          snap('排除 '+seg,'有多位数字的段不能以 0 开头，所以 0 只能独立成段。',path,seg);
          break;
        }
        if(+seg>255||left<rest||left>3*rest)continue;
        const next=[...path,seg];
        if(rest) snap('取出 '+seg,'还剩 '+left+' 位数字，继续切成 '+rest+' 段。',next);
        visit(pos+len,next);
      }
    }
    snap('把 112013 切成四段','从左到右每段取 1 至 3 位，取值在 0 到 255 之间。',[]);
    visit(0,[]);
    snap('共 '+found.length+' 种合法切法','取 112 后只剩 013，最后三个数字各自成段。',['112','0','1','3']);
    return frames;
  });
})();
