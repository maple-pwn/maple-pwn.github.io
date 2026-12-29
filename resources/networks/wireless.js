(() => {
  const {demo, row, grid, graph, flow}=window.NetLab;

  demo('wifi-roam','跨 AP 漫游',[
    ['scan','扫描方式',[[0,'被动扫描'],[1,'主动扫描']],1],
    ['rssi','AP2 信号 (dBm)',[-78,-69,-64,-52],-64],
    ['gap','切换门限 (dB)',[5,10],5]
  ],({scan,rssi,gap})=>{
    const events=[],frames=[];
    let association='AP1',port='AP1';
    function show(title,note,event){
      events.push(event);
      frames.push({title,note,view:flow(['手机','AP1','AP2','交换机'],events)+
        row('当前关联',[association],{0:'hot'})+row('转发表',['手机 → '+port],{0:'done'})});
    }
    show('手机仍连接 AP1','假设两个 AP 在同一 ESS 和子网，手机的简化切换策略要求新信号至少强 '+gap+' dB。',[1,0,'AP1 · −72 dBm']);
    if(scan) show('主动探测','手机广播探测请求，图中只画 AP2 这一侧。',[0,2,'Probe Request','hot']);
    const delta=rssi+72;
    show('比较 AP2 和 AP1','AP2 为 '+rssi+' dBm，比 AP1 '+(delta>=0?'强 ':'弱 ')+Math.abs(delta)+' dB。',[2,0,scan?'Probe Response':'Beacon','hot']);
    if(delta<gap){
      show('没有达到切换门限','手机保留旧关联，交换机仍把数据送往 AP1。',[3,1,'下行帧']);
      show('仍从 AP1 接收','可以提高 AP2 的信号强度，观察什么时候发生重新关联。',[1,0,'转交手机','ok']);
      return frames;
    }
    show('选择 AP2','信号差达到门限，手机完成必要的认证后发出重新关联请求。',[0,2,'重新关联请求','hot']);
    association='AP2';
    show('新关联建立','AP2 接受请求，有线侧还要更新手机 MAC 对应的转发端口。',[2,0,'重新关联响应','ok']);
    port='AP2';
    show('交换机重新学习','手机的数据经 AP2 进入有线网络，交换机按源 MAC 把手机对应的出端口改为 AP2。',[2,3,'源 MAC 为手机','hot']);
    show('下行数据改走 AP2','有线交换机查询更新后的表项，从连接 AP2 的端口发出。',[3,2,'下行帧']);
    show('由 AP2 交给手机','切换发生在同一子网内，手机可保留原 IP 地址。',[2,0,'转交手机','ok']);
    return frames;
  });

  demo('wifi-backoff','CSMA/CA 冻结与恢复',[
    ['a','A 抽到的时隙',[0,1,2,3,4,5,6,7],4],
    ['b','B 抽到的时隙',[0,1,2,3,4,5,6,7],7]
  ],({a,b})=>{
    const frames=[],history=[],ticks=[a,b],names=['A','B'];
    let slots=0;
    function show(title,note,state,marks){
      history.push(ticks.slice());
      const recent=history.slice(-6),colors={};
      const values=names.map((name,i)=>recent.map((v,j)=>{
        colors[i+','+j]=j===recent.length-1?marks[i]:'off';
        return v[i];
      }));
      frames.push({title,note,view:grid(values,colors,names,recent.map((_,i)=>history.length-recent.length+i+1))+
        row('信道',[state],{0:state==='空闲'?'ok':'hot'})+row('累计空闲时隙',[slots])});
    }
    show('两站都需要退避','沿用讲义的首次退避范围 0 到 7，假设两站互相听得到，且各有一帧待发。表头为步骤号。','忙',['hot','hot']);
    show('信道空闲满 DIFS','进入争用。倒计时只占用之后的空闲时隙，DIFS 本身不扣减计数。','空闲',['done','done']);
    while(ticks[0]>0&&ticks[1]>0){
      ticks[0]--; ticks[1]--; slots++;
      show('第 '+slots+' 个空闲时隙结束','两站都听到空闲，退避计数各减 1。','空闲',ticks.map(t=>t?'done':'hot'));
    }
    if(ticks[0]===ticks[1]){
      show('两站同时发帧，发生碰撞','两站同时归零，都开始发送。未收到 ACK 后需要扩大竞争窗口，重新退避。','碰撞',['bad','bad']);
      return frames;
    }
    const first=ticks[0]===0?0:1,other=1-first,src=names[first],wait=names[other];
    show(src+' 开始发送，'+wait+' 冻结','从数据帧到 SIFS 再到 ACK，'+wait+' 的计数一直保留在 '+ticks[other]+'。',src+' 发送 → SIFS → ACK',ticks.map(t=>t?'hot':'ok'));
    ticks[first]='—';
    show('信道再次空闲满 DIFS',src+' 已发完。'+wait+' 还要等 '+ticks[other]+' 个空闲时隙，继续原来的倒计时。','空闲',ticks.map(t=>t==='—'?'off':'hot'));
    while(ticks[other]>0){
      ticks[other]--;slots++;
      show('第 '+slots+' 个空闲时隙结束',wait+' 的计数减至 '+ticks[other]+'。','空闲',ticks.map(t=>t==='—'?'off':'hot'));
    }
    show(wait+' 获得发送机会','两站按 '+src+'、'+wait+' 的顺序发送。退避共用 '+slots+' 个空闲时隙，另计帧传输和帧间间隔。',wait+' 发送 → SIFS → ACK',ticks.map(t=>t==='—'?'off':'ok'));
    return frames;
  });

  demo('wifi-hidden','隐蔽站与暴露站',[
    ['mode','场景',[[0,'隐蔽站 · 直接发送'],[1,'隐蔽站 · 预约成功'],[2,'隐蔽站 · RTS 同发'],[3,'暴露站 · 推迟发送']],0]
  ],({mode})=>{
    const exposed=mode===3,names=exposed?['A','B','C','D']:['A','B','C'];
    const nodes=names.map((v,i)=>[v,i*100/(names.length-1),50]);
    const frames=[];
    function show(title,note,edges,labels,marks={}){
      frames.push({title,note,view:graph(nodes,edges,{directed:true,height:128,labels,nodes:marks,edges:edges.map(e=>e[3]||'done')})+
        row('可互听',exposed?['A ↔ B','B ↔ C','C ↔ D']:['A ↔ B','B ↔ C'])});
    }
    show('先看相邻站点','模型中只有相邻的两站能互相听到。'+(exposed?'考虑 B → A 和 C → D 两路数据。':'A 和 C 都要发给 B，却听不到彼此。'),[],{});
    if(exposed){
      show('B 把数据发给 A','B 的信号也能到达 C，C 因此听到忙。',[['B','A','DATA']],{C:'听到忙'},{C:'hot'});
      show('C 暂不发往 D','按当前覆盖范围，B 的信号到不了 D，C 的信号也到不了 A。',[['B','A','DATA'],['C','D','等待','off']],{A:'接收',C:'等待'},{C:'hot'});
      show('暴露站失去一次并发机会','只考虑数据接收阶段，两路可以互不干扰。C 因侦听到 B 而推迟发送。',[['B','A','DATA']],{C:'暴露站'},{C:'hot'});
    }else if(mode===1){
      show('A 先向 B 请求预约','假设 A 的 RTS 先到，C 在 B 回复 CTS 前没有开始发送。',[['A','B','RTS','hot']],{C:'听不到 A'});
      show('C 也听见 B 的 CTS','CTS 发给 A，C 也能听到它携带的剩余预约时间，于是设置 NAV。',[['B','A','CTS'],['B','C','旁听','off']],{C:'NAV > 0'},{C:'hot'});
      show('A 发送，C 暂缓','C 听不到 A 的数据，但在预约时间内保持静默，B 能完整收到数据。',[['A','B','DATA','ok']],{C:'等待'},{B:'ok'});
      show('B 返回 ACK','预约结束，C 在满足帧间间隔与退避条件后可参与争用。',[['B','A','ACK','ok']],{C:'NAV = 0'},{A:'ok'});
    }else{
      const type=mode?'RTS':'DATA';
      show('A 和 C 都听到空闲','假设两站同时结束退避，都决定发送 '+type+'。',[],{A:'就绪',C:'就绪'},{A:'hot',C:'hot'});
      show('两个 '+type+' 在 B 处重叠','若 B 无法从叠加信号中解出任意一帧，本次发送失败。',[['A','B',type,'bad'],['C','B',type,'bad']],{B:'碰撞'},{B:'bad'});
      show('等不到 '+(mode?'CTS':'ACK')+'，进入退避',mode?'预约请求本身也会碰撞，损耗的是短 RTS 的发送时间。':'两站都已发完长数据帧，超时后再分别退避。',[],{A:'超时',B:'未解码',C:'超时'},{B:'bad'});
    }
    return frames;
  });

  demo('wifi-nav','RTS/CTS 与 NAV 倒计时',[
    ['data','数据帧 (μs)',[80,200,600],200],
    ['gap','SIFS (μs)',[10,16],10],
    ['lost','ACK',[[0,'正常到达'],[1,'途中丢失']],0]
  ],({data,gap,lost})=>{
    const frames=[],events=[],durations=['·','·','·','·'];
    const total=3*gap+30+data+30;
    let elapsed=0;
    function show(title,note,event,index){
      events.push(event);
      durations[index]=total-elapsed;
      const time=total-elapsed;
      frames.push({title,note,view:flow(['发送端 A','接收端 B'],events)+
        grid([durations],{['0,'+index]:'hot'},[],['RTS','CTS','DATA','ACK'])+
        row('旁听站 NAV',['听到 RTS 的站 '+time,'仅听到 CTS 的站 '+(index?time:'—')])});
    }
    show('A 发 RTS，预约 '+total+' μs','表中单位为 μs。以 RTS 结束为零点，余下 3 个 SIFS、30 的 CTS、'+data+' 的数据帧和 30 的 ACK。',[0,1,'RTS · '+total+' μs','hot'],0);
    elapsed+=gap+30;
    show('B 等待 SIFS 后回 CTS','经过 '+gap+' + 30 = '+elapsed+' μs。只听到 CTS 的邻站此时也设置 NAV，两个倒计时对齐。',[1,0,'CTS · '+(total-elapsed)+' μs'],1);
    elapsed+=gap+data;
    show('A 发送 DATA','再经过 '+gap+' + '+data+' μs。DATA 的 Duration 从本帧末尾算起，只预留一个 SIFS 和 ACK 的时间。',[0,1,'DATA · '+(total-elapsed)+' μs'],2);
    elapsed+=gap+30;
    show('预约到期，NAV 归零',lost?'B 已经发送 ACK，但 A 没有收到。预约照常结束，A 超时后要退避重传。':'B 发回最后的 ACK，持续期为 0。旁听站都等到这一刻才结束预约。',[1,0,'ACK · 0 μs',lost?'bad':'ok'],3);
    return frames;
  });

  demo('wifi-address','802.11 地址字段',[
    ['path','数据路径',[[0,'A → AP → B'],[1,'A → AP → 有线 C'],[2,'A → AP1 → AP2 → B'],[3,'A → B 自组网']],0],
    ['reverse','方向',[[0,'正向'],[1,'反向']],0]
  ],({path,reverse})=>{
    const hosts=[['A','AP','B'],['A','AP','C'],['A','AP1','AP2','B'],['A','B']][path];
    const route=reverse?hosts.slice().reverse():hosts.slice();
    const src=route[0],dst=route.at(-1),frames=[],events=[];
    const ap=h=>h.startsWith('AP');
    function show(title,note,view){
      frames.push({title,note,view:flow(hosts,events)+view});
    }
    const endpoints=row('端到端 MAC',['源 '+src,'目的 '+dst]);
    show('路径 '+route.join(' → '),'假设所有终端属于同一个二层网络。先确定源和目的，再逐跳查看实际发送与接收设备。',endpoints);
    for(let i=1;i<route.length;i++){
      const tx=route[i-1],rx=route[i],from=hosts.indexOf(tx),to=hosts.indexOf(rx);
      if(tx==='C'||rx==='C'){
        events.push([from,to,'以太网','ok']);
        show(tx+' → '+rx+' 使用以太网','有线段使用源和目的两个 MAC 地址，AP 做透明转发。',row('以太网帧',['目的 '+dst,'源 '+src],['done','ok']));
        continue;
      }
      const t=Number(ap(rx)),f=Number(ap(tx));
      const third=t?dst:f?src:'BSSID';
      const fourth=t&&f?src:'—';
      const kind=t&&f?'WDS':t?'上行':f?'下行':'自组网';
      events.push([from,to,kind+' · '+t+f,'hot']);
      const header=row('标志',['To DS = '+t,'From DS = '+f]);
      show(tx+' → '+rx+' 的无线一跳','地址 1 是接收设备 '+rx+'，地址 2 是发送设备 '+tx+'。',header+
        grid([[rx,tx,'·','·']],{'0,0':'hot','0,1':'hot'},[],['地址 1','地址 2','地址 3','地址 4']));
      show('填入'+kind+'帧的其余地址',
        t&&f?'两个 AP 都是中继。地址 3 保存最终目的 '+dst+'，地址 4 保存原始源 '+src+'。':
          t?'上行帧把最终目的 '+dst+' 放在地址 3。':f?'下行帧把原始源 '+src+' 放在地址 3。':'普通自组网没有 AP，地址 3 为 BSSID，不需要地址 4。',
        header+grid([[rx,tx,third,fourth]],{'0,2':'done','0,3':fourth==='—'?'off':'ok'},[],['地址 1','地址 2','地址 3','地址 4']));
      events.at(-1)[3]='done';
    }
    show('到达 '+dst,'共经过 '+(route.length-1)+' 段链路，源和目的 MAC 仍对应 '+src+' 和 '+dst+'。',endpoints);
    return frames;
  });

  demo('mobile-ip','移动 IP 与三角路由',[
    ['direct','选路',[[0,'归属代理转发'],[1,'通信端直接选路']],0],
    ['care','转交地址',[[0,'外地代理地址'],[1,'移动站自有地址']],0]
  ],({direct,care})=>{
    const frames=[],events=[],via=care?3:2,endpoint=care?'MN':'FA';
    const actors=['通信者 CN','归属 HA','外地 FA','移动站 MN'];
    function show(title,note,event,destinations){
      events.push(event);
      frames.push({title,note,view:flow(actors,events)+row('地址',destinations,{0:'done',1:'hot'})});
    }
    const binding=['永久地址','COA 在 '+endpoint];
    show('MN 从归属网移到外地',care?'MN 在外地获得一个本机转交地址，将自行解封装。':'MN 使用外地代理 FA 的地址作为转交地址，FA 负责解封装。',[3,3,'取得 COA'],binding);
    if(!care) show('经 FA 注册','MN 把注册请求交给外地代理，准备通知归属代理 HA。',[3,2,'请求注册'],binding);
    show('归属代理记录当前位置','HA 建立永久地址到当前 COA 的绑定，图中省略注册应答。',[via,1,'注册 COA','hot'],binding);
    if(direct){
      show('CN 侧查询当前位置','按课件的直接选路模型，通信端需要具备查询和封装能力。',[0,1,'查询位置','off'],binding);
      show('CN 侧取得 COA','接下来的数据可以直接走向转交地址。移动站再换网络时，缓存的位置也要更新。',[1,0,'返回 COA','off'],binding);
    }else{
      show('CN 仍向永久地址发包','普通 IP 路由把数据送到归属网，由 HA 截获。',[0,1,'原数据报'],['目的为永久地址']);
    }
    show('封装后送往 '+endpoint,'内层仍写永久地址，外层以 COA 为目的地址。隧道终点是 '+endpoint+'。',[direct?0:1,via,'IP 隧道','hot'],['内层 → 永久地址','外层 → COA']);
    if(!care)show('FA 去掉外层首部','外地代理把原数据报转交给移动站。',[2,3,'原数据报','ok'],['目的为永久地址']);
    else show('MN 去掉外层首部','隧道直接终止于移动站，移动站取出内层数据报。',[3,3,'自行解封装','ok'],['目的为永久地址']);
    show('MN 直接回复 CN','假设被访网络允许直接回包。'+(direct?'查询位置后，两个方向的数据都绕开了 HA。':'去程经 HA，回程直接送 CN，形成三角路由。'),[3,0,'回包','ok'],['源为永久地址','目的为 CN']);
    return frames;
  });
})();
