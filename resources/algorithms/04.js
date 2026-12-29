(() => {
  const {demo,grid,row,bars,svg}=window.AlgoLab;
  const ascending=(a,b)=>a-b;

  demo('merge-divide','归并排序的递归过程',()=>{
    const a=[5,2,4,7,1,3,2,6],frames=[];
    function visit(l,r) {
      if(l===r) return;
      const mid=(l+r)>>1;
      const left=a.slice(l,mid+1), right=a.slice(mid+1,r+1);
      frames.push({title:'拆分区间 ['+l+', '+r+']',note:'从下标 '+mid+' 的右侧切开，先递归处理橙色部分，再处理蓝色部分。',
        view:bars(a,a.map((_,i)=>i<l||i>r?'off':i<=mid?'hot':'done'))+
          row('左半段',left)+row('右半段',right)});
      visit(l,mid);
      visit(mid+1,r);
      const x=a.slice(l,mid+1),y=a.slice(mid+1,r+1);
      let i=0,j=0;
      for(let k=l;k<=r;k++) a[k]=j===y.length||(i<x.length && x[i]<=y[j])?x[i++]:y[j++];
      const end=r-l===a.length-1;
      frames.push({title:end?'完成最后一次归并':'合并区间 ['+l+', '+r+']',
        note:end?'两个 2 相等，先取左边的 2，保持原有的相对次序。整个数组已有序。':'每次取两段中较小的首元素，写回 '+a.slice(l,r+1).join('、')+'。',
        view:bars(a,a.map((_,i)=>i>=l&&i<=r?'ok':'off'))+row('左半段',x)+row('右半段',y)});
    }
    visit(0,a.length-1);
    return frames;
  });

  demo('max-cross','横跨中点的最大子数组',()=>{
    const a=[-2,1,-3,4,-1,2,1,-5,4],m=4,frames=[];
    const best=[],ends=[];
    function add(title,note,marks) {
      frames.push({title,note,view:grid([a],Object.fromEntries(marks.map((v,i)=>['0,'+i,v])),[],a.map((_,i)=>i))+
        row('左侧最大后缀',[best[0]??'—'])+row('右侧最大前缀',[best[1]??'—'])});
    }
    add('中点在下标 4','递归求出的左半区和右半区最大和都是 4。还要检查同时经过下标 4 和 5 的区间。',a.map((_,i)=>i<=m?'hot':'done'));
    for(const [s,start,step] of [[0,m,-1],[1,m+1,1]]) {
      let total=0;
      for(let i=start;i>=0&&i<a.length;i+=step) {
        total+=a[i];
        if(best[s]===undefined||total>best[s]) {best[s]=total;ends[s]=i;}
        const l=Math.min(start,i),r=Math.max(start,i);
        add('向'+(s?'右':'左')+'扫到下标 '+i,'区间 ['+l+', '+r+'] 的和为 '+total+'，目前最好的'+(s?'前缀':'后缀')+'和为 '+best[s]+'。',
          a.map((_,j)=>l<=j&&j<=r?'hot':s&&j>=ends[0]&&j<=m?'done':'off'));
      }
    }
    add('横跨中点，最大和为 '+(best[0]+best[1]),'左侧取 [4, −1]，右侧取 [2, 1]。3 + 3 = 6，大于左右两边各自的最大和 4。',
      a.map((_,i)=>i>=ends[0]&&i<=ends[1]?'ok':'off'));
    return frames;
  });

  demo('closest-pair','最近点对与带状区域',()=>{
    const p={A:[2,4],B:[8,4],C:[14,6],D:[12,15],E:[17,10],F:[19,3],G:[24,12],H:[28,6]};
    const keys=Object.keys(p),frames=[];
    const d=pair=>Math.hypot(...p[pair[0]].map((v,i)=>v-p[pair[1]][i]));
    const shortest=group=>group.flatMap((a,i)=>group.slice(i+1).map(b=>a+b)).sort((a,b)=>d(a)-d(b))[0];
    const left=shortest(keys.slice(0,4)),right=shortest(keys.slice(4));
    let best=left;
    if(d(right)<d(best)) best=right;
    const delta=d(best),band=keys.filter(k=>Math.abs(p[k][0]-16)<delta).sort((a,b)=>p[a][1]-p[b][1]);
    function show(title,note,pairs=[],strip=false,finish=false) {
      let g=strip?'<rect x="'+(160-delta*10)+'" width="'+(delta*20)+'" height="182" rx="6" fill="var(--al-done)" opacity=".09"/>':'';
      g+='<path d="M160 4V178" stroke="var(--al-edge)" stroke-width="1.5" stroke-dasharray="4 3"/>';
      const coords=k=>p[k].map(n=>n*10);
      for(const pair of pairs) g+='<path d="M'+coords(pair[0]).join(' ')+' L'+coords(pair[1]).join(' ')+'" fill="none" stroke="var(--al-'+(finish?'ok':'hot')+')" stroke-width="2.8"/>';
      for(const key of keys) {
        const [x,y]=coords(key),c=pairs.some(t=>t.includes(key))?(finish?'ok':'hot'):strip&&!band.includes(key)?'off':'done';
        g+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="var(--al-'+c+')"/><text x="'+x+'" y="'+(y-10)+'" font-size="15" fill="var(--al-fg)" text-anchor="middle">'+key+'</text>';
      }
      frames.push({title,note,view:svg(320,182,g)+row(strip?'带内从上到下':'左右两侧',strip?band:['A B C D','E F G H'],
        band.map(k=>strip&&pairs.some(t=>t.includes(k))?finish?'ok':'hot':''))});
    }
    show('按横坐标分成两半','虚线把 8 个点分成两组，每侧 4 个。先分别求两侧内部的最近点对。');
    show('取两边较小的距离','左侧 AB 长 6，右侧最短的 '+right+' 长约 '+d(right).toFixed(2)+'。取 δ = 6。',[left,right]);
    show('沿中线各留出 6 个单位','只保留到中线距离小于 δ 的点。纵向间隔达到当前最短距离的点对也可以跳过。',[],true);
    for(const a of band) {
      if(p[a][0]>16) continue;
      for(const b of band) {
        if(p[b][0]<16||Math.abs(p[a][1]-p[b][1])>=d(best)) continue;
        const pair=a+b,was=best;
        if(d(pair)<d(best)) best=pair;
        show('检查跨线点对 '+pair,'横向相差 '+(p[b][0]-p[a][0])+'，纵向相差 '+Math.abs(p[b][1]-p[a][1])+'，距离约为 '+d(pair).toFixed(2)+'。'+(was===best?'最短距离不变。':'更新当前最短距离。'),[pair],true);
      }
    }
    show('最近点对为 '+best,'CE 的长度为 5。剩下的跨线点对纵向间距都不小于 5，不会再改善结果。',[best],true,true);
    return frames;
  });

  demo('bfprt','BFPRT 第 13 小元素',()=>{
    let a=[8,33,17,51,57,49,35,11,25,37,14,3,2,13,52,12,6,29,32,54,5,16,22,23,7], k=13;
    const frames=[];
    const matrix=(xs,mark)=> {
      const rows=[],colors={};
      xs.forEach((v,i)=>{
        const r=Math.floor(i/5),c=i%5;
        if(!c) rows.push([]);
        rows[r].push(v);
        colors[r+','+c]=mark(v,i);
      });
      return grid(rows,colors);
    };
    while(a.length>=6) {
      frames.push({title:'从 '+a.length+' 个数中找第 '+k+' 小',note:frames.length?'继续每 5 个一组。末尾不足 5 个的数不参与选基准，仍参与划分。':'沿用图 4-4 的演示阈值 6。每行一组，先在组内排序。',
        view:matrix(a,()=>'')});
      const sorted=[],medians=[];
      for(let i=0;i<a.length;i+=5) {
        const part=a.slice(i,i+5).sort(ascending);
        sorted.push(...part);
        if(part.length===5) medians.push(part[2]);
      }
      const pivot=medians.slice().sort(ascending)[(medians.length-1)>>1];
      frames.push({title:'取中位数的中位数 '+pivot,note:'每个完整组取第三个数。将这些代表排序，取中间的 '+pivot+' 作为基准。',
        view:matrix(sorted,(_,i)=>i%5===2&&i<5*medians.length?'hot':'')+row('组中位数',medians,medians.map(v=>v===pivot?'ok':''))});
      const left=a.filter(v=>v<pivot),mid=a.filter(v=>v===pivot),right=a.filter(v=>v>pivot);
      const count=left.length+mid.length;
      const side=k<=left.length?0:k<=count?1:2;
      frames.push({title:'以 '+pivot+' 为界，保留'+['左区','等值区','右区'][side],
        note:side===0?'左区有 '+left.length+' 个数，第 '+k+' 小一定在里面，名次不变。':side===1?'当前名次落在等值区，答案就是 '+pivot+'。':'排除前 '+count+' 个数。剩余部分要找第 '+k+' − '+count+' = '+(k-count)+' 小。',
        view:matrix(a,v=>(v<pivot?0:v===pivot?1:2)===side?'done':'off')+
          row('各区数量',['< '+pivot+' · '+left.length,'= '+pivot+' · '+mid.length,'> '+pivot+' · '+right.length],{[side]:'hot'})});
      a=[left,mid,right][side];
      if(side===2) k-=count;
      if(side===1) k=1;
    }
    a.sort(ascending);
    frames.push({title:'原数组第 13 小的是 '+a[k-1],note:'剩下的 '+a.length+' 个数少于 6 个，直接排序，取第 '+k+' 个。',
      view:row('最后一组',a,{[k-1]:'ok'})});
    return frames;
  });

  demo('mean-select','均值划分的偏斜',()=>{
    let a=[1,2,3,21,211,2111,21111];
    const frames=[];
    while(a.length>3) {
      const mean=a.reduce((s,v)=>s+v,0)/a.length;
      const next=a.filter(v=>v<mean);
      frames.push({title:'找第 2 小 · 均值约为 '+Number(mean.toFixed(2)),note:'当前 '+a.length+' 个数中，只有 '+a.at(-1)+' 大于均值。第 2 小留在左边，这一轮只排除了一个数。',
        view:row('当前集合',a,a.map(v=>v<mean?'done':'bad'))+row('下轮保留',next)});
      a=next;
    }
    frames.push({title:'均值正好是 2',note:'1、2、3 各占一个区，第 2 小就是 2。前四轮每次只丢掉一个数，数据偏斜时划分会很不均衡。',
      view:row('最后一组',a,{1:'ok'})});
    return frames;
  });

  demo('chess-tile','L 型骨牌覆盖',()=>{
    const board=Array.from({length:4},()=>Array(4).fill('·')),frames=[];
    board[0][0]='缺';
    let id=0;
    function show(title,note,end=false) {
      const colors={};
      board.forEach((r,i)=>r.forEach((v,j)=>{
        colors[i+','+j]=v==='缺'?'done':v==='·'?'off':v===id&&!end?'hot':v===1?'ok':'';
      }));
      frames.push({title,note,view:grid(board,colors)+row('已放骨牌',[id+' / 5'])});
    }
    function cover(r,c,size,dr,dc) {
      if(size===1) return;
      const half=size/2,quadrants=[];
      ++id;
      for(let i=0;i<4;i++) {
        const y=i>>1,x=i%2,top=r+half*y,left=c+half*x;
        const contains=dr>=top&&dr<top+half&&dc>=left&&dc<left+half;
        const row=contains?dr:r+half-1+y,col=contains?dc:c+half-1+x;
        if(!contains) board[row][col]=id;
        quadrants.push([top,left,half,row,col]);
      }
      show(id===1?'先放中心的 L 型骨牌':'覆盖'+['左上','右上','左下','右下'][id-2]+'象限',
        id===1?'左上已有缺格。用 1 号骨牌占住其余三个象限各一格，四个子棋盘就各有一格不能再放。':
        '这个 2 × 2 子棋盘有一格不能用，剩余三格刚好放下 '+id+' 号骨牌。');
      quadrants.forEach(args=>cover(...args));
    }
    show('4 × 4 棋盘缺一格','蓝色格不需要覆盖。编号相同的三个方格属于同一块骨牌。');
    cover(0,0,4,0,0);
    show('5 块骨牌覆盖 15 格','除左上角的缺格外，每格正好用一次。每个编号都占据三个相邻的格子。',true);
    return frames;
  });
})();
