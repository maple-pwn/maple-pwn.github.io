(() => {
  const {demo,svg,flow,row}=window.NetLab;
  const seq=n=>Array.from({length:n},(_,i)=>i);
  const round=n=>Number(n.toFixed(1));
  // Store a snapshot per message. Only the most recent exchange is highlighted.
  function timeline(actors) {
    const frames=[],events=[];
    function add(a,b,label,title,note,detail='',mark='hot'){
      events.push([a,b,label]);
      const history=events.slice(-6).map((e,i,arr)=>[...e,i===arr.length-1?mark:'done']);
      frames.push({title,note,view:flow(actors,history)+detail});
    }
    return {frames,add};
  }

  demo('dns','DNS 查询与缓存',[
    ['mode','上游查询',[[0,'逐级迭代'],[1,'逐级递归（假设）']],0],
    ['age','本地 DNS 缓存',[[0,'无记录'],[20,'已存 20 秒'],[60,'已存 60 秒']],0]
  ],({mode,age})=>{
    const {frames,add}=timeline(['主机','本地','根','.com','权威']);
    const hit=age>0&&age<60;
    let messages=0;
    const packet=(a,b,label,note,mark='hot')=>{
      messages++;
      add(a,b,label,'报文 '+messages+' · '+label,note,row('上游查询方式',[mode?'逐级递归':'迭代']),mark);
    };
    packet(0,1,'递归查询','主机请求解析 www.example.com 的 A 记录，希望本地解析器返回最终地址。');
    add(1,1,hit?'记录有效':'查本地缓存','检查 60 秒有效期',hit?'记录还剩 '+(60-age)+' 秒有效，不必访问上游。':
      (age?'记录已过期。':'没有缓存。')+(mode?'本例假设上游也提供递归服务，实际根服务器通常只返回转介。':'本地解析器从根服务器开始逐级询问。'));
    if(!hit){
      packet(1,2,'查询根服务器','本地解析器向根服务器查询目标域名。');
      if(mode){
        packet(2,3,'递归查 .com','在这个假设场景里，根服务器继续向 .com 服务器查询。');
        packet(3,4,'递归查权威','由 .com 服务器继续请求 example.com 的权威服务器。');
        packet(4,3,'返回 A 记录','权威服务器给出示例地址 192.0.2.10，记录的 TTL 为 60 秒。');
        packet(3,2,'返回 A 记录','沿查询链逐级传回结果。');
        packet(2,1,'返回 A 记录','本地解析器得到地址，并缓存这条记录。');
      }else{
        packet(2,1,'转介到 .com','根返回 .com 的域名服务器信息。还没有得到目标主机的地址。');
        packet(1,3,'查询 .com','本地解析器向 .com 服务器发起下一次查询。');
        packet(3,1,'转介到权威','返回 example.com 的权威服务器信息。这里假设转介记录包含可用的地址。');
        packet(1,4,'查询权威','本地解析器向 example.com 的权威服务器查询 www 的 A 记录。');
        packet(4,1,'返回 A 记录','权威服务器给出示例地址 192.0.2.10，本地解析器缓存 60 秒。');
      }
    }
    packet(1,0,'192.0.2.10','共传递 '+(messages+1)+' 条 DNS 报文。忽略传播耗时，返回记录的剩余 TTL 为 '+(hit?60-age:60)+' 秒。','ok');
    return frames;
  });

  demo('ftp','FTP 两条连接',[
    ['mode','数据模式',[[0,'主动 PORT'],[1,'被动 PASV']],0],
    ['direction','文件方向',[[0,'下载'],[1,'上传']],0]
  ],({mode,direction})=>{
    const {frames,add}=timeline(['客户机','服务器']);
    const channels=(data=false)=>row('连接状态',['控制连接在线',data?'数据连接在线':'无数据连接'],['done',data?'ok':'off']);
    add(0,1,'TCP → 21','建立控制连接','客户机先连到服务器的 21 端口，后续命令复用这条连接。',channels());
    add(0,1,mode?'PASV':'PORT','协商数据连接',mode?'客户机请求服务器提供一个数据端口。':'客户机告诉服务器，自己已在示例端口 51001 等待数据连接。',channels());
    if(mode)add(1,0,'端口 52001','服务器监听数据端口','服务器告知客户机应连接到示例端口 52001。',channels());
    add(0,1,direction?'STOR':'RETR',direction?'请求上传':'请求下载','传输请求通过服务器的 21 端口发出。',channels());
    add(mode?0:1,mode?1:0,mode?'51001 → 52001':'20 → 51001','建立独立的数据连接',mode?'被动模式下，由客户机向服务器的数据端口发起连接。':'传统主动模式下，服务器从数据端口 20 向客户机发起连接。',channels(true));
    add(direction?0:1,direction?1:0,'文件内容','传输文件','数据流向由上传或下载决定，和哪一端主动发起连接是两件事。',channels(true));
    add(1,0,'226 完成','关闭本次数据连接','服务器沿控制连接发送完成响应。会话仍然存在，下个文件会另建数据连接。',channels(),'ok');
    return frames;
  });

  demo('http-rtt','HTTP 连接复用与时延',[
    ['n','图片数',[1,3,5,10],10],
    ['rtt','往返时延',[[10,'10 ms'],[50,'50 ms'],[100,'100 ms']],50],
    ['parallel','并行连接数',[2,3,5],5]
  ],({n,rtt,parallel})=>{
    const labels=['非持续串行','非持续并行','持续串行','持续流水线'];
    const totals=[2+2*n,2+2*Math.ceil(n/parallel),2+n,3];
    // Each tick is an RTT. Orange is handshake, blue is request/response.
    const schedule=[
      [0,1,...seq(2*n).map(i=>i%2)],
      [0,1,...seq(totals[1]-2).map(i=>i%2)],
      [0,1,...seq(n).map(()=>1)],
      [0,1,1]
    ];
    const draw=t=>{
      const w=197/totals[0];
      let g='';
      schedule.forEach((line,j)=>{
        const y=8+41*j;
        g+='<text x="2" y="'+(y+19)+'" font-size="14" fill="var(--al-fg)">'+labels[j]+'</text>';
        line.forEach((v,i)=>{
          g+='<rect x="'+(79+i*w)+'" y="'+y+'" width="'+(w-1.5)+'" height="26" rx="2" fill="var(--al-'+(i<t?v?'done':'hot':'line')+')"/>';
        });
        g+='<text x="318" text-anchor="end" y="'+(y+19)+'" font-size="14" fill="var(--al-'+(t>=line.length?'ok':'muted')+')">'+Math.min(t,line.length)+'</text>';
      });
      return svg(320,166,g)+row('耗时（ms）',totals.map(v=>Math.min(t,v)*rtt),totals.map(v=>t>=v?'ok':''));
    };
    const frames=[
      {title:'打开 HTML 和 '+n+' 张图片',note:'每格为 1 RTT。橙色表示建连，蓝色表示请求和响应。并行方案最多同时开 '+parallel+' 条连接。忽略 DNS、传输时间和拥塞窗口限制。',view:draw(0)},
      {title:'第 1 个 RTT · 建立 TCP 连接',note:'四种方案都需要建立第一条连接。右侧数字表示已花费的 RTT 数。',view:draw(1)},
      {title:'第 2 个 RTT · 收到 HTML',note:'浏览器解析 HTML，才知道需要再取 '+n+' 张图。非持续方式要重新建连。',view:draw(2)}
    ];
    for(const t of [...new Set(totals)].sort((a,b)=>a-b)){
      const names=labels.filter((_,j)=>totals[j]===t);
      const reasons=[
        '每张图各花 2 RTT。','每批最多 '+parallel+' 张图，共 '+Math.ceil(n/parallel)+' 批，每批 2 RTT。','沿用原连接，每张图另花 1 RTT。','沿用原连接，连发图片请求，合计再花 1 RTT。'
      ];
      frames.push({title:names.join('、')+'完成',note:'总耗时 '+t+' × '+rtt+' = '+t*rtt+' ms。'+reasons[totals.indexOf(t)],view:draw(t)});
    }
    return frames;
  });

  demo('http-cache','HTTP 条件请求',[
    ['state','代理缓存',[[0,'无记录'],[1,'仍有效'],[2,'过期，源站未改'],[3,'过期，源站已改']],2],
    ['method','请求方法',['GET','HEAD'],'GET']
  ],({state,method})=>{
    const {frames,add}=timeline(['浏览器','代理','源站']);
    const body=method==='GET';
    add(0,1,method+' /index.htm','浏览器请求资源',body?'GET 请求获取资源内容。':'HEAD 只取与 GET 对应的响应头，不取正文。');
    add(1,1,'检查缓存','代理查找可复用的响应',['未缓存，向源站请求。','缓存仍有效，可以直接构造响应。','缓存已过期，需携带上次修改时间重新验证。','缓存已过期，需携带上次修改时间重新验证。'][state]);
    if(state!==1){
      add(1,2,state?method+' · 条件请求':method,'转发到源站',state?'代理发送 If-Modified-Since，询问资源在给定时间之后是否变动。':'没有校验条件，直接向源站发送请求。');
      if(state===2)add(2,1,'304 Not Modified','复用原有副本','源站确认资源未修改，304 不含正文。代理更新缓存的有效期。');
      else add(2,1,'200 OK','源站返回最新信息',body?'代理取得响应头和完整正文。':'源站只返回响应头，代理没有从这次响应得到正文。');
    }
    add(1,0,'200 OK','浏览器得到响应','浏览器发的是无条件 '+method+'。'+(body?'代理向浏览器提供完整正文。':'浏览器收到的响应没有正文。'),row('源站传回正文',[body&&[0,3].includes(state)?'1 次':'0 次'],['ok']),'ok');
    return frames;
  });

  demo('mail','邮件从提交到收取',[
    ['sender','发信端',[[0,'邮件客户端'],[1,'网页邮箱']],0],
    ['reader','收信端',['POP3','IMAP','网页邮箱'],'IMAP'],
    ['offline','收信人',[[0,'在线'],[1,'暂时离线']],1]
  ],({sender,reader,offline})=>{
    const {frames,add}=timeline(['发件人','发件服务器','收件服务器','收件人']);
    const protocol=reader==='网页邮箱'?'HTTPS':reader;
    add(0,1,sender?'HTTPS':'SMTP','提交邮件',sender?'网页通过 HTTPS 把邮件提交到发件方的服务。':'邮件客户端通过 SMTP 向发件服务器提交邮件。');
    add(1,2,'SMTP · TCP 25','邮件服务器之间转发','本例中发送服务器直接向收件服务器交付邮件。用户端使用哪种软件不改变此处协议。');
    add(2,2,'写入邮箱','邮件已经投递',offline?'收件人暂时离线，邮件保存在服务器的邮箱中，等到对方上线。':'收件服务器保存邮件，等待收件人读取。');
    add(3,2,protocol+' 请求',offline?'收件人重新上线':'收件人检查新邮件','收件端通过 '+protocol+' 请求邮件。');
    add(2,3,'返回邮件','收件人阅读邮件',reader==='IMAP'?'IMAP 可以同步已读标记和文件夹状态。':reader==='POP3'?'POP3 将邮件下载到本地，是否保留服务器副本由客户端设置决定。':'收件人通过网页查看邮件内容。',row('三段协议',[sender?'HTTPS':'SMTP','SMTP',protocol],['done','done','ok']),'ok');
    return frames;
  });

  demo('dhcp','DHCP 地址分配与续租',[
    ['relay','服务器',[[0,'同一网段'],[1,'跨网段中继']],0],
    ['lease','租期',[[8,'8 小时'],[24,'24 小时'],[48,'48 小时']],8],
    ['renew','续租应答',[[1,'T1 成功'],[2,'T2 成功'],[0,'始终无响应']],2]
  ],({relay,lease,renew})=>{
    const server=relay?2:1;
    const {frames,add}=timeline(relay?['客户机','中继','服务器']:['客户机','服务器']);
    const stages=[
      ['DISCOVER','发现服务器','客户机从 0.0.0.0 广播，使用 UDP 源端口 68 和目的端口 67。'],
      ['OFFER','提供候选地址','服务器提出把 192.0.2.20 租给客户机 '+lease+' 小时。'],
      ['REQUEST','选择租约','客户机广播所选服务器和预分配地址，其他服务器也能获知选择。'],
      ['ACK','确认租约','客户机获得地址、掩码、默认网关和 DNS。忽略传输时间，从此刻起计时。']
    ];
    stages.forEach(([name,title,note],i)=>{
      const reply=i%2;
      add(reply?server:0,relay?1:reply?0:server,name,title,note);
      if(relay)add(1,reply?0:server,name,reply?'中继转交客户机':'中继单播到服务器',reply?'中继把应答送回客户机所在的网段。':'中继写入 giaddr，使服务器能识别客户机所在的网段。');
    });
    const t1=lease*.5,t2=lease*.875;
    const clock=t=>row('租约时间',[t1+' h',t2+' h',lease+' h'],{[t]:'hot'});
    add(0,server,'单播 REQUEST','T1 · '+t1+' 小时','经过一半租期，客户机直接向原服务器单播续租请求。',clock(0));
    if(renew===1)add(server,0,'ACK','续租成功','原服务器确认继续使用该地址，租约计时重新开始。',clock(0),'ok');
    else {
      add(0,relay?1:server,'广播 REQUEST','T2 · '+t2+' 小时','原服务器未应答。经过 87.5% 租期，客户机广播请求，尝试向任意可用服务器续租。',clock(1));
      if(relay)add(1,server,'转发 REQUEST','中继再次转发','中继将本地广播转到远端服务器。',clock(1));
      if(renew===2){
        if(relay)add(server,1,'ACK','服务器同意续租','服务器先把确认报文送至中继。',clock(1));
        add(relay?1:server,0,'ACK','重新绑定成功','租约更新，客户机可以继续使用原地址。',clock(1),'ok');
      }else add(0,0,'租约到期','到达 '+lease+' 小时','未收到续租确认，客户机停止使用该地址，重新开始发现流程。',clock(2),'bad');
    }
    return frames;
  });

  demo('distribution','C/S 与 P2P 分发下界',[
    ['n','下载人数',[10,50,100,1000],1000],
    ['up','每人上传',[[0,'0 Mbps'],[.3,'0.3 Mbps'],[1,'1 Mbps'],[3,'3 Mbps']],.3],
    ['down','最慢下载',[[2,'2 Mbps'],[10,'10 Mbps'],[30,'30 Mbps']],2]
  ],({n,up,down})=>{
    const f=15000,s=30,seed=f/s,slow=f/down,client=n*f/s,peers=n*f/(s+n*up);
    const cs=Math.max(client,slow),p2p=Math.max(seed,slow,peers);
    const labels=['源端一份','最慢下载','集中上传','协作上传'];
    const draw=step=>{
      const limits=[seed,slow,client,peers];
      let g='';
      limits.forEach((v,i)=>{
        const y=5+36*i;
        g+='<text x="3" y="'+(y+17)+'" font-size="14" fill="var(--al-muted)">'+labels[i]+'</text>';
        g+='<rect x="73" y="'+y+'" width="160" height="22" rx="3" fill="var(--al-soft)"/>';
        if(i<=step)g+='<rect x="73" y="'+y+'" width="'+(160*v/cs)+'" height="22" rx="3" fill="var(--al-'+(i===step?'hot':i===3?'ok':'done')+')"/>'+
          '<text x="316" text-anchor="end" y="'+(y+17)+'" font-size="14" fill="var(--al-fg)">'+round(v)+'</text>';
      });
      return svg(320,145,g)+row('下界（秒）',['C/S '+(step>=2?round(cs):'？'),'P2P '+(step>=3?round(p2p):'？')],{0:'done',1:'ok'});
    };
    const frames=[
      ['源端至少发出一份','文件为 15 000 Mbit，服务器上传速度为 30 Mbps，发一份至少用 '+seed+' 秒。'],
      ['看最慢的接收方','两种方式都要等待最慢的接收方，至少需要 15 000 ÷ '+down+' = '+slow+' 秒。'],
      ['C/S 由服务器上传全部副本','服务器发出 '+n+' 份，共需 '+client+' 秒。和最慢下载时间取较大值。'],
      ['P2P 中客户也能上传','总上传能力为 30 + '+n+' × '+up+' = '+round(s+n*up)+' Mbps，分发全部副本至少需要约 '+round(peers)+' 秒。'],
      ['比较两个时间下界','P2P 取源端一份、最慢下载和协作上传三项中的最大值。两个下界之比约为 '+round(cs/p2p)+'，实际时间还受调度等因素影响。']
    ];
    return frames.map(([title,note],step)=>({title,note,view:draw(step)}));
  });

  demo('chord','Chord 后继与指针表',[
    ['start','起点',[4,7,10,20,26,30],4],
    ['key','资源键',[0,8,13,19,25,29,31],29],
    ['strategy','查找策略',[[1,'指针表'],[0,'逐个后继']],1]
  ],({start,key,strategy})=>{
    const nodes=[4,7,10,20,26,30],frames=[],visited=[start];
    const clockwise=(a,b)=>(b-a+32)%32;
    const succ=k=>nodes.find(n=>n>=k)??nodes[0];
    const fingers=u=>seq(5).map(i=>succ((u+2**i)%32));
    function draw(u,next,goal){
      let g='<circle cx="160" cy="117" r="88" stroke="var(--al-line)" stroke-width="3" fill="none"/>';
      const point=(a,r)=>[160+Math.sin(Math.PI*a/16)*r,117-Math.cos(Math.PI*a/16)*r];
      function dot(a,r,size,fill){
        const [x,y]=point(a,r);
        return '<circle cx="'+x+'" cy="'+y+'" r="'+size+'" fill="var(--al-'+fill+')"/>';
      }
      seq(32).forEach(i=>g+=dot(i,88,1.6,'edge'));
      g+=dot(key,108,5,'hot');
      if(next!=null){
        const [x,y]=point(u,88), [a,b]=point(next,88);
        const d=Math.hypot(x-a,y-b),dx=(a-x)/d,dy=(b-y)/d;
        g+='<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="var(--al-done)" stroke-width="2.5"/>'+
          '<path d="M'+(a-dx*16)+' '+(b-dy*16)+' l'+(-dx*10+dy*5)+' '+(-dy*10-dx*5)+' l'+(-dy*10)+' '+(dx*10)+'Z" fill="var(--al-done)"/>';
      }
      nodes.forEach(v=>{
        const c=v===next||goal&&next==null&&v===u?'ok':v===u?'hot':visited.includes(v)?'done':'muted';
        const [x,y]=point(v,88);
        g+=dot(v,88,16,c)+dot(v,88,14,'bg')+'<text x="'+x+'" y="'+(y+5)+'" font-size="15" text-anchor="middle" fill="var(--al-'+c+')">'+v+'</text>';
      });
      return svg(320,227,g)+row('查找路径',visited.map(n=>'N'+n),{[visited.length-1]:goal?'ok':'hot'});
    }
    let u=start;
    frames.push({title:'从 N'+u+' 出发找 K'+key,note:'外圈橙点标出键的位置。从 0 到 31 顺时针递增，负责这个键的是顺时针遇到的第一个节点。本次'+(strategy?'使用指针表跳转。':'逐个访问后继。'),view:draw(u)});
    for(let step=1;step<=nodes.length;step++){
      const table=fingers(u),distance=clockwise(u,key);
      const final=clockwise(u,table[0])>=distance;
      const next=final||!strategy?table[0]:table.filter(v=>clockwise(u,v)<distance).at(-1);
      const note=final?'K'+key+' 在 N'+u+' 和它的直接后继之间。':strategy?
        'N'+u+' 的指针表为 '+table.join('、')+'。沿顺时针选出未越过 K'+key+' 的最远指针。':
        '不用指针表，每次只访问下一个节点。';
      visited.push(next);
      frames.push({title:'第 '+step+' 跳 · N'+u+' → N'+next,note,view:draw(u,next,final)});
      u=next;
      if(final)break;
    }
    frames.push({title:'K'+key+' 存放在 N'+u,note:'共走 '+(visited.length-1)+' 跳。改变查找策略，比较路径和最终的后继节点。',view:draw(u,null,true)});
    return frames;
  });

  demo('browse','输入网址后的请求路径',[
    ['dns','域名缓存',[[0,'未命中'],[1,'命中']],0],
    ['local','网页位置',[[0,'跨网段'],[1,'同一局域网']],0],
    ['arp','下一跳 MAC',[[0,'待查询'],[1,'已缓存']],0]
  ],({dns,local,arp})=>{
    const actors=local?['主机','DNS','站点']:['主机','DNS','网关','站点'];
    const web=actors.length-1;
    const dest=local?'192.0.2.20':'198.51.100.20',hop=local?'站点':'网关';
    const {frames,add}=timeline(actors);
    add(0,0,'解析网址','访问 http://www.example.com/','主机已有 IPv4 配置。这里访问普通 HTTP 站点，本地 DNS 可直接到达，且已知它的 MAC 地址。');
    if(dns)add(0,0,'本机缓存命中','直接获得目标地址','域名记录仍有效，浏览器得到示例地址 '+dest+'。');
    else {
      add(0,1,'DNS 查询','查询站点的 IPv4 地址','主机向本地解析器的 UDP 53 端口发送 A 记录查询。');
      add(1,0,'DNS 应答','得到目标地址','本地解析器返回 '+dest+'。');
    }
    add(0,0,'查路由','确定第一跳','主机 IP 为 192.0.2.10/24。'+(local?'目标在本地子网，帧直接发给站点。':'目标不在本地子网，选用默认网关 192.0.2.1。'));
    if(arp)add(0,0,'ARP 缓存命中','已有'+hop+'地址映射','直接采用缓存中的'+hop+' MAC 地址，无需再次广播。');
    else {
      add(0,2,'ARP 广播','查询'+hop+'的 MAC 地址','请求帧在本地网段广播，图中只画出将回复的设备。');
      add(2,0,'ARP 应答','记录第一跳的 MAC 地址',hop+'把自己的 MAC 地址单播给主机。');
    }
    const detail=row('主机发出的帧',['目的 MAC 为'+hop,'目的 IP 为站点'],['hot','done']);
    add(0,web,'SYN','发起 TCP 连接','连接到站点 TCP 80 端口，箭头表示端到端传输。',detail);
    add(web,0,'SYN + ACK','站点确认连接请求','TCP 返回自己的初始序号，同时确认主机的 SYN。');
    add(0,web,'ACK','完成三次握手','主机确认服务器的初始序号，连接建立。',detail);
    add(0,2,'GET /','请求网页','HTTP 请求封装为 TCP 段和 IP 数据报，再封装为以太网帧。',detail);
    if(!local)add(2,web,'转发 GET','网关重新封装','假设无 NAT，网关递减 TTL 并改写链路层地址，目的 IP 仍为 '+dest+'。');
    add(web,0,'200 OK + HTML','浏览器取得页面','浏览器解析 HTML 并渲染。这里忽略其他资源，连接可以保留供后续请求使用。','','ok');
    return frames;
  });
})();
