(() => {
  const {demo, row, grid, graph, svg, flow} = window.NetLab;
  const bits = n => n.toString(2).padStart(8, '0').split('');
  const columns = Array.from({length: 8}, (_, i) => 7 - i);
  const marks = (keys, color) => Object.fromEntries(keys.map(i => [i, color]));

  demo('ipv4-hex', '十六进制 IPv4 地址', [
    ['address','地址',['C23F1581','0A010203','AC100103','E0010203'],'C23F1581']
  ], ({address}) => {
    const octets = address.match(/../g), bytes = octets.map(s => parseInt(s,16)), frames = [];
    function push(i,title,note) {
      const values = bytes.map((v,j) => j < i ? v : '·');
      const color = i === 5 ? marks([0,1,2,3],'ok') : i ? {[i-1]:'hot'} : {};
      const view = row('十六进制',octets,color) + row('十进制',values,color) + grid([bits(bytes[0])],{},[],columns);
      frames.push({title,note,view});
    }
    push(0,'按字节拆分','两位十六进制数对应一个字节。下方给出了首字节的 8 个比特。');
    octets.forEach(([a,b],i) => push(i+1,'转换第 '+(i+1)+' 个字节',parseInt(a,16)+' × 16 + '+parseInt(b,16)+' = '+bytes[i]+'。'));
    const k = bytes[0]<128 ? 1 : bytes[0]<192 ? 2 : bytes[0]<224 ? 3 : 4;
    push(5,bytes.join('.'),k===4 ? '首字节以 1110 开头，属于 D 类多播地址。' :
      '按传统分类，首字节 '+bytes[0]+' 对应 '+('ABC'[k-1])+' 类，默认网络为 '+bytes.map((x,i)=>i<k?x:0).join('.')+'/'+8*k+'。');
    return frames;
  });

  demo('arp-hop', '逐跳转发与 ARP', [
    ['remote','目的主机',[[1,'跨两台路由器'],[0,'同一局域网']],1],
    ['warm','各跳 ARP 缓存',[[0,'初始为空'],[1,'已有映射']],0]
  ], ({remote,warm}) => {
    const path = remote ? ['A','R1','R2','B'] : ['A','B'];
    const dst = remote ? '192.168.2.2' : '192.168.1.8';
    const hops = remote ? [['A','R1₀','192.168.1.1'],['R1₁','R2₀','10.0.0.2'],['R2₁','B',dst]] : [['A','B',dst]];
    const frames = [], events = [];
    function add(i,title,note,mac,event) {
      events.push(event);
      const view = flow(path,events.slice(-5)) +
        row('IP',['192.168.1.2','→',dst]) +
        row('本跳',[mac,'TTL '+(64-i)],{0:'hot',1:'done'});
      frames.push({title,note,view});
    }
    add(0, 'A 查找下一跳',remote?'A 的掩码为 /24。目的主机不在本网段，先交给默认网关 192.168.1.1。':'目的地址与 A 都在 192.168.1.0/24，直接交付给 B。','MAC 待定',[0,0,'查路由']);
    hops.forEach(([src,dest,ip],i)=>{
      const u=path[i], v=path[i+1], next='MAC '+src+' → '+dest;
      if(i) add(i,u+' 拆除旧帧头','TTL 减为 '+(64-i)+'，更新 IPv4 首部检验和。查表得到下一跳 '+ip+'。','MAC 待定',[i,i,'拆帧查表']);
      if(!warm) {
        add(i,u+' 在本链路广播','ARP 询问 '+ip+' 对应的 MAC。图中只画出会应答的接口，广播不跨越路由器。','MAC '+src+' → 广播',[i,i+1,'ARP 请求','hot']);
        add(i,v+' 单播应答',u+' 缓存 '+ip+' 与 MAC '+dest+' 的对应关系。'+(remote?'下标表示接口号。':''),'MAC '+dest+' → '+src,[i+1,i,'ARP 应答','ok']);
      }
      add(i,'第 '+(i+1)+' 跳 · '+u+' → '+v,(warm?'缓存命中，跳过 ARP。':'')+'当前帧发给 '+v+'，IP 首部中的目的地址仍为 '+dst+'。',next,[i,i+1,'数据帧','done']);
    });
    add(hops.length-1,'B 收到数据报','共经过 '+(path.length-2)+' 台路由器，发送 '+(warm?0:hops.length)+' 次 ARP 请求。图中未使用地址转换。','MAC 帧已拆除',[path.length-1,path.length-1,'交付','ok']);
    return frames;
  });

  // The last fragment need not fill an integral number of eight-byte units.
  demo('ipv4-frag', 'IPv4 分片与重组', [
    ['size','总长 (B)',[468,1500,3820,6000],3820],
    ['mtu','MTU (B)',[576,1000,1420,1492,1500],1420],
    ['df','DF',[[0,'0 允许分片'],[1,'1 不分片']],0]
  ], ({size,mtu,df}) => {
    const data=size-20, limit=mtu-20, chunk=Math.floor(limit/8)*8;
    const frames=[], parts=[];
    function add(title,note,state='hot') {
      const offset=parts.reduce((a,p)=>a+p[0],0);
      let x=0, drawing='<rect width="320" height="20" y="4" rx="4" fill="var(--al-soft)"/>';
      parts.forEach(([len],i)=>{
        const w=320*len/data, c=i===parts.length-1?state:'done';
        drawing+='<rect x="'+x+'" width="'+(w-1)+'" height="20" y="4" fill="var(--al-'+c+')" rx="2"/>';
        x+=w;
      });
      const colors={};
      for(let i=0;i<4;i++) colors[(parts.length-1)+','+i]=state;
      const view=row('数据区',[offset+' / '+data+' B','ID 12345'])+svg(320,28,drawing)+
        grid(parts.length?parts:[['·','·','·','·']],colors,[],['数据 B','总长 B','偏移','MF']);
      frames.push({title,note,view});
    }
    add('先扣除 20 B 首部','无选项，原始数据长度为 '+size+' − 20 = '+data+' B。');
    if(size<=mtu) {
      add('整包可以发出','原始总长不超过 MTU，即使 DF 为 1 也无需拆分。');
      parts.push([data,size,0,0]);
      add('一次交付','偏移和 MF 均为 0，接收端直接取得完整数据。','ok');
    } else if(df) {
      add('总长超出 MTU',size+' B 超过本跳允许的 '+mtu+' B，DF 为 1，禁止路由器分片。');
      add('路由器丢弃原包','本例为普通单播，路由器向发送端返回需要分片的 ICMP 差错报文（类型 3，代码 4）。','bad');
    } else {
      add('非末片按 8 B 对齐','每片最多容纳 '+limit+' B。非末片向下取 8 的整数倍，取 '+chunk+' B。');
      for(let start=0;start<data;) {
        const more=data-start>limit?1:0, len=more?chunk:data-start;
        parts.push([len,len+20,start/8,more]);
        add('第 '+parts.length+' 片 · 数据字节 '+start+' 至 '+(start+len-1),
          '偏移字段为 '+start+' ÷ 8 = '+(start/8)+'，'+(more?'后面还有数据，MF 取 1。':'已到末片，MF 取 0。'));
        start+=len;
      }
      add('目的主机重组 '+parts.length+' 片','按偏移放回 '+data+' B 数据。分片后共发送 '+(data+20*parts.length)+' B 的 IP 包，比原来多 '+(parts.length-1)*20+' B 首部。','ok');
    }
    return frames;
  });

  demo('subnet-mask', '按位与提取网络地址', [
    ['address','地址',['141.14.72.24','128.30.33.138','192.168.1.70'],'141.14.72.24'],
    ['prefix','前缀',[18,20,22,25,26,27,28],18]
  ], ({address,prefix})=>{
    const octets=address.split('.').map(Number);
    const at=Math.floor(prefix/8), mask=256-2**(8-prefix%8);
    const maskIP=octets.map((_,i)=>i<at?255:i===at?mask:0);
    const net=octets.map((x,i)=>x&maskIP[i]);
    const high=octets.map((_,i)=>net[i]+255-maskIP[i]);
    const and=bits(net[at]), boundary=prefix%8;
    function show(n,title,note) {
      const marks={};
      for(let j=0;j<n;j++) {
        marks['1,'+j]=j<boundary?'done':'off';
        marks['2,'+j]=j<boundary?'ok':'hot';
      }
      return {title,note,view:row('掩码',[maskIP.join('.')])+
        grid([bits(octets[at]),bits(mask),and.map((v,j)=>j<n?v:'·')],marks,['IP','掩码','结果'],columns)+
        row('网络',[n===8?net.join('.')+'/'+prefix:'待计算'],{0:n===8?'ok':''})};
    }
    return [
      show(0,'展开第 '+(at+1)+' 个字节','掩码前 '+at+' 个字节均为 255，对应的 IP 字节直接保留。'),
      show(boundary,'保留高 '+boundary+' 位','IP 的比特与 1 相与，原值不变。'),
      show(8,'将剩余主机位清零',octets[at]+' 与 '+mask+' 按位相与得到 '+net[at]+'，后面的字节也全部置零。'),
      show(8,'网络大小为 '+2**(32-prefix)+' 个地址','把主机位全部置 1 得到广播地址 '+high.join('.')+'。')
    ];
  });

  demo('cidr-merge', 'CIDR 路由聚合', [
    ['pair','两个 /24 的第 3 字节',['0 + 1','1 + 2','130 + 133','96 + 127'],'1 + 2']
  ], ({pair})=>{
    const [a,b]=pair.split(' + ').map(Number);
    const base=a===130?'202.118.':a===96?'202.114.':'192.168.';
    const left=bits(a), right=bits(b), common=left.findIndex((x,i)=>x!==right[i]);
    const span=2**(8-common), first=Math.floor(a/span)*span;
    const prefix=base+first+'.0/'+(16+common);
    const frames=[];
    function add(n,title,note,show=false) {
      const colors={};
      for(let i=0;i<n;i++) for(let j=0;j<2;j++) colors[j+','+i]=i===common?'bad':'done';
      const view=row('原前缀',[base+a+'.0/24',base+b+'.0/24'])+
        grid([left,right],colors,[a,b],columns)+row('聚合',[show?prefix:'待计算'],{0:show?'ok':''});
      frames.push({title,note,view});
    }
    add(0,'前两个字节相同','锁定 16 位，再从左到右比较第 3 个字节。');
    add(common+1,'第 '+(common+1)+' 位开始不同','蓝色的 '+common+' 位相同，红色位不能计入前缀。');
    add(common+1,'最长公共前缀为 /'+(16+common),'主机位全部置零。这个地址块覆盖第 3 字节从 '+first+' 到 '+(first+span-1)+' 的所有地址。',true);
    add(common+1,span===2?'刚好覆盖两条原路由':'还包含 '+(span-2)+' 个 /24',
      span===2?'两个 /24 连续，且起点符合新前缀的对齐要求。':'只给出这两条 /24 时，不能假设其余网段也能从这里到达。',true);
    return frames;
  });

  demo('vlsm-allocate','VLSM 地址分配', [
    ['market','市场部需求',[30,31,42,62,63],42],
    ['order','分配顺序',[[0,'按题面'],[1,'从大到小']],0]
  ], ({market,order})=>{
    const requests=[['行政',28],['市场',market],['财务',20],['业务',120]];
    if(order) requests.sort((a,b)=>b[1]-a[1]);
    const blocks=[],frames=[],slots=Array(8).fill('·');
    function add(title,note,id=-1) {
      const colors={}, cells=slots.map((v,j)=>{
        colors['0,'+j]=v==='·'?'off':v===id?'hot':'done';
        return v==='·'?v:requests[v][0];
      });
      const table=requests.map(([dep,n],i)=>[dep,n,...(blocks[i]||['·','·','·'])]);
      frames.push({title,note,view:grid([cells],colors,[],slots.map((_,i)=>i*32))+
        grid(table,{},[],['部门','需求','前缀','起点','终点'])});
    }
    add('划分 192.168.1.0/24','只考虑四个部门，需求含网关。每格代表连续 32 个地址，表中起点和终点为末字节。');
    for(let i=0;i<requests.length;i++) {
      const [dep,n]=requests[i], size=2**Math.ceil(Math.log2(n+2));
      let from=0;
      while(from+size<=256&&slots.slice(from/32,(from+size)/32).some(v=>v!=='·')) from+=size;
      const prefix='/'+(32-Math.log2(size));
      if(from+size>256) {
        blocks[i]=[prefix,'不足','—'];
        add(dep+'部无法分配','需要 '+size+' 个连续、对齐的地址，当前只剩 '+slots.filter(x=>x==='·').length*32+' 个地址。');
        return frames;
      }
      slots.fill(i,from/32,(from+size)/32);
      blocks[i]=[prefix,from,from+size-1];
      add(dep+'部 · '+prefix,'需求加网络地址和广播地址为 '+(n+2)+' 个，取 '+size+' 个的块。从最小空闲对齐边界 .'+from+' 开始，可用 .'+(from+1)+' 至 .'+(from+size-2)+'。',i);
    }
    add('四个地址块互不重叠','每个块的起点都是它自身大小的整数倍。剩余 '+slots.filter(x=>x==='·').length*32+' 个地址。');
    return frames;
  });

  demo('lpm-forward','最长前缀匹配', [
    ['dest','目的地址',['192.168.1.70','192.168.1.30','192.168.1.150','192.168.2.70'],'192.168.1.70'],
    ['enabled','端口 3 的 /26',[[1,'保留'],[0,'撤销']],1]
  ], ({dest,enabled})=>{
    const routes=[[0,24,1],[0,25,2],[64,26,3],[0,0,4]].filter(r=>enabled||r[2]!==3);
    const last=Number(dest.split('.')[3]);
    const frames=[],results=[];
    let best=-1;
    function add(title,note,active=-1) {
      const colors={};
      const values=routes.map(([net,p,port],i)=>{
        for(let j=0;j<4;j++) colors[i+','+j]=i===active?'hot':i===best?'ok':results[i]==='否'?'off':'';
        return [p?'.'+net:'默认','/'+p,port,results[i]||'·'];
      });
      frames.push({title,note,view:row('目的 IP',[dest])+
        grid(values,colors,[],['网络','前缀','端口','命中'])+row('当前出口',[best<0?'·':'端口 '+routes[best][2]])});
    }
    add('逐项匹配','除默认路由外，候选网络的前 24 位均为 192.168.1，表中只写末字节。');
    routes.forEach(([net,p,port],i)=>{
      const mask=p?256-2**(32-p):0;
      const same=dest.startsWith('192.168.1.'), hit=!p||same&&(last&mask)===net;
      results.push(hit?'是':'否');
      if(hit&&(best<0||p>routes[best][1])) best=i;
      add('检查端口 '+port+' 的 /'+p,!p?'默认路由匹配任意地址，前缀长度为 0。':!same?'前 24 位就不同，这条路由无法匹配。':
        '末字节 '+last+' 与掩码 '+mask+' 按位相与得 '+(last&mask)+'，'+(hit?'符合':'不符合')+'网络号 .'+net+'。',i);
    });
    add('由端口 '+routes[best][2]+' 转发','共命中 '+results.filter(s=>s==='是').length+' 条，取其中前缀最长的 /'+routes[best][1]+'。');
    return frames;
  });

  demo('icmp-ttl','TTL 与 ICMP 回应', [
    ['ttl','初始 TTL',[1,2,3,4,64],2],
    ['kind','报文',[[0,'UDP 至关闭端口'],[1,'ICMP 回送请求']],0]
  ], ({ttl,kind})=>{
    const nodes=['A','R1','R2','B'], frames=[], events=[];
    const send=(a,b,label,color,title,note)=>{
      events.push([a,b,label,color]);
      frames.push({title,note,view:flow(nodes,events)+row('初始 TTL',[ttl])+row('请求类型',[kind?'ICMP 回送':'UDP'])});
    };
    send(0,1,'TTL = '+ttl,'done','A 发出请求','只跟踪一次发送。改变初始 TTL，可以看到路径上的不同设备作出回应。');
    for(let i=1;i<=2;i++) {
      const u=nodes[i];
      if(ttl===i) {
        send(i,i,'TTL = 0','hot',u+' 丢弃报文','收到时 TTL 为 1，再减 1 就不能继续转发。');
        send(i,0,'时间超过','ok',u+' 返回 ICMP','类型 11，代码 0。源主机只收到路由器的差错报告，报文未送到 B。');
        return frames;
      }
      send(i,i+1,'TTL = '+(ttl-i),'done',u+' 继续转发','路由器把 TTL 从 '+(ttl-i+1)+' 减为 '+(ttl-i)+'，交给 '+nodes[i+1]+'。');
    }
    send(3,0,kind?'回送回答':'端口不可达','ok','报文抵达 B',kind?'B 返回 ICMP 回送回答（类型 0，代码 0）。':
      'B 未监听这个 UDP 端口，返回 ICMP 端口不可达（类型 3，代码 3）。');
    return frames;
  });

  demo('rip-count','RIP 计数到无穷', [
    ['policy','通告策略',['普通更新','水平分割','毒性逆转'],'普通更新'],
    ['first','先通告', ['R2','R1'],'R2']
  ], ({policy,first})=>{
    const frames=[], d=[1,2], names=['R1','R2'];
    function add(title,note,current=-1) {
      const failed=frames.length>0;
      const values=d.map((v,i)=>[v,v===16?'不可达':!failed&&!i?'直连':names[1-i]]);
      frames.push({title,note,view:graph([['N',0,50],['R1',50,50],['R2',100,50]],[['N','R1'],['R1','R2']],{
        height:96,edges:{0:failed?'bad':'done',1:current>=0?'hot':'done'},nodes:current>=0?{[names[current]]:'hot'}:{}
      })+grid(values,{'0,0':d[0]===16?'bad':'done','1,0':d[1]===16?'bad':'done'},names,['到 N 的度量','下一跳'])});
    }
    add('两台路由器都能到达 N','R1 直连目的网 N，代价为 1。R2 经过 R1 到达 N，代价为 2。');
    d[0]=16;
    add('N 与 R1 的链路中断','R1 已知网络不可达，R2 仍保留旧表。本例按两台路由器交替通告的先后顺序推演。');
    let i=first==='R1'?0:1;
    while(d.some(v=>v<16)) {
      const j=1-i, title=names[i]+' → '+names[j];
      if(d[i]<16&&policy!=='普通更新') {
        add(title+' · '+policy,policy==='水平分割'?'R2 从 R1 学到了这条路由，所以不向 R1 回报该表项。':'R2 把从 R1 学到的 N 向 R1 通告为 16，R1 仍认为 N 不可达。',i);
      } else {
        d[j]=Math.min(16,d[i]+1);
        add(title+' · 通告 '+d[i],d[i]===16?names[j]+' 收到原下一跳发来的不可达消息，把度量改为 16。':
          names[j]+' 加一得到 '+d[j]+'。'+(d[j]===16?'RIP 把度量 16 视为不可达。':'实际路径已断，双方误以为能经对方前往 N。'),j);
      }
      i=j;
    }
    add('双方都将 N 标为不可达',first==='R2'&&policy==='普通更新'?'两台路由器轮流采纳对方的旧信息，直到度量达到上限。':
      '没有形成相互依赖的下一跳。这个两节点例子不代表能消除所有多节点环路。');
    return frames;
  });

  demo('ospf-spf','OSPF 最短路径树', [
    ['source','源点',['A','B','C','D','E','F'],'A'],
    ['cost','B–D 开销',[1,3,4,6,9],1]
  ], ({source,cost})=>{
    const nodes=[['A',0,50],['B',21,50],['C',50,0],['D',50,100],['E',79,50],['F',100,50]];
    const edges=[['A','B',1],['B','C',4],['B','D',cost],['C','D',1],['C','E',2],['D','E',2],['E','F',1]];
    const ids=nodes.map(([v])=>v), d=Object.fromEntries(ids.map(v=>[v,v===source?0:Infinity]));
    const prev={}, seen=[], frames=[];
    const display=x=>isFinite(x)?x:'∞';
    function add(title,note,u,updated=[]) {
      const tree={}, colors=marks(seen,'done'), table={};
      for(const v of seen) if(v!==source) tree[prev[v][1]]='done';
      for(const idx of updated) tree[idx]='hot';
      if(u) colors[u]='hot';
      ids.forEach((v,i)=>{
        const color=colors[v]||(prev[v]&&updated.includes(prev[v][1])?'hot':'');
        table['0,'+i]=table['1,'+i]=color;
      });
      const view=graph(nodes,edges,{nodes:colors,edges:tree,focus:u,height:190})+
        grid([ids.map(v=>display(d[v])),ids.map(v=>prev[v]?.[0]||'·')],table,['代价','前驱'],ids);
      frames.push({title,note,view});
    }
    add('从 '+source+' 出发','假定区域内的链路状态数据库已同步，各链路双向代价相同。表中只保留一个等价前驱。');
    while(seen.length<ids.length) {
      const u=ids.filter(v=>!seen.includes(v)).sort((a,b)=>d[a]-d[b])[0];
      seen.push(u);
      const changed=[], detail=[];
      edges.forEach(([a,b,w],i)=>{
        const v=a===u?b:b===u?a:null;
        if(!v||seen.includes(v)||d[u]+w>=d[v]) return;
        detail.push(v+' 从 '+display(d[v])+' 更新为 '+d[u]+' + '+w+' = '+(d[u]+w));
        changed.push(i);
        d[v]=d[u]+w;
        prev[v]=[u,i];
      });
      add('确定 '+u+'，最小代价 '+d[u],detail.length?detail.join('，')+'。':'经过 '+u+' 没有更短的路径，现有前驱不变。',u,changed);
    }
    const dest=source==='F'?'A':'F', path=[dest];
    while(path[0]!==source) path.unshift(prev[path[0]][0]);
    add('从 '+source+' 出发的最短路径树','按前驱回溯得到 '+path.join(' → ')+'，总代价 '+d[dest]+'。');
    return frames;
  });

  demo('bgp-exit','BGP 出口选择', [
    ['pref','策略偏好',['相同','偏好 R1','偏好 R2'],'相同'],
    ['length','AS 路径',['等长','R1 更短','R2 更短'],'等长'],
    ['near','域内更近',['R1','R2'],'R2']
  ], ({pref,length,near})=>{
    const frames=[], exits=['R1','R2'];
    const values=exits.map(v=>[pref==='偏好 '+v?200:100,length==='等长'||length===v+' 更短'?2:3,near===v?3:9]);
    function add(title,note,col=-1,winner=-1) {
      const colors={};
      exits.forEach((_,i)=>{
        if(col>=0) colors[i+','+col]='hot';
        if(winner>=0) for(let j=0;j<3;j++) colors[i+','+j]=i===winner?'ok':'off';
      });
      frames.push({title,note,view:grid(values,colors,exits,['本地偏好','AS 数','域内代价'])+
        row('到同一前缀 X',[winner<0?'待选择':exits[winner]],{0:winner<0?'':'ok'})});
    }
    add('两条候选路由均可用','只比较本地偏好、AS 路径长度和到出口的 IGP 代价，假设其余选路条件相同。');
    const names=['本地偏好','AS 路径长度','到出口的 IGP 代价'];
    for(let col=0;col<3;col++) {
      const x=values[0][col],y=values[1][col];
      if(x===y) {
        add('比较'+names[col],'两条路由的'+names[col]+'均为 '+x+'，继续比较下一项。',col);
      } else {
        const winner=(col===0?x>y:x<y)?0:1;
        add('比较'+names[col],names[col]+'不同，优先选择数值更'+(col===0?'大':'小')+'的出口。',col);
        add('选择 '+exits[winner],col===2?'前面的条件相同，采用域内代价更低的出口，即热土豆路由。':'根据'+names[col]+'已能区分优先级，无需继续比较。',col,winner);
        break;
      }
    }
    return frames;
  });

  demo('napt-reply','NAPT 回包分发', [
    ['port','回包目的端口',[5001,5002],5001],
    ['expired','对应映射',[[0,'有效'],[1,'已过期']],0]
  ], ({port,expired})=>{
    const frames=[], events=[], active=[false,false], target=port-5001;
    function add(title,note,event,chosen=-1) {
      events.push(event);
      const view=flow(['A','B','网关','Web'],events)+row('公网 IP',['138.76.29.7'])+
        grid(active.map((on,i)=>['10.0.0.'+(i+1),3345,on?5001+i:'—']),
          {'0,2':chosen===0?'hot':'','1,2':chosen===1?'hot':''},[],['内网 IP','源端口','公网端口']);
      frames.push({title,note,view});
    }
    ['A','B'].forEach((name,i)=>{
      add(name+' 发起 TCP 连接','内网源地址为 10.0.0.'+(i+1)+':3345，目的地址为 128.119.40.186:80。',[i,2,'源端口 3345','done']);
      active[i]=true;
      add('网关为 '+name+' 建立映射','把源地址和端口改为 138.76.29.7:'+(5001+i)+'，目的地址和端口不变。',[2,3,'源端口 '+(5001+i),'hot'],i);
    });
    if(expired) {
      active[target]=false;
      add('网关清除过期映射','公网端口 '+port+' 对应的动态表项已删除，另一个连接的表项仍有效。',[2,2,'映射超时','hot'],target);
    }
    add('Web 服务器回包','服务器发往 138.76.29.7:'+port+'，网关按协议、地址和端口查找对应映射。',[3,2,'目的端口 '+port,'done'],target);
    if(expired) add('未匹配到连接','本例没有静态映射，也没有重用该公网端口，网关丢弃此包。',[2,2,'丢弃','hot']);
    else add('交给主机 '+(target?'B':'A'),'将目的地址改回 10.0.0.'+(target+1)+':3345，保留服务器的源地址和端口。',[2,target,'目的端口 3345','ok'],target);
    return frames;
  });
})();
