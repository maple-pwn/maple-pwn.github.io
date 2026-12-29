(() => {
  const {demo,flow,row,grid,svg,plot}=window.NetLab;
  const seq=n=>Array.from({length:n},(_,i)=>i);
  const fmt=n=>Number(n.toFixed(3));
  const hex=n=>'0x'+n.toString(16).toUpperCase().padStart(4,'0');

  demo('port-mux','端口复用与分用',[
    ['app','应用',['HTTP','DNS','SMTP'],'HTTP'],['port','客户端端口',[49152,51000,60008],49152]
  ],({app,port})=>{
    const [proto,dst]=({HTTP:['TCP',80],DNS:['UDP',53],SMTP:['TCP',25]})[app];
    const events=[],frames=[];
    const send=(a,b,msg,note,reverse=false)=>{
      events.push([a,b,msg,reverse?'ok':'done']);
      frames.push({title:msg,note,view:flow(['进程','传输层','对端','服务'],events)+
        row(proto+' 端口',reverse?[dst,'→',port]:[port,'→',dst],{2:'hot'})});
    };
    send(0,1,'交给 '+proto,app+' 本次使用 '+proto+'，本机临时端口为 '+port+'。');
    send(1,2,'发往端口 '+dst,'不同进程可同时使用同一个 IP 地址，首部中的端口帮助对端区分服务。');
    send(2,3,'分用给 '+app,'收到'+proto+' 报文，按目的端口 '+dst+(proto==='TCP'?' 和连接四元组找到相应连接。':' 找到对应套接字。'));
    send(3,2,'服务返回应答','应答的源端口是服务端口 '+dst+'，目的端口改成 '+port+'。',true);
    send(2,1,'应答返回本机','源和目的地址也随方向互换。',true);
    send(1,0,'应用收到应答','只有对应的套接字收到这次应答。',true);
    return frames;
  });

  demo('udp-sum','UDP 反码检验和',[
    ['msg','数据',['TESTING','TEST','HELLO'],'TESTING'],
    ['port','目的端口',[13,53,5000],13]
  ],({msg,port})=>{
    const frames=[],len=8+msg.length;
    const words=[0x9913,0x0868,0xAB03,0x0E0B,17,len,1087,port,len,0];
    for(let i=0;i<msg.length;i+=2) words.push((msg.charCodeAt(i)<<8)+(msg.charCodeAt(i+1)||0));
    let sum=0;
    words.forEach((word,i)=>{
      const old=sum,tmp=sum+word;
      sum=(tmp&65535)+(tmp>>>16);
      const part=i<6?'伪首部':i<10?'UDP 首部':'数据';
      frames.push({title:part+' · 第 '+(i+1)+' 个 16 位字',note:tmp>65535?'和为 '+hex(tmp)+'，最高位溢出，低 16 位再加 1。':
        i===words.length-1&&msg.length%2?'数据为奇数字节，仅在计算时补一个零字节。':(i===9?'检验和字段先置零。':'将当前字加入累加器，本次不需要回卷。'),
        view:row('累加',[hex(old),'+',hex(word)],{2:'hot'})+row('反码和',[hex(sum)],['done'])+
          row('UDP 长度',[len+' B'])});
    });
    const checksum=(~sum&65535)||65535;
    frames.push({title:'按位取反得到 '+hex(checksum),note:'接收端再把检验和加回去。结果全为 1，校验通过。',
      view:row('发送',[hex(sum),'→',hex(checksum)],{2:'hot'})+row('接收验算',[hex(sum),'+',hex(checksum),'=','0xFFFF'],{4:'ok'})});
    return frames;
  });

  demo('stop-wait','停止等待与超时重传',[
    ['mode','第一轮情况',['正常','数据丢失','确认丢失','确认迟到'],'确认丢失']
  ],({mode})=>{
    const events=[],frames=[];
    let received=0,tx=0;
    const step=(event,title,note)=>{
      events.push(event);
      frames.push({title,note,view:flow(['发送方','接收方'],events)+row('累计',['发送 '+tx+' 次','交付 '+received+' 次'],{1:'done'})});
    };
    const loss=mode==='数据丢失',late=mode==='确认迟到';
    tx++;
    step([0,1,'M1',loss?'bad':'hot'],'发送 M1',loss?'报文丢失，接收方没有收到 M1。':'发送方保留 M1 的副本，启动计时器。');
    if(!loss) {
      received++;
      step(late?[1,1,'ACK 1 延迟','hot']:[1,0,'ACK 1',mode==='确认丢失'?'bad':'done'],'接收方交付 M1',
        mode==='正常'?'确认按时返回。':'M1 已交付，发送方暂时没收到 ACK 1。');
    }
    if(mode!=='正常') {
      step([0,0,'超时','hot'],'计时器到期','发送方无法分辨是数据没到还是确认没到。');
      tx++;
      received=1;
      step([0,1,'重传 M1','hot'],'重传相同序号',loss?'接收方第一次收到 M1，向上交付。':'接收方识别出重复的 M1，不再交给上层。');
      step([1,0,'ACK 1','ok'],'ACK 1 返回','即使收到的是重复报文，也要回复确认。');
    }
    step([0,1,'M2','done'],'可以发送下一条报文','M1 一共只向上交付一次。');
    if(late)step([1,0,'迟到的 ACK 1','off'],'忽略旧确认','当前等待 ACK 2，迟到的 ACK 1 不会确认 M2。');
    return frames;
  });

  // Simulate one loss on a perfect reverse link. ACKs return at the end
  // of each burst before the sender refills its window.
  demo('arq','GBN 与 SR 丢包对照',[
    ['protocol','协议',['GBN','SR'],'GBN'],
    ['w','窗口大小',[2,3,4],4],
    ['loss','首次丢失',[[-1,'无丢包'],...[0,1,2,3,4].map(i=>[i,i+' 号分组'])],2]
  ],({protocol,w,loss})=>{
    const sr=protocol==='SR',ids=seq(5),events=[],frames=[],acked=new Set(),buffer=new Set();
    let base=0,next=0,want=0,retries=0,lost=false;
    const sent=ids.map(()=>'未发'),recv=ids.map(()=>'—');
    function show(title,note,focus=-1) {
      const marks={};
      ids.forEach(i=>{
        marks['0,'+i]=acked.has(i)?'done':i===focus?'hot':i>=base+w?'off':i>=base?'hot':'';
        marks['1,'+i]=i<want?'ok':buffer.has(i)?'done':recv[i]==='丢弃'||recv[i]==='丢失'?'bad':'';
      });
      const status=sent.map((v,i)=>acked.has(i)?'已认':i>=next&&i<base+w?'可发':v);
      frames.push({title,note,view:grid([status,recv],marks,['发送','接收'],ids)+
        flow(['发送方','接收方'],events.length?events.slice(-4):
          seq(w).map(i=>[0,1,'pkt '+i+(i===loss?' · 将丢失':' · 计划发送'),i===loss?'bad':'off']))+
        row('状态',['左沿 '+base,'期待 '+want,'重传 '+retries+' 次'],{2:'hot'})});
    }
    show('0 至 4 号分组 · 首批发送计划',protocol+' 的发送窗口为 '+w+'。'+(loss<0?'数据都能到达。':loss+' 号只在第一次发送时丢失。')+'按批发送，确认均能返回。');
    while(base<ids.length) {
      let batch;
      if(next<Math.min(base+w,ids.length)) {
        const start=next;
        next=Math.min(base+w,ids.length);
        batch=ids.slice(start,next);
        batch.forEach(i=>sent[i]='在途');
        show('发送 '+batch.join('、')+' 号','当前窗口左端为 '+base+'。'+(events.length?'窗口有了空位，可以发送新分组。':'按图中顺序发送，虚线表示计划传输。'));
      } else {
        batch=sr?[base]:ids.slice(base,next);
        retries+=batch.length;
        events.push([0,0,base+' 号超时','hot']);
        batch.forEach(i=>sent[i]='重传');
        show('超时，重传 '+batch.join('、')+' 号',sr?'逐个确认，只重传未确认的分组。':'从最早未确认的分组开始，把后面已发未确认的分组一并重传。',base);
      }
      for(const i of batch) {
        if(i===loss&&!lost) {
          lost=true;
          recv[i]='丢失';sent[i]='待认';
          events.push([0,1,'pkt '+i,'bad']);
          show(i+' 号分组丢失','接收端没有看到这个分组，仍在等待 '+want+' 号。',i);
          continue;
        }
        events.push([0,1,'pkt '+i,'hot']);
        const old=want;
        if(i===want||sr) {
          buffer.add(i); recv[i]='缓存';
          while(buffer.delete(want)) recv[want++]='已交';
        } else recv[i]='丢弃';
        const ack=sr?i:want-1;
        const label='ACK '+(ack<0?7:ack);
        const msg=i!==old?(sr?'先缓存乱序分组，单独确认 '+i+' 号。':'丢弃乱序分组，重复发送 '+label+'。'+(ack<0?'3 位序号下，0 的前一个序号为 7。':'')):
          want-old>1?'缺口补齐，连续交付 '+old+' 至 '+(want-1)+' 号。':'按序交付 '+i+' 号，返回 '+label+'。';
        show('收到 '+i+' 号分组',msg,i);
        events.push([1,0,label,i===old?'ok':'done']);
        if(sr) acked.add(i);
        else for(let j=base;j<=ack;j++) acked.add(j);
        const first=base;
        while(acked.has(base)) base++;
        if(!acked.has(i)) sent[i]='待认';
        show(label+' 返回',base===first?'窗口左沿还有缺口，保持在 '+base+'。':'窗口左沿从 '+first+' 移至 '+base+'。',i);
      }
    }
    show('交付完毕 · 重传 '+retries+' 次','5 个分组按序交付，一共发送 '+(5+retries)+' 次。保留丢包位置与窗口大小，切换协议即可比较。');
    return frames;
  });

  demo('window-rate','窗口与信道利用率',[
    ['w','发送窗口',[1,4,7,15,32,56,64],15],
    ['rtt','RTT（ms）',[20,100,540],540],
    ['a','ACK 发送（ms）',[0,1,2],1]
  ],({w,rtt,a})=>{
    const cycle=10+rtt+a,max=Math.ceil(cycle/10),frames=[];
    const sizes=[...new Set([1,Math.max(1,Math.ceil(w/2)),w,max])];
    const draw=n=>{
      const busy=Math.min(1,n*10/cycle);
      return svg(336,94,'<rect x="8" y="29" width="320" height="25" rx="5" fill="var(--al-soft)"/>'+
        '<rect x="8" y="29" width="'+320*busy+'" height="25" rx="4" fill="var(--al-done)"/>'+
        '<g fill="var(--al-muted)" font-size="14"><text x="8" y="19">发送占比 '+fmt(busy*100)+'%</text>'+
        '<text x="8" y="77">0 ms</text><text x="328" y="77" text-anchor="end">首个 ACK 到达 · '+cycle+' ms</text></g>')+
        row('窗口',[n+' 帧','发送 '+n*10+' ms','空等 '+Math.max(cycle-10*n,0)+' ms']);
    };
    frames.push({title:'从第一帧开始计时',note:'帧长 10000 bit，带宽 1 Mbps。第一帧发送用时 10 ms，加上 RTT 与确认发送时间共 '+cycle+' ms。',view:draw(1)});
    for(const n of sizes) frames.push({title:'窗口 '+n+' · 利用率 '+fmt(100*Math.min(1,n*10/cycle))+'%',
      note:'首个 ACK 到达前，窗口最多支持连续发 '+n*10+' ms。'+(n>=max?'后续帧可以接上，利用率封顶为 100%。':'剩余时间必须等待确认。'),view:draw(n)});
    frames.push({title:'选定窗口 '+w+'，满载至少需要 '+max+' 帧',note:'对 '+cycle+' ÷ 10 向上取整。只考虑传播与发送时延，假设双向链路独立且不丢帧。',view:draw(w)});
    return frames;
  });

  demo('tcp-window','TCP 发送窗口',[
    ['w','通告窗口（B）',[12,16,20,24],20],
    ['sent','首次发送（B）',[6,9,11,12],11],
    ['ack','首次确认（B）',[1,3,5],3]
  ],({w,sent,ack})=>{
    let p1=31,p2=31;
    const frames=[];
    function snap(title,note){
      const p3=p1+w;
      const parts=[[31,p1,'已确认','ok'],[p1,p2,'待确认','done'],[p2,p3,'可发送','hot'],[p3,31+w+14,'窗口外','off']];
      const scale=316/(w+14);
      let g='';
      parts.forEach(([l,r,name,c],i)=>{
        if(r>l) g+='<rect x="'+(10+(l-31)*scale)+'" y="10" width="'+((r-l)*scale-.7)+'" height="24" rx="2" fill="var(--al-'+c+')"/>';
        const x=12+162*(i%2),y=62+29*Math.floor(i/2);
        g+='<circle cx="'+x+'" cy="'+(y-4)+'" r="5" fill="var(--al-'+c+')"/>'+
          '<text x="'+(x+10)+'" y="'+y+'" font-size="14" fill="var(--al-fg)">'+name+' '+(r===l?'∅':l+'–'+(r-1))+'</text>';
      });
      frames.push({title,note,view:svg(336,103,g)+grid([[p1,p2,p3,p3-p2]],{'0,1':'done','0,3':'hot'},[],['P1','P2','P3','可用 B'])});
    }
    snap('收到 ack = 31','窗口从字节 31 开始，P3 是右侧第一个不能发送的字节。');
    p2+=sent;snap('发送 '+sent+' B','P2 移到 '+p2+'，尚未收到确认，P1 不变。');
    p1+=ack;snap('收到 ack = '+p1,'已确认前 '+ack+' 字节。通告窗口保持 '+w+' B，左右边界一起移动。');
    p2=p1+w;snap('用完发送额度','P2 追上 P3，发送方必须等待新确认。');
    p1+=6;snap('收到 ack = '+p1,'P1 和 P3 各前进 6 字节，恢复 6 B 可用额度。');
    return frames;
  });

  demo('rto','RTT 采样与超时重传',[
    ['second','第 2 次 RTT（ms）',[90,120,200],120],
    ['third','第 3 次采样',[[104,'104 ms'],[180,'180 ms'],[0,'超时并重传']],104]
  ],({second,third})=>{
    const frames=[],values=[];
    let srtt=0,dev=0,rto=0;
    for(const sample of [100,second,third]) {
      const previous=srtt;
      if(!sample) rto*=2;
      else {
        dev=srtt ? .75*dev+.25*Math.abs(previous-sample):sample/2;
        srtt=srtt ? .875*previous+.125*sample:sample;
        rto=srtt+4*dev;
      }
      values.push([sample||'超时',fmt(srtt),fmt(dev),fmt(rto)]);
      frames.push({title:sample?'RTT 样本 '+sample+' ms':'触发重传，RTO 加倍',
        note:!sample?'按 Karn 算法跳过有歧义的样本，保留平滑值与偏差。':previous?
          '先用旧平滑值 '+fmt(previous)+' 计算偏差，再更新平滑值。按课堂公式算得 RTO = '+fmt(rto)+' ms。':
          '首次取样本为平滑值、样本一半为偏差。只演示课堂公式，不计系统计时下限。',
        view:grid(values,{[(values.length-1)+',3']:'hot'},[],['样本','平滑值','偏差','RTO'])+row('单位',['ms'])});
    }
    return frames;
  });

  demo('persist','零窗口与持续计时器',[
    ['size','接收缓存（B）',[200,400,800],400],
    ['lost','窗口更新',[[1,'丢失'],[0,'送达']],1]
  ],({size,lost})=>{
    const frames=[],events=[];
    let free=size,known=size;
    function step(e,title,note) {
      events.push(e);
      frames.push({title,note,view:flow(['发送方 A','接收方 B'],events.slice(-6))+row('可用空间',['A 获知 '+known+' B','B 实际 '+free+' B'],[known?'done':'bad','ok'])});
    }
    step([1,0,'rwnd = '+size],'通告接收窗口','从空缓存开始，暂时没有应用进程取走数据。');
    free=0; step([0,1,'发送 '+size+' B','hot'],'缓存已满','在通告窗口内发完全部数据，发送方不能再发新数据。');
    known=0; step([1,0,'rwnd = 0'],'接收端通告零窗口','A 暂停发送，启动持续计时器。');
    free=size;known=lost?0:size;
    step([1,0,'rwnd = '+size,lost?'bad':'ok'],'接收进程读空缓存',lost?'窗口更新丢失。A 仍以为窗口为零，B 却在等待新数据。':'窗口更新送达，A 可以继续发送。');
    if(lost){
      step([0,1,'1 B 窗口探测','hot'],'持续计时器到期','用一个已发送过的字节探测窗口，引出最新的确认。');
      known=size;
      step([1,0,'rwnd = '+size,'ok'],'重新获得发送额度','探测字节不重复交付，接收端回报最新窗口。');
    }
    return frames;
  });

  demo('fast-retransmit','重复 ACK 与快重传',[
    ['loss','缺失报文段',[2,3,4],3],
    ['later','后续到达段数',[1,2,3],3]
  ],({loss,later})=>{
    const events=[],frames=[];
    function show(title,note,count) {
      frames.push({title,note,view:flow(['发送方','接收方'],events.slice(-6))+
        row('重复 ACK',seq(3).map(i=>i+1),[0,1,2].map(i=>i<count?'hot':'off'))});
    }
    events.push([1,0,'ACK '+loss]);
    show('期望 M'+loss,'用段号代替字节号。前面的数据已确认，首次 ACK 不计入重复次数。',0);
    events.push([0,1,'M'+loss,'bad']);
    show('M'+loss+' 丢失','接收方还不知道丢了包。只有后续报文段到达，才会发现序号缺口。',0);
    for(let i=1;i<=Math.min(later,3);i++) {
      events.push([0,1,'M'+(loss+i)],[1,0,'ACK '+loss,'hot']);
      show('第 '+i+' 个重复确认','M'+(loss+i)+' 乱序到达，累计确认号仍为 '+loss+'。',i);
    }
    events.push([0,1,'重传 M'+loss,'ok']);
    show(later<3?'等待超时再重传':'立即重传 M'+loss,later<3?'重复确认不足 3 个，假设不再有新报文，只能等重传计时器到期。':'已收到 3 个重复确认，不必等待超时。',Math.min(later,3));
    return frames;
  });

  demo('reno','TCP Reno 拥塞窗口',[
    ['limit','初始门限',[8,16,32],32],
    ['a','第 16 轮结束',['三次重复 ACK','超时','正常'],'三次重复 ACK'],
    ['b','第 22 轮结束',['三次重复 ACK','超时','正常'],'超时']
  ],({limit,a,b})=>{
    let cwnd=1,threshold=limit;
    const samples=[],frames=[];
    for(let i=1;i<=26;i++){
      const event=i===17?a:i===23?b:'正常',old=cwnd;
      let phase='慢开始',note='按本课的逐轮模型计算，初始窗口为 1 MSS，门限为 '+limit+' MSS。';
      if(event!=='正常'){
        threshold=Math.max(2,Math.floor(old/2));
        cwnd=event==='超时'?1:threshold;
        phase=event==='超时'?'超时回退':'快重传与快恢复';
        note='上一轮结束时'+(event==='超时'?'计时器到期':'收到三个重复 ACK')+'。门限取窗口一半向下取整，至少为 2，'+(event==='超时'?'窗口重置为 1。':'按课堂口径，窗口直接降到门限。');
      } else if(i>1&&cwnd<threshold){
        cwnd=Math.min(threshold,2*old);
        note='窗口从 '+old+' 增至 '+cwnd+' MSS。慢开始每轮翻倍，到达门限即停止翻倍。';
      } else if(i>1){
        phase='拥塞避免';cwnd++;
        note='上一轮已达到门限 '+threshold+'，本轮增加 1 MSS。';
      }
      samples.push({cwnd,threshold,phase,note,loss:event!=='正常'});
    }
    const max=Math.max(limit,...samples.map(s=>s.cwnd));
    samples.forEach((s,i)=>frames.push({title:'第 '+(i+1)+' 轮 · '+s.phase,note:s.note,
      view:plot(samples.slice(0,i+1).map(v=>v.cwnd),{max,count:26,x:'传输轮次',y:'cwnd / MSS',threshold:s.threshold,hot:s.loss?'bad':'hot'})+
       row('窗口',['cwnd = '+s.cwnd,'ssthresh = '+s.threshold],['done','bad'])}));
    return frames;
  });

  const initial=['isn','初始序号',[0,1000,6000],1000];
  const payload=['bytes','数据量（B）',[0,100,200,1000],200];
  function connection(close,{isn,bytes,loss}) {
    let x=isn+1,y=5001;
    const frames=[],events=[];
    function add(a,flag,seq,ack,client,server,note,bad=false) {
      const msg=flag+' '+seq+(ack==null?'':' / '+ack);
      events.push([a,1-a,msg,bad?'bad':a?'done':'hot']);
      frames.push({title:flag+' · seq = '+seq+(ack==null?'':'，ack = '+ack),note,
        view:flow(['客户端','服务器'],events.slice(-5))+
          row('客户端',[client],['hot'])+row('服务器',[server],['done'])});
    }
    if(!close){
      add(0,'SYN',isn,null,'SYN-SENT','SYN-RCVD','客户端请求连接。SYN 占用一个序号，下一次从 '+x+' 开始。');
      if(loss) add(1,'SYN ACK',5000,x,'SYN-SENT','SYN-RCVD','第一次回复在途中丢失。假设服务器的重传计时器先到期。',true);
      add(1,'SYN ACK',5000,x,'SYN-SENT','SYN-RCVD',(loss?'重传保持原序号。':'')+'服务器确认客户端的 SYN，同时发出自己的初始序号 5000。');
      add(0,'ACK',x,y,'ESTABLISHED','ESTABLISHED','确认服务器的 SYN。纯 ACK 不占序号，双方连接建立。');
      if(bytes) {
        add(0,'DATA',x,y,'ESTABLISHED','ESTABLISHED','客户端发送 '+bytes+' B，占用字节序号 '+x+' 到 '+(x+bytes-1)+'。');
        x+=bytes;
        add(1,'ACK',y,x,'ESTABLISHED','ESTABLISHED','累计确认号表示下一个期望收到的字节序号。');
      }
    } else {
      x+=bytes;
      add(0,'FIN ACK',x,y,'FIN-WAIT-1','CLOSE-WAIT','握手后客户端已发 '+bytes+' B 并获确认。第一个 FIN 占一个序号。');
      x++;
      add(1,'ACK',y,x,'FIN-WAIT-2','CLOSE-WAIT','服务器确认客户端的 FIN。此时服务器仍可发送剩余数据，本例没有剩余数据。');
      add(1,'FIN ACK',y,x,'TIME-WAIT','LAST-ACK','服务器也要关闭，发出自己的 FIN。客户端将回送最后的确认。');
      y++;
      if(loss) {
        add(0,'ACK',x,y,'TIME-WAIT','LAST-ACK','最后一个确认丢失，服务器继续等待确认。',true);
        add(1,'FIN ACK',y-1,x,'TIME-WAIT','LAST-ACK','服务器超时重发 FIN。客户端仍能回应，不再多消耗序号。');
      }
      add(0,'ACK',x,y,'TIME-WAIT','CLOSED',loss?'客户端重发 ACK，重新开始 2MSL 计时。':'确认对方的 FIN，主动关闭方保留 TIME-WAIT 状态。');
      frames.push({title:'再等 2MSL，客户端关闭',note:'等待期内没有收到重传的 FIN，旧连接的状态可以释放。',view:flow(['客户端','服务器'],events.slice(-4).concat([[0,0,'2MSL 到期','ok']]))+
        row('客户端',['CLOSED'],['ok'])+row('服务器',['CLOSED'],['ok'])});
    }
    return frames;
  }
  demo('handshake','三次握手与数据确认',[initial,payload,['loss','SYN + ACK',[[0,'正常'],[1,'首次丢失']],0]],p=>connection(false,p));
  demo('close-tcp','四次挥手与 TIME-WAIT',[initial,payload,['loss','最后的 ACK',[[0,'正常'],[1,'首次丢失']],0]],p=>connection(true,p));
})();
