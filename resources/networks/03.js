(() => {
  const {demo, row, grid, graph, svg, flow}=window.NetLab;
  const range=n=>Array.from({length:n},(_,i)=>i);
  const fmt=n=>Number(n.toFixed(3));

  demo('bit-stuffing','零比特填充与还原',[
    ['bits','数据位',[['0111111011110111110','讲义 P16'],['0101111100111111','期末题'],['01111110','与标志相同'],['1111111111','连续 10 个 1']],'0111111011110111110']
  ],({bits})=>{
    const frames=[],out=[],inserted=[];
    let count=0;
    function show(title,note,i,restored=''){
      const input=[...bits];
      const view=row('数据位',input,input.map((_,j)=>j===i?'hot':j<i?'done':'off'))+
        row('填充后',out,out.map((_,j)=>inserted.includes(j)?'hot':''))+
        (restored?row('还原', [...restored], [...restored].map(()=>'ok')):row('连续 1',[count]));
      frames.push({title,note,view});
    }
    show('只扫描帧内数据','首尾标志 01111110 不参与填充。每遇到连续五个 1，就插入一个 0。',-1);
    [...bits].forEach((b,i)=>{
      out.push(b);
      count=b==='1'?count+1:0;
      if(count===5){
        inserted.push(out.length);
        out.push('0');
        count=0;
        show('第 '+(i+1)+' 位后插入 0','凑齐五个 1，立即补 0 并重新计数。橙色的 0 是发送端额外插入的。',i);
      }else show('读入第 '+(i+1)+' 位',count?'当前连续读到 '+count+' 个 1。':'读到数据本身的 0，保留它并清空计数。',i);
    });
    let restored='';
    count=0;
    for(let i=0;i<out.length;i++){
      restored+=out[i];
      count=out[i]==='1'?count+1:0;
      if(count===5){i++; count=0;}
    }
    show('接收方删去填充位','每读到五个连续的 1 就跳过下一个 0，共删去 '+inserted.length+' 位，长度从 '+out.length+' 恢复到 '+bits.length+'。',bits.length,restored);
    return frames;
  });

  demo('hamming-code','海明码单比特纠错',[
    ['data','原始数据',['1000001','1100110','1011010'],'1000001'],
    ['error','传输中翻转',[[0,'无差错'],...[1,2,3,5,7,9,11].map(v=>[v,'第 '+v+' 位'])],5]
  ],({data,error})=>{
    const positions=range(11).map(i=>i+1), checks=[1,2,4,8],names='ABCD',frames=[];
    let next=0;
    const word=positions.map(p=>checks.includes(p)?names[checks.indexOf(p)]:+data[next++]);
    const syndrome=['·','·','·','·'];
    const parity=p=>positions.reduce((r,j)=>r^((j&p)?Number(word[j-1]):0),0);
    function show(title,note,mark,active=0){
      const colors={};
      positions.forEach((p,i)=>{colors['0,'+i]=p===mark?'hot':(p&active)?'done':'';});
      frames.push({title,note,view:grid([word],colors,[],positions)+
        row('检查位 D C B A',syndrome.slice().reverse(),syndrome.slice().reverse().map(v=>v===1?'bad':v===0?'ok':'off'))});
    }
    show('七位数据放入十一个位置','从左往右编号，1、2、4、8 留给四个偶校验位，其余位置按顺序填数据。');
    checks.forEach((p,i)=>{
      word[p-1]=0;
      word[p-1]=parity(p);
      show('算出 '+names[i]+' = '+word[p-1],'第 '+p+' 位加入蓝色数据位的校验组，使整组中 1 的个数为偶数。',p,p);
    });
    if(error) word[error-1]^=1;
    show('码字到达接收端',error?'传输期间第 '+error+' 位翻转，接收端将用四组偶校验定位。':'本次传输没有错位，接收端仍会逐组校验。',error);
    let pos=0;
    checks.forEach((p,i)=>{
      syndrome[i]=parity(p);
      pos+=p*syndrome[i];
      show('复核 '+names[i]+' 组','连同校验位一起计算，组内 1 的个数为'+(syndrome[i]?'奇数，记 1。':'偶数，记 0。'),p,p);
    });
    if(pos) word[pos-1]^=1;
    show('校正子 '+syndrome.slice().reverse().join('')+'₂ = '+pos,
      (pos?'假设至多一位出错，翻回第 '+pos+' 位。':'未发现单比特差错。')+'去掉四个校验位，得到 '+word.filter((_,i)=>!checks.includes(i+1)).join('')+'。',pos);
    return frames;
  });

  demo('ppp-escape','PPP 异步字节填充',[
    ['input','信息字段',['11 7E 7D 03 45','45 7D 7E','03 7E 01','41 42 43'],'11 7E 7D 03 45'],
    ['accm','额外转义',[[1,'00 至 1F'],[0,'不转义控制字符']],1]
  ],({input,accm})=>{
    const data=input.split(' '),wire=[],decoded=[],frames=[];
    const flip=byte=>(parseInt(byte,16)^32).toString(16).toUpperCase().padStart(2,'0');
    function push(title,note,i,idx){
      frames.push({title,note,view:row('信息字段',data,{[i]:'hot'})+row('线上字节',wire,wire.map((b,j)=>j===idx?'hot':b==='7D'?'done':''))+row('还原数据',decoded,{[decoded.length-1]:'ok'})});
    }
    push('按十六进制逐字节扫描','只展示信息字段。7E 和 7D 始终需要转义，其他控制字符由双方协商的映射表决定。');
    data.forEach((b,i)=>{
      const esc=b==='7D'||b==='7E'||(accm&&parseInt(b,16)<32);
      if(esc) wire.push('7D',flip(b)); else wire.push(b);
      push('发送端读到 '+b,esc?'先写 7D，再写 '+b+' 与 20 异或所得的 '+flip(b)+'。':'该字节直接写入。',i,wire.length-1);
    });
    for(let i=0;i<wire.length;i++){
      const escaped=wire[i]==='7D';
      const b=escaped?flip(wire[++i]):wire[i];
      decoded.push(b);
      push('接收端还原 '+b,escaped?'去掉 7D，把后一个字节 '+wire[i]+' 与 20 异或，恢复 '+b+'。':'直接接收这个普通字节。',undefined,i);
    }
    push('还原完成','原始数据 '+data.length+' 字节，经转义后为 '+wire.length+' 字节，接收端已还原全部信息。');
    return frames;
  });

  demo('ether-collision','CSMA/CD 争用期',[
    ['rate','速率 (Mb/s)',[10,100],10],
    ['length','帧长 (B)',[[32,'32（假设）'],64,128],64],
    ['lag','B 起发时刻',[[0,'与 A 同时'],[0.5,'0.5τ'],[0.95,'0.95τ']],0.95]
  ],({rate,length,lag})=>{
    // Idealized half-duplex bus, propagation delay set to half a 512-bit slot.
    const tau=256/rate,T=8*length/rate,collision=(1+lag)/2,arrival=lag+1;
    const frames=[];
    function show(step,title,note){
      const x=f=>56+208*f,y=t=>38+78*t;
      const line=(x0,y0,x1,y1,c,width=2)=>
        '<path d="M'+x0+' '+y0+' L'+x1+' '+y1+'" fill="none" stroke="var(--al-'+c+')" stroke-width="'+width+'" stroke-linecap="round"/>';
      const label=(a,b,text,c='fg')=>'<text x="'+a+'" y="'+b+'" fill="var(--al-'+c+')" font-size="15" text-anchor="middle">'+text+'</text>';
      let g=label(x(0),20,'A')+label(x(1),20,'B')+label(160,20,'时间向下','muted');
      for(const i of [0,1,2]){
        g+=line(x(0),y(i),x(1),y(i),'line',1)+label(20,y(i)+5,['0','τ','2τ'][i],'muted');
      }
      for(const end of [0,1])g+=line(x(end),y(0),x(end),y(2),'edge',1.5);
      const end=[0,lag,collision,1,arrival][step];
      const a=Math.min(1,end),b=Math.min(1,end-lag);
      g+=line(x(0)-6,y(0),x(0)-6,y(Math.min(T/tau,2)),'done',5);
      g+=line(x(0),y(0),x(a),y(a),'done',3);
      if(step>=1)g+=line(x(1),y(lag),x(1-b),y(lag+b),'hot',3);
      if(step>=2){
        const cx=x(collision),cy=y(collision);
        g+=line(cx-6,cy-6,cx+6,cy+6,'bad',4)+line(cx-6,cy+6,cx+6,cy-6,'bad',4);
      }
      if(step>=3)g+=label(290,y(1)+5,'检测','bad');
      if(step===4)g+=label(99,y(arrival)+18,T>=tau*arrival?'检测':'已发完',T>=tau*arrival?'ok':'bad');
      frames.push({title,note,view:svg(320,222,g)+row('时延',['τ = '+fmt(tau)+' μs','发送 '+fmt(T)+' μs'])});
    }
    show(0,'A 开始发帧','按半双工以太网的 512 比特争用期建模。蓝色竖条是 A 计划发送的时间，图中最多显示 2τ。');
    show(1,'B 在 '+fmt(lag*tau)+' μs 开始发送','蓝色斜线表示 A 信号的前沿。B 尚未听到 A，判断信道空闲。');
    show(2,'两路信号相遇','在 '+fmt(collision*tau)+' μs 发生碰撞。B 起发越迟，碰撞点越靠近 B。');
    show(3,'A 的信号抵达 B','经过一个单程传播时延，B 在 '+fmt(tau)+' μs 感知 A 的信号。');
    show(4,'B 的信号在 '+fmt(arrival*tau)+' μs 抵达 A',
      (T>=arrival*tau?'此时 A 尚在发送或恰到末尾。':'A 已发完，无法在发送期间检测到碰撞。')+'要覆盖最迟情况，至少需发送 2τ，即 512 bit（64 B）。');
    return frames;
  });

  demo('ether-backoff','截断二进制指数退避',[
    ['n','碰撞次数',[1,2,3,5,10,11,15],1],
    ['draw','示例抽签',[[0,'A 小、B 大'],[1,'A 大、B 小'],[2,'两者相同']],0]
  ],({n,draw})=>{
    const k=Math.min(n,10),size=2**k,hi=size-1;
    const a=draw===0?0:hi,b=draw===1?0:hi;
    const view=(i)=>row('参数',['n = '+n,'k = '+k,'0 … '+hi])+
      grid([[i?a:'?',i?b:'?'],[i>1?fmt(a*51.2):'·',i>1?fmt(b*51.2):'·']],
        {'0,0':'done','0,1':'done','1,0':i<3?'':a===b?'bad':a<b?'ok':'off','1,1':i<3?'':a===b?'bad':a>b?'ok':'off'},
        ['抽签 r','等待 μs'],['主机 A','主机 B']);
    return [
      {title:'计算抽签范围',note:'k = min('+n+', 10) = '+k+'，两站各自在 '+size+' 个整数中等概率取一个。',view:view(0)},
      {title:'比较两个样本',note:'A 抽到 '+a+'，B 抽到 '+b+'。这里固定一组样本，概率仍按全部组合计算。',view:view(1)},
      {title:'换算为退避时长',note:'以 10 Mb/s 以太网为例，一个时隙 51.2 μs，各自退避 r 个时隙后重新侦听。',view:view(2)},
      {title:a===b?'同时重试，再次碰撞':(a<b?'A':'B')+' 先获得发送机会',note:'假设两站同步退避且没有其他流量。抽到相同数的概率是 '+size+' / '+size**2+' = 1/'+size+'。',view:view(3)}
    ];
  });

  demo('mac-learning','交换机自学习',[
    ['initial','初始表',[[0,'空表'],[1,'已学 PC6'],[2,'全表']],0],
    ['age','老化',[[0,'不老化'],[1,'第 3 帧前全部过期']],0]
  ],({initial,age})=>{
    const frames=[],hosts=['SV1','PC4','PC5','PC6','SV3'],ports=hosts.map((_,i)=>'E'+(i+1));
    const table=hosts.map((h,i)=>initial===2||initial===1&&i===3?h:'·');
    const nodes=[['S3',50,0],...hosts.map((h,i)=>[h,25*i,100])];
    const edges=hosts.map((h,i)=>['S3',h,ports[i]]);
    function show(title,note,input=-1,output=[]){
      const colors=hosts.map((_,i)=>i===input?'hot':output.includes(i)?'done':'');
      frames.push({title,note,view:graph(nodes,edges,{height:160,edges:colors,nodes:Object.fromEntries(hosts.map((h,i)=>[h,colors[i]]))})+
        grid([table],{['0,'+input]:'hot'},[],ports)});
    }
    show('观察 S3 的五个端口','按综合题 1 的次序发帧。SV1 和 SV3 分别代表两台服务器，表格记录各端口学到的源地址。');
    [[1,3],[2,4],[3,1],[0,2],[4,3],[1,-1]].forEach(([s,d],i)=>{
      if(i===2&&age){
        table.fill('·');
        show('旧表项过期','假设经过足够长的空闲时间，之前学到的地址全部过期。');
      }
      const src=hosts[s],dst=d===-1?'广播':hosts[d];
      table[s]=src;
      show('第 '+(i+1)+' 帧 · '+src+' → '+dst,'帧从 '+ports[s]+' 进入，学习或刷新 '+src+' 与 '+ports[s]+' 的对应关系。',s);
      const port=table.indexOf(dst),flood=port===-1;
      const out=flood?range(5).filter(v=>v!==s):[port];
      show(flood?'向其余端口洪泛':'单播到 '+ports[port],
        (d===-1?'这是广播帧。':flood?'表中还没有 '+dst+'。':'已查到 '+dst+'。')+'蓝色出口为 '+out.map(v=>ports[v]).join('、')+'。',s,out);
    });
    return frames;
  });

  demo('stp-tree','STP 选根与端口角色',[
    ['root','最小桥 ID',['S1','S2','S3'],'S1'],
    ['cost','S1—S3 开销',[[4,'4'],[19,'19'],[100,'100'],[0,'链路断开']],4]
  ],({root,cost})=>{
    const names=['S1','S2','S3'], nodes=[['S1',50,0],['S2',0,100],['S3',100,100]];
    const edges=[['S1','S2',4],['S2','S3',19],['S1','S3',cost]].filter(e=>e[2]);
    const dist={S1:Infinity,S2:Infinity,S3:Infinity},parent={},frames=[];
    dist[root]=0;
    for(let round=0;round<2;round++)for(const [a,b,w] of edges){
      if(dist[a]+w<dist[b]){dist[b]=dist[a]+w;parent[b]=a;}
      if(dist[b]+w<dist[a]){dist[a]=dist[b]+w;parent[a]=b;}
    }
    const dp=edges.map(([a,b])=>dist[a]<dist[b]||dist[a]===dist[b]&&a<b?a:b);
    const block=edges.findIndex(([a,b])=>parent[a]!==b&&parent[b]!==a);
    function show(stage,title,note){
      const states={},colors={};
      const roles=edges.map(([a,b],i)=>[a,b].map((v,j)=>{
        const other=j===0?b:a;
        const role=stage>=2&&parent[v]===other?'RP':stage>=3&&dp[i]===v?'DP':stage===4?'阻塞':'·';
        states[i+','+(j+1)]=role==='RP'?'done':role==='DP'?'ok':role==='阻塞'?'bad':'';
        return role;
      }));
      edges.forEach((_,i)=>{colors[i]=i===block?(stage===4?'bad':''):stage>=2?'done':'';});
      const labels=Object.fromEntries(names.map(n=>[n,n===root&&stage?'根桥':stage>=2?'开销'+dist[n]:'']));
      frames.push({title,note,view:graph(nodes,edges,{height:192,labels,edges:colors,nodes:stage?{[root]:'ok'}:{}})+
        grid(roles.map((r,i)=>[edges[i].slice(0,2).join('–'),...r]),states,[],['链路','前端桥','后端桥'])});
    }
    show(0,'读取链路开销',cost?'三个交换机之间有环，先按桥 ID 选出根桥。':'S1 到 S3 的直连已断开，观察协议重新收敛后的端口。');
    show(1,'根桥为 '+root,'设 '+root+' 的桥 ID 最小，另两台仍按编号从小到大排列。');
    show(2,'选根端口 RP',names.filter(n=>n!==root).map(n=>n+' 通过 '+parent[n]+' 到根，开销 '+dist[n]).join('。')+'。');
    show(3,'选指定端口 DP','每条链路上，到根开销低的一端胜出。若相等，再比较桥 ID。');
    if(block<0)show(4,'所有端口都参与转发','只剩两条链路，没有冗余端口需要阻塞。');
    else{
      const [a,b]=edges[block],blocked=dp[block]===a?b:a;
      show(4,'阻塞 '+blocked+' 通往 '+dp[block]+' 的端口','该端口既非 RP 也非 DP。红色链路仍然存在，但不再转发普通数据帧。');
    }
    return frames;
  });

  demo('vlan-tag','802.1Q 跨交换机转发',[
    ['vid','B 所属 VLAN',[10,20],10],
    ['allowed','干道放行',[[1,'10 和 20'],[0,'仅 20']],1]
  ],({vid,allowed})=>{
    const frames=[],events=[];
    function show(title,note,event,tag=false){
      if(event) events.push(event);
      frames.push({title,note,view:flow(['A','SW1','SW2','B'],events)+
        row('帧结构',['目的','源',...(tag?['VID 10']:[]),'类型','载荷','FCS'],tag?{2:'hot'}:{})});
    }
    show('A 从 VLAN 10 发出广播','两台交换机的主机端口都为 Access，Trunk 对放行的 VLAN 打标。B 属于 VLAN '+vid+'。');
    show('从接入口确定 VLAN','普通帧进入 SW1，按接入口的 PVID 归入 VLAN 10。',[0,1,'无标签','hot']);
    if(!allowed){
      show('干道未放行 VLAN 10','SW1 不会把这帧送上干道，SW2 和 B 均收不到。',[1,1,'禁止转发']);
      return frames;
    }
    show('加上 4 字节标签','在源 MAC 与类型字段之间插入 802.1Q 标签，VID 为 10，并重新计算 FCS。',[1,2,'VID 10','hot'],true);
    show('SW2 检查标签','SW2 根据 VID 把广播限制在 VLAN 10 内，检查 B 的接入口是否属于该 VLAN。',[2,2,'查 VLAN 10'],true);
    if(vid===10)show('剥标后交给 B','B 属于 VLAN 10，SW2 去掉标签，重算 FCS，从接入口发出普通帧。',[2,3,'无标签','ok']);
    else show('B 收不到广播','B 属于 VLAN 20，SW2 不会从 B 所在端口转发这帧。',[2,2,'端口不匹配'],true);
    return frames;
  });
})();

(() => {
  const {demo,row,grid}=window.NetLab;
  demo('crc-frame','CRC 帧校验',[
    ['data','数据',['10011101','101110','110101'],'10011101'],
    ['g','除数',['1001','10011','1101'],'1001'],
    ['error','传输情况',[[0,'正常'],[3,'第 3 位翻转']],0]
  ],({data,g,error})=>{
    const frames=[],n=g.length-1;
    function divide(bits,send){
      const a=Array.from(bits,Number);
      for(let i=0;i<data.length;i++){
        const top=a[i],marks={},prev=a.slice();
        const mask=a.map((_,j)=>j>=i&&j<i+g.length?top*Number(g[j-i]):'');
        for(let j=i;j<i+g.length;j++){
          a[j]^=mask[j];
          marks['1,'+j]='hot';
          marks['2,'+j]='done';
        }
        frames.push({title:(send?'发送端':'接收端')+' · 对齐第 '+(i+1)+' 位',
          note:top?'首位为 1，对齐除数 '+g+' 逐位异或。':'首位为 0，这一段同全零异或，数值不变。',
          view:row(send?'补零后':'收到',[bits])+grid([prev,mask,a],marks,['原','⊕','得'])});
      }
      return a.slice(-n).join('');
    }
    const check=divide(data+'0'.repeat(n),true);
    const code=data+check,wire=Array.from(code);
    frames.push({title:'在数据末尾拼接 '+n+' 位余数',note:'计算时补的零由余数 '+check+' 替代。',view:row('发送',[data,check],['done','hot'])});
    if(error)wire[error-1]=wire[error-1]==='1'?'0':'1';
    const rem=divide(wire.join(''),false),ok=!rem.includes('1');
    frames.push({title:ok?'余数为零，校验通过':'余数非零，发现传输差错',note:ok?'本次没有检测到差错。':'第 3 位在传输中翻转，接收端丢弃该帧。',view:row('发送',[code])+row('接收',[wire.join('')])+row('余数',[rem],[ok?'ok':'bad'])});
    return frames;
  });
})();
