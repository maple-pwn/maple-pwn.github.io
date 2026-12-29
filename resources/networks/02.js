(() => {
  const {demo, svg, grid, row}=window.NetLab;
  const seq=n=>Array.from({length:n},(_,i)=>i);
  const sum=a=>a.reduce((s,x)=>s+x,0);
  const round=x=>Number(x.toFixed(2));
  const text=(x,y,t,c='fg',size=15)=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" font-size="'+size+'" fill="var(--al-'+c+')">'+t+'</text>';
  const rect=(x,y,w,h,c,opacity=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2" fill="var(--al-'+c+')" opacity="'+opacity+'"/>';
  const path=(d,c,w=2)=>'<path d="'+d+'" stroke="var(--al-'+c+')" stroke-width="'+w+'" fill="none" stroke-linejoin="round"/>';
  const dot=(x,y,c,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="var(--al-'+c+')"/>';
  const bits=['10110010','10000111','11111111','00000000','10101010'];
  demo('line-code','四种基带编码',[
    ['bits','比特流',bits,bits[0]],
    ['start','初始电平',[[1,'高'],[0,'低']],1],
    ['up','曼彻斯特',[[0,'上跳为 0'],[1,'上跳为 1']],0]
  ],({bits,start,up})=>{
    const frames=[],names=['NRZ','NRZI','曼彻斯特','差分曼彻斯特'];
    let inv=start,diff=start;
    const waves=Array.from(bits,Number).map(b=>{
      inv^=b;
      const first=diff^(1-b);
      diff=1-first;
      const m=b===up?0:1;
      return [[b,b],[inv,inv],[m,1-m],[first,diff]];
    });
    function view(active) {
      let g=active<8?rect(89+active*29,0,29,214,'hot',.09):'';
      for(let i=0;i<=8;i++) {
        const x=89+i*29;
        g+=path('M'+x+' 25v187','line',1);
        if(i<8)g+=text(x+14.5,19,bits[i],i===active?'hot':i>active?'muted':'done',17);
      }
      names.forEach((label,r)=>{
        const y=34+48*r;
        g+=text(40,y+18,label,'muted',r===3?13:15);
        const level=s=>y+(s?0:26);
        let last=start;
        if(r!==0)g+=path('M80 '+level(start)+'H89','muted',1.8);
        for(let j=0;j<=Math.min(active,7);j++) {
          const [a,b]=waves[j][r],x=89+j*29;
          let d='M'+x+' '+level(j===0&&r===0?a:last)+' V'+level(a)+'h14.5V'+level(b)+'h14.5';
          g+=path(d,active===j?'hot':'done',2.5);
          last=b;
        }
      });
      return svg(326,216,g);
    }
    for(let i=0;i<8;i++){
      const bit=+bits[i];
      frames.push({title:'第 '+(i+1)+' 位 · '+bit,
        note:'NRZI 在位始'+(bit?'翻转':'保持')+'，曼彻斯特在位中'+(bit===up?'上跳':'下跳')+'。差分曼彻斯特在位始'+(bit?'保持':'翻转')+'，位中再翻转。',
        view:view(i)});
    }
    frames.push({title:'对照各行波形',note:'两种曼彻斯特编码每位中间都跳变。把比特流换成连续的 0，可以看到前两行都保持平直。',view:view(8)});
    return frames;
  });

  demo('four-five','4B/5B 与 NRZI',[
    ['x','前四位',['0000','0010','1110','1111'],'1110'],
    ['y','后四位',['0000','0001','0111','1111'],'0001']
  ],({x,y})=>{
    const codes={'0000':'11110','0001':'01001','0010':'10100','0111':'01111','1110':'11100','1111':'11101'};
    const raw=x+y,out=codes[x]+codes[y],frames=[];
    for(let i=0;i<=2;i++){
      frames.push({
        title:i===0?'拆成两组，每组 4 位':'编码第 '+i+' 组',
        note:i===0?'每组独立查 4B/5B 表。输出的 10 位再交给 NRZI 调制。':(i===1?x:y)+' 映射到 '+(i===1?codes[x]:codes[y])+'，码字边界固定为 5 位。',
        view:row('原始数据',[x,y],{[i-1]:'hot'})+row('编码结果',[i>0?codes[x]:'·····',i>1?codes[y]:'·····'],{[i-1]:'ok'})});
    }
    const longest=bits=>Math.max(0,...(bits.match(/0+/g)||[]).map(v=>v.length));
    const wave=(s,y)=>{
      let g='',v=0;
      Array.from(s).forEach((ch,i)=>{
        const x=52+26*i;
        g+=text(x+13,y,ch,ch==='0'?'hot':'fg');
        const next=v^(+ch);
        g+=path('M'+x+' '+(y+34-v*21)+' V'+(y+34-next*21)+'h26',ch==='0'?'hot':'done',2.5);
        v=next;
      });
      return g;
    };
    frames.push({title:'按 1 翻转，按 0 保持',note:'编码前最长连 0 为 '+longest(raw)+' 位，编码后为 '+longest(out)+' 位。相邻码字拼接处也不会超过 3 个连续的 0。',
      view:svg(320,135,text(23,43,'原始')+text(23,112,'编码')+wave(raw,18)+wave(out,87))});
    return frames;
  });

  demo('qam','星座图与符号判决',[
    ['m','调制方式',[[2,'BPSK'],[4,'QPSK'],[16,'16-QAM'],[64,'64-QAM']],16],
    ['rate','符号率',[[1200,'1200 Baud'],[2400,'2400 Baud'],[4800,'4800 Baud']],2400],
    ['shift','水平偏移',[[0,'无'],[14,'小'],[33,'中'],[75,'大']],33]
  ],({m,rate,shift})=>{
    const k=Math.log2(m),n=Math.sqrt(m),points=m===2?[[90,110],[230,110]]:
      seq(m).map(i=>[83+(i%n)*154/(n-1),187-Math.floor(i/n)*154/(n-1)]);
    const sent=m===2?0:m/2, [a,b]=points[sent],x=a+shift;
    const d=([u,v])=>Math.hypot(u-x,v-b);
    const got=points.reduce((j,p,i)=>d(p)<d(points[j])?i:j,0);
    function draw(step){
      let g=path('M65 110H268M160 14V206','line',1.5)+text(275,115,'I','muted')+text(160,13,'Q','muted');
      points.forEach(([u,v],i)=>{
        const selected=step>0&&i===sent;
        g+=dot(u,v,selected?'done':'edge',selected?6:3.5);
      });
      if(step>=2)g+=path('M'+a+' '+b+'H'+x,'hot',2)+dot(x,b,'hot',4);
      if(step===3)g+='<circle cx="'+points[got][0]+'" cy="'+points[got][1]+'" r="10" fill="none" stroke="var(--al-'+(got===sent?'ok':'bad')+')" stroke-width="2.5"/>';
      return svg(320,212,g)+row('比特率',[rate+' × '+k,rate*k+' bps'],{1:'ok'});
    }
    return [
      {title:m+' 个星座点',note:'每个码元可表示 '+k+' 比特，每秒发 '+rate+' 个码元。图中各阶星座按固定横向范围示意。',view:draw(0)},
      {title:'发送蓝色星座点',note:'I 和 Q 是两个正交分量。这里只在 I 轴方向施加一次确定的偏移。',view:draw(1)},
      {title:'接收橙色采样点',note:shift?'接收点向右移了 '+shift+' 个绘图单位。接收机将查找距离最近的合法星座点。':'没有偏移，橙色接收点和蓝色发送点重合。',view:draw(2)},
      {title:got===sent?'判决正确':'判到了其他码元',note:'圆圈标出最近的星座点。固定偏移量再改变调制阶数，观察点间距对判决的影响。',view:draw(3)}
    ];
  });

  demo('capacity','奈氏与香农的速率上限',[
    ['w','带宽',[[1,'1 kHz'],[3,'3 kHz'],[4,'4 kHz'],[8,'8 kHz']],3],
    ['levels','电平数',[2,4,8,16,64],16],
    ['db','信噪比',[[0,'0 dB'],[10,'10 dB'],[20,'20 dB'],[30,'30 dB'],[40,'40 dB']],30]
  ],({w,levels,db})=>{
    const ratio=10**(db/10),a=w*2*Math.log2(levels),b=w*Math.log2(1+ratio);
    const vals=[a,b,Math.min(a,b)],width=158/Math.max(a,b);
    function chart(step){
      let g='';
      vals.forEach((v,i)=>{
        const y=12+44*i;
        g+=text(34,y+18,['奈氏','香农','取小值'][i],'muted')+rect(72,y,158,24,'soft');
        if(step>=[0,2,3][i])g+=rect(72,y,v*width,24,i===2?'ok':i===1?'hot':'done')+text(273,y+18,round(v));
      });
      return svg(320,137,g)+row('单位',['kbit/s']);
    }
    return [
      {title:'先算理想低通上限',note:'2 × '+w+' kHz × log₂ '+levels+' = '+a+' kbit/s，每个码元携带 '+Math.log2(levels)+' 比特。',view:chart(0)},
      {title:'把分贝换成功率比',note:'信噪比为 '+db+' dB，信号功率与噪声功率之比为 10 的 '+(db/10)+' 次方，即 '+ratio+'。',view:chart(1)},
      {title:'再算有噪信道上限',note:w+' × log₂(1 + '+ratio+') ≈ '+round(b)+' kbit/s。',view:chart(2)},
      {title:'取两者中较小的上限',note:'按题设模型，'+(a<b?'奈氏':'香农')+'上限更低，理论速率不超过约 '+round(vals[2])+' kbit/s。实际吞吐量还受编码开销等因素影响。',view:chart(3)}
    ];
  });

  demo('fdm','频分复用与保护带',[
    ['n','用户数',[2,3,4,5],3],
    ['gap','保护带',[[0,'0 kHz'],[1,'1 kHz'],[2,'2 kHz']],1]
  ],({n,gap})=>{
    const bw=(24-(n-1)*gap)/n;
    return seq(n+1).map(i=>{
      let g=rect(25,20,270,75,'soft');
      for(let j=0;j<i;j++){
        const x=25+(bw+gap)*j*11.25;
        g+=rect(x,20,bw*11.25,75,j===i-1?'hot':'done',.2)+text(x+bw*5.625,64,'站'+(j+1));
        if(j>0)g+=rect(x-gap*11.25,20,gap*11.25,75,'edge',.6);
      }
      g+=path('M25 99H295','edge',1)+text(25,119,'0')+text(280,119,'24 kHz');
      return {title:i===0?'在 24 kHz 内等分可用频带':'分配第 '+i+' 个频带',
        note:i===0?'相邻频带间留 '+gap+' kHz，共需 '+(n-1)+' 处保护带，扣除后每个用户可分 '+round(bw)+' kHz。':
          '站 '+i+' 占用 '+round((i-1)*(bw+gap))+' 至 '+round(i*bw+(i-1)*gap)+' kHz。'+(i===n?'各站可同时发送。':'下一站从 '+round(i*(bw+gap))+' kHz 开始。'),
        view:svg(320,128,g)+row('带宽分配',['有效 '+(24-(n-1)*gap)+' kHz','保护带 '+(n-1)*gap+' kHz'])};
    });
  });

  demo('tdm','固定时隙与按需分配',[
    ['load','各站待发量',[[0,'A3 B0 C1'],[1,'A2 B2 C2'],[2,'A0 B1 C3'],[3,'A1 B3 C1']],0]
  ],({load})=>{
    const todo=[[3,0,1],[2,2,2],[0,1,3],[1,3,1]][load],users=['A','B','C'];
    const fixed=seq(3*Math.max(...todo)).map(i=>todo[i%3]>Math.floor(i/3)?users[i%3]:'·');
    const dyn=fixed.filter(s=>s!=='·'),frames=[];
    for(let t=0;t<=fixed.length;t++){
      let g='';
      [fixed,dyn].forEach((schedule,r)=>{
        const y=34+r*56;
        g+=text(27,y+21,r?'STDM':'TDM','muted',14);
        for(let i=0;i<fixed.length;i++){
          const x=56+i*28;
          if(!r)g+=text(x+12,22,users[i%3],'muted',14);
          if(i>=schedule.length)continue;
          const label=schedule[i],c=i>=t?'line':label==='·'?'bad':i===t-1?'hot':'done';
          g+=rect(x,y,24,32,c,.18);
          if(i<t)g+=text(x+12,y+22,label==='·'?'空':label,c);
        }
      });
      const used=fixed.slice(0,t).filter(s=>s!=='·').length;
      frames.push({title:t===0?'同一批分组，比较所需时隙':'已过 '+t+' 个时隙',
        note:t===0?'上行固定轮转 A、B、C。下行按相同轮转顺序跳过空队列，每个分组带站号。暂忽略地址开销。':
          t===fixed.length?'按整帧计，TDM 使用 '+t+' 个时隙，其中 '+(t-used)+' 个留空。STDM 用 '+dyn.length+' 个时隙发完。':
          'TDM 本时隙'+(fixed[t-1]==='·'?'空置。':'给 '+fixed[t-1]+' 站发送。')+(t>dyn.length?'STDM 已发完全部分组。':'STDM 发送 '+dyn[t-1]+' 站分组。'),
        view:svg(320,132,g)+row('已发分组',['TDM '+used,'STDM '+Math.min(t,dyn.length)])});
    }
    return frames;
  });

  demo('cdma','CDMA 叠加与解码',['A','B','C'].map((id,i)=>[id,'站 '+id,[[1,'发 1'],[-1,'发 0'],[0,'静默']],[1,-1,0][i]]),({A,B,C})=>{
    const chips=[[-1,-1,-1,1,1,-1,1,1],[-1,-1,1,-1,1,1,1,-1],[-1,1,-1,1,1,1,-1,-1]];
    const sent=chips.map((r,i)=>r.map(v=>v*[A,B,C][i]));
    const mix=seq(8).map(i=>sum(sent.map(r=>r[i])));
    const labels=['A','B','C'],frames=[],decoded=[];
    const mark=(i,c)=>Object.fromEntries(seq(8).map(j=>[i+','+j,c]));
    function draw(i){
      const mul=seq(8).map(j=>i<0?'·':chips[i][j]*mix[j]);
      return grid([...sent,mix,mul],{...mark(3,'done'),...mark(i<0?3:4,'hot')},['A','B','C','M','积'],seq(8).map(j=>j+1))+
        row('解码',labels.map((s,k)=>s+' '+(decoded[k]??'？')),labels.map((_,k)=>k<=i?'ok':'off'));
    }
    frames.push({title:'三个站逐列相加',note:'发 1 用原码，发 0 用反码，静默用全零。M 行为叠加信号，假设各站同步且无噪声。',view:draw(-1)});
    chips.forEach((code,i)=>{
      const product=sum(code.map((v,j)=>v*mix[j]));
      decoded.push(product===0?'静默':product>0?'发 1':'发 0');
      frames.push({title:'分离站 '+labels[i]+' 的信号',note:'用 M 乘以 '+labels[i]+' 的原码片 '+code.join(' ')+'，逐位相乘后求和。'+product+' ÷ 8 = '+product/8+'，所以该站'+decoded[i]+'。',view:draw(i)});
    });
    return frames;
  });
})();
