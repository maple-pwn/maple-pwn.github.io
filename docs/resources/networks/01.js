(() => {
  const {demo,grid,flow,svg,row,plot}=window.NetLab;
  const seq=n=>Array.from({length:n},(_,i)=>i);
  const f=n=>Number(n.toFixed(4));
  const label=(x,y,t,color='fg',anchor='middle')=>'<text x="'+x+'" y="'+y+'" font-size="14" fill="var(--al-'+color+')" text-anchor="'+anchor+'">'+t+'</text>';
  const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="var(--al-'+c+')"/>';

  demo('switching','分组交换流水线',[
    ['n','分组数',[1,2,3,5,8],5],
    ['rate','链路速率（Mbps）',[1.5,3,7.5],1.5],
    ['delay','单段传播（ms）',[1,10,50],10]
  ],({n,rate,delay})=>{
    const d=delay/1000,s=7.5/rate/n,total=(n+2)*s+3*d;
    const frames=[];
    for(let k=0;k<=n+2;k++) {
      const time=k*s+Math.min(3,k)*d, delivered=Math.max(0,k-2);
      let g='';
      ['A → R1','R1 → R2','R2 → B'].forEach((name,j)=>{
        const y=12+46*j;
        g+=label(0,y+19,name,'muted','start');
        for(let i=0;i<n;i++) {
          const t=i*s+j*(s+d),scale=252/total,x=77+t*scale,w=s*scale;
          const color=t+s+d<=time+1e-7?'done':t<time-1e-7?'hot':'soft';
          g+=rect(x,y,w-2,29,color)+label(x+w/2-1,y+20,i+1,color==='soft'?'muted':'bg');
        }
      });
      const x=77+252*time/total;
      g+='<path d="M'+x+' 2V145" stroke="var(--al-hot)" stroke-width="2"/>'+label(77,164,'0 s','muted')+label(330,164,f(total)+' s','muted','end');
      const end=k===n+2;
      frames.push({title:k?'经过 '+f(time)+' s，目的端收到 '+delivered+' 组':'7.5 Mbit 报文经过两台路由器',
        note:k===0?'每组发送需 '+f(s)+' 秒。横条表示发送时间，右移的竖线表示当前时刻。忽略首部、处理与排队时延。':
          end?'分组耗时为 ('+n+' + 2) × '+f(s)+' + 3 × '+d+' 秒。电路交换另计 0.2 秒建连。':
          k<3?'第一组刚到 R'+k+'。整组到齐后才能往下一段转发。':'第一组到达 B 后，流水线每隔 '+f(s)+' 秒再交付一组。',
        view:svg(336,171,g)+grid([[f(.2+n*s+3*d),f(3*(n*s+d)),end?f(total):'…']],{'0,2':end?'ok':'hot'},['秒'],['电路','报文','分组'])});
    }
    return frames;
  });

  demo('delay-parts','四种时延',[
    ['r','速率（Mbps）',[1,10,100,1000],100],
    ['km','链路长度',[[.1,'100 m'],[10,'10 km'],[1000,'1,000 km']],.1],
    ['wait','前方排队帧数',[0,1,3,8],0]
  ],({r,km,wait})=>{
    const t=12000/r,p=km*5,values=[10,t*wait,t,p],sum=values.reduce((a,b)=>a+b,0);
    const names=['处理','排队','发送','传播'];
    const notes=['设路由器检查首部用时 10 μs。帧长为 1500 B，传播速率取每秒 2 亿米。','前方有 '+wait+' 个等长帧，等待 '+wait+' × '+t+' μs。','把 12000 bit 全部推入链路，耗时 12000 ÷ '+r+' = '+t+' μs。','末比特还要在链路上传播 '+p+' μs。改变带宽不会改变这一项。'];
    return seq(5).map(i=>{
      let g='';
      values.forEach((v,j)=>{
        const y=j*37,c=i===j?'hot':i<j?'off':'done';
        g+=label(3,y+22,names[j],'fg','start')+rect(46,y+7,190,19,'soft')+rect(46,y+7,v*190/Math.max(...values),19,c)+label(332,y+22,v+' μs','fg','end');
      });
      return {title:i<4?names[i]+'时延 '+values[i]+' μs':'总时延 '+f(sum)+' μs',
        note:notes[i]||names[values.indexOf(Math.max(...values))]+'耗时最长，占总时延的 '+(100*Math.max(...values)/sum).toFixed(1)+'%。',
        view:svg(336,148,g)+row('已累计',[f(values.slice(0,i+1).reduce((a,b)=>a+b,0))+' μs'],[i===4?'ok':'hot'])};
    });
  });

  demo('in-flight','时延带宽积',[
    ['rate','链路速率（Mbps）',[10,100,1000],100],
    ['delay','单程传播（ms）',[1,5,20,80],5]
  ],({rate,delay})=>{
    const capacity=rate*delay*1000;
    return seq(7).map(i=>{
      const t=i*delay/4,bits=Math.min(i/4,1)*capacity;
      let g=rect(20,37,296,38,'soft');
      for(let j=0;j<Math.min(4,i);j++) g+=rect(22+74*j,39,70,34,j===0?'hot':'done');
      g+=label(20,22,'发送端','muted','start')+label(316,22,'接收端','muted','end')+label(168,101,'在途 '+bits+' bit');
      return {title:t+' ms · '+(i<4?'链路尚未填满':i===4?'首比特到达':'持续收发'),
        note:i<4?'连续发送，每一格代表 '+capacity/4+' bit。传播时延未过，接收端还未收到首比特。':
          i===4?'单程时延带宽积为 '+rate+' Mbps × '+delay+' ms = '+capacity+' bit。':'每进入一格数据，就有一格到达对端。在途数据量保持不变。',
        view:svg(336,114,g)+row('已发送',[capacity*i/4+' bit'])+row('已到达',[Math.max(0,i-4)*capacity/4+' bit'])};
    });
  });

  demo('queue-load','利用率与平均时延',[
    ['limit','目标利用率',[[.5,'50%'],[.8,'80%'],[.9,'90%'],[.95,'95%'],[.99,'99%']],.9],
    ['base','空载时延（ms）',[1,5,10],1]
  ],({limit,base})=>{
    const values=seq(11).map(i=>base/(1-limit*i/10));
    return values.map((v,i)=>({title:'利用率 '+f(limit*i*10)+'% · 平均时延 '+f(v)+' ms',
      note:i?'按本节简化排队模型，时延为 '+base+' ÷ (1 − '+f(limit*i/10)+')，约为空载的 '+f(v/base)+' 倍。':'固定空载时延，逐步增加负载。横轴 10 等分，每一步提高 '+f(limit*10)+' 个百分点。',
      view:plot(values.slice(0,i+1),{count:11,max:Math.ceil(values.at(-1)),x:'负载步数',y:'平均时延 / ms',start:0})+row('当前负载',[f(limit*i*10)+'%'])}));
  });

  demo('encapsulation','逐层封装与拆包',[
    ['payload','应用数据（B）',[100,512,1400],100],
    ['transport','传输协议',['TCP','UDP'],'TCP'],
    ['hops','中间设备',[[0,'同一交换机'],[1,'交换机和路由器']],1]
  ],({payload,transport,hops})=>{
    const h=transport==='TCP'?20:8, app=transport==='TCP'?'HTTP':'数据';
    const frames=[],units=[[app,payload]];
    function save(title,note,hot=[]) {
      const size=units.reduce((s,x)=>s+x[1],0);
      const marks=units.map((_,i)=>hot.includes(i)?'hot':'done');
      frames.push({title,note,view:row('当前路径',['主机 A','交换机',...(hops?['路由器']:[]),'主机 B'])+
        grid([units.map(u=>u[1])],Object.fromEntries(marks.map((c,i)=>['0,'+i,c])),['字节'],units.map(u=>u[0]))+
        row('合计',[size+' B','载荷占 '+(payload*100/size).toFixed(1)+'%'],['ok'])});
    }
    save('应用层交付数据','按无选项首部计算，不计前导码与帧间间隔。',[0]);
    units.unshift([transport,h]); save('加上传输层首部',transport+' 首部占 '+h+' B，用端口号区分进程。',[0]);
    units.unshift(['IP',20]);save('加入 IPv4 首部','IP 首部 20 B，写入源和目的 IP 地址。',[0]);
    const wrap=()=>{units.unshift(['以太网',14]);units.push(['FCS',4]);};
    const strip=()=>{units.shift();units.pop();};
    wrap();save('封装成以太网帧','首部 14 B，帧尾 FCS 为 4 B。目的 MAC 指向'+(hops?'下一跳路由器。':'主机 B。'),[0,4]);
    save('交换机转发','交换机学习源 MAC，查目的 MAC 决定出端口。这里不涉及 VLAN 标签。',[0]);
    if(hops){
      strip();save('路由器取出 IP 数据报','去掉本跳帧头帧尾，查路由表，TTL 减 1 并更新 IP 首部检验和。',[0]);
      wrap();save('路由器重新封帧','源、目的 MAC 均换成本跳地址。未做 NAT，端到端 IP 地址不变。',[0,4]);
    }
    strip();save('主机 B 检查帧','帧校验通过，取出 IPv4 数据报。',[0]);
    units.shift();save('交给 '+transport,'按 IPv4 的协议字段交给传输层。',[0]);
    units.shift();save('交给目的进程','去掉传输层首部，应用收到最初的 '+payload+' B。',[0]);
    return frames;
  });

  demo('two-armies','最后一封确认',[
    ['n','成功送达的信件数',[1,2,3,4,5],2],
    ['drop','下一封信',[[1,'途中失落'],[0,'成功送达']],1]
  ],({n,drop})=>{
    const events=[],frames=[];
    for(let i=0;i<=n;i++) {
      const a=i%2,b=1-a,lost=i===n&&drop;
      events.push([a,b,i?'确认第 '+i+' 封信':'约定进攻时间',lost?'bad':'done']);
      frames.push({title:'第 '+(i+1)+' 封信'+(lost?'未送达':'已送达'),
        note:lost?'收信方没有收到新消息。寄信方也无法判断这封确认信是否送达。':'即使信使已经抵达，寄信方仍无法仅靠寄出这封信知道对方收到了它。',
        view:flow(['甲方','乙方'],events)});
    }
    frames.push({title:'再加一次确认能解决吗',note:'每增加一封确认，就多一封可能丢失的最后消息。有限次往返无法保证双方都确信对方已知。',view:flow(['甲方','乙方'],events)});
    return frames;
  });
})();
