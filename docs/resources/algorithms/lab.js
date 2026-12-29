/* Shared player for the inline algorithm examples. No third-party runtime. */
(() => {
  'use strict';
  const catalog = new Map();
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
  const states = new Set(['done','hot','ok','bad','off']);
  const state = mark => states.has(mark) ? ' al-' + mark : '';

  function demo(id, name, make, configure) {
    if (catalog.has(id)) throw new Error('重复演示 ' + id);
    catalog.set(id, {name, make, configure});
  }

  function bars(values, marks={}, labels) {
    const max = Math.max(...values.map(Math.abs), 1);
    return '<div class="al-bars">' + values.map((n,i) => {
      const h = Math.max(1, Math.abs(n) * 100 / max);
      return '<div class="al-bar'+state(marks[i])+'" data-value="'+esc(n)+'">' +
        '<div class="al-stick" style="height:'+h+'%"><span>'+esc(n)+'</span></div>' +
        '<span class="al-index">'+esc(labels ? labels[i] : i)+'</span></div>';
    }).join('')+'</div>';
  }

  function row(label, values, marks={}) {
    const title = label ? '<span class="al-key">'+esc(label)+'</span>' : '';
    return '<div class="al-row">'+title+'<div class="al-cells">'+
      (values.length ? values.map((v,i) => '<span class="al-cell'+state(marks[i])+'">'+esc(v)+'</span>').join('') :
        '<span class="al-empty">∅</span>')+'</div></div>';
  }

  function grid(values, marks={}, rows=[], cols=[]) {
    const width = Math.max(...values.map(r => r.length), cols.length) + (rows.length ? 1 : 0);
    const heading = v => '<span class="al-head">'+esc(v)+'</span>';
    const head = cols.length ? (rows.length ? heading('') : '') + cols.map(heading).join('') : '';
    const cells = values.map((r,i) => (rows.length ? heading(rows[i]) : '')+
      r.map((v,j) => '<span class="al-cell'+state(marks[i+','+j])+'">'+esc(v)+'</span>').join('')).join('');
    return '<div class="al-grid" style="--n:'+width+'">'+head+cells+'</div>';
  }

  function lines(values, marks={}) {
    return '<div class="al-lines">'+values.map((v,i) =>
      '<div class="al-line'+state(marks[i])+'">'+esc(v)+'</div>').join('')+'</div>';
  }

  function svg(w,h,body) {
    return '<svg class="al-drawing" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>';
  }

  // Layout is deferred until the actual article width is known.
  function graph(nodes, edges, opts={}) {
    return '<div class="al-network" data-net="'+esc(JSON.stringify([nodes,edges,opts]))+'"></div>';
  }
  window.AlgoLab = Object.freeze({demo, bars, row, grid, graph, lines, svg});

  function graphHeight(opt, width) {
    return opt.dijkstra ? (width < 440 ? 251 : 294) : opt.height || 232;
  }
  function paint(net) {
    const width = net.clientWidth;
    if (!width || +net.dataset.w === width) return;
    net.dataset.w = width;
    const [pts, edges, opt] = JSON.parse(net.dataset.net);
    const dij = opt.dijkstra;
    const compact = width < 440;
    const h = graphHeight(opt, width);
    const vertices = new Map(), nodes = opt.nodes || {}, colors = opt.edges || {};
    const labels = opt.labels || {};
    const px = dij ? Math.max(27,Math.min(width*.075,48)) : Math.min(42, Math.max(22, 7 + 3.7*Math.max(0,...Object.values(labels).map(x=>String(x).length))));
    const py = dij ? (compact ? 53 : 60) : 25;
    const bottom = dij ? py : Object.keys(labels).length ? 43 : 25;
    const ptsXY = pts.map(([id,x,y]) => {
      const p = [px+x*(width-2*px)/100,py+y*(h-py-bottom)/100];
      vertices.set(String(id),p);
      return p;
    });
    const dist = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
    const gap = Math.min(...ptsXY.flatMap((a,i)=>ptsXY.slice(i+1).map(b=>dist(a,b))));
    const r = Math.max(9,Math.min(gap*.36, dij ? (compact?16:22) : compact?15:18));
    const xy = id => vertices.get(String(id));
    const ink = mark => states.has(mark) ? 'var(--al-'+mark+')' : 'var(--al-edge)';
    const annotation = (x,y,t,size,color='var(--al-fg)',weight=550) =>
      '<text x="'+x+'" y="'+(y+size*.34)+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'" text-anchor="middle">'+esc(t)+'</text>';
    const occupied = ptsXY.map(p=>[...p,r+7]);
    const lineSegments = edges.map(([a,b])=>[xy(a),xy(b)]);
    const segDist = (p,a,b) => {
      const dx=b[0]-a[0],dy=b[1]-a[1];
      const t=Math.min(1,Math.max(0,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));
      return dist(p,[a[0]+t*dx,a[1]+t*dy]);
    };
    let circles='', tracks='', captions='';
    for(const [id] of pts) {
      const [x,y]=xy(id);
      const color=ink(nodes[id]), focused=String(id)===String(opt.focus);
      const done=dij && nodes[id]==='done';
      const font=Math.max(10,Math.min(r*.96,r*2.52/Math.max(1,String(id).length),dij?19:15));
      const stroke=focused?2.7:nodes[id]?2.1:1.4;
      if (focused) circles+='<circle class="al-pulse" cx="'+x+'" cy="'+y+'" r="'+(r+5)+'" fill="none" stroke="'+color+'" opacity=".68" stroke-width="1.5"/>';
      circles+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+color+'" stroke-width="'+stroke+'" fill="var(--al-bg)"/>';
      if(nodes[id]) circles+='<circle cx="'+x+'" cy="'+y+'" r="'+(r-1)+'" fill="'+color+'" opacity=".14"/>';
      circles+=annotation(x,y,id,font,nodes[id]==='off'?'var(--al-muted)':'var(--al-fg)',650);
      if (done) {
        const cx=x+r*([0,2].includes(id)?-.74:.74),cy=y+r*([2,4].includes(id)?.73:-.73);
        circles+='<circle cx="'+cx+'" cy="'+cy+'" r="7" fill="'+color+'" stroke="var(--al-bg)" stroke-width="1.2"/>'+
          '<path d="M'+(cx-3)+' '+cy+'l2.1 2.1 4-4.4" stroke="var(--al-bg)" fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>';
      }
      if(labels[id]!=null && labels[id]!=='') {
        const size=compact?12:13, label=String(labels[id]);
        const offset=(dij && [1,3].includes(id)?-1:1)*(r+16);
        const hw=label.length*size*.46+3;
        const lx=Math.max(hw,Math.min(width-hw,x)), ly=y+offset;
        occupied.push([lx,ly,hw+3]);
        captions+='<rect x="'+(lx-hw)+'" y="'+(ly-8)+'" width="'+(2*hw)+'" height="17" rx="4" fill="var(--al-bg)"/>'+
          annotation(lx,ly,label,size,!nodes[id]||nodes[id]==='off'?'var(--al-muted)':color,600);
      }
    }
    // Keep weights away from other arrows, vertices and prior labels.
    const order = edges.map((_,i)=>i).sort((i,j)=>Number(!!colors[i])-Number(!!colors[j]));
    for(const i of order) {
      const [a,b,w]=edges[i], [ax,ay]=xy(a), [bx,by]=xy(b);
      const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1;
      const ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
      const parallel=opt.directed && edges.some(([l,m])=>String(l)===String(b)&&String(m)===String(a));
      const shift=parallel?r*.47:0;
      const trim=Math.min(len*.43,Math.sqrt((r+3)**2-shift**2));
      const x0=ax+ux*trim+nx*shift,y0=ay+uy*trim+ny*shift;
      const x1=bx-ux*trim+nx*shift,y1=by-uy*trim+ny*shift;
      const mark=colors[i], selected=mark&&mark!=='off', color=ink(mark);
      const head=opt.directed?Math.min(selected?8:7,Math.max(4,len-2*trim-1)):0;
      const ex=x1-ux*head,ey=y1-uy*head;
      const route='M'+x0+' '+y0+'L'+ex+' '+ey;
      tracks+='<path d="'+route+'" fill="none" stroke="'+color+'" stroke-width="'+(selected?2.9:1.55)+'" stroke-linecap="round"'+
        (mark==='bad'?' stroke-dasharray="4 4"':mark==='hot'?' pathLength="1" class="al-flow"':'')+'/>';
      if (head) tracks+='<polygon points="'+[[x1,y1],[ex+nx*head*.52,ey+ny*head*.52],[ex-nx*head*.52,ey-ny*head*.52]].map(q=>q.join(',')).join(' ')+'" fill="'+color+'"/>';
      if(w==null||w==='') continue;
      const hw=Math.max(8,4.1*String(w).length+2);
      const side=width<395?-1:1;
      const prefer=dij?[-1,side,-1,-1,1,1,1,1,-1,side][i]:(parallel?1:dy<=0?-1:1);
      let best=Infinity, center;
      for(const t of [.5,.38,.62,.27,.73]) for(const side of [prefer,-prefer,0]){
        const q=[x0+(x1-x0)*t+nx*side*13,y0+(y1-y0)*t+ny*side*13];
        let cost=Math.abs(.5-t)*20+(side===prefer?0:side?4:11);
        if(q[0]<hw||q[0]>width-hw||q[1]<9||q[1]>h-9) cost+=1000;
        for(const obstacle of occupied) cost+=12*Math.max(0,obstacle[2]+hw-3-dist(q,obstacle));
        for(let j=0;j<edges.length;j++) if(j!==i) cost+=5*Math.max(0,hw+1-segDist(q,...lineSegments[j]));
        if(cost<best){best=cost;center=q;}
      }
      const [x,y]=center;
      occupied.push([x,y,hw+5]);
      captions+='<rect x="'+(x-hw)+'" y="'+(y-8)+'" width="'+(2*hw)+'" height="16" rx="4" fill="var(--al-bg)"/>'+
        annotation(x,y,w,compact?12:14,selected?color:'var(--al-muted)',selected?650:500);
    }
    const alternative = edges.map(([a,b,w])=>a+(opt.directed?' 到 ':' 与 ')+b+(w!=null?' 权重 '+w:'')).join('，');
    net.innerHTML='<svg class="al-map" width="'+width+'" height="'+h+'" viewBox="0 0 '+width+' '+h+'" role="img" aria-label="'+esc(alternative)+'">'+tracks+circles+captions+'</svg>';
  }


  let running = null;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const icons = {
    play: '<path fill="currentColor" d="M5 3.5 17 10 5 16.5Z"/>',
    pause:'<path fill="currentColor" d="M5 4h3.6v12H5zm6.4 0H15v12h-3.6z"/>',
    next:'<path d="m7 4 6 6-6 6"/>',
    prev:'<path d="m13 4-6 6 6 6"/>',
    replay:'<path d="M3.5 3.5v5h5M3.5 8a7 7 0 1 1 .3 5"/>',
    steps:'<path d="M3 15V9m5 6V5m5 10v-4m5 4V3"/>'
  };
  const icon = name => '<svg class="al-icon" width="17" height="17" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">'+icons[name]+'</svg>';

  function mount(root) {
    const ids=root.dataset.algos.split(/\s+/);
    const choices=ids.map(id=>catalog.get(id));
    if (choices.some(c=>!c)) throw Error('未找到算法 '+ids.join(' '));
    const cache=new Map(), shared=new Map();
    const adjustable=choices.some(item=>item.configure);
    const tabs=choices.length>1?'<div class="al-options" role="group" aria-label="切换演示">'+
      choices.map(c=>'<button type="button" class="al-choice">'+esc(c.name)+'</button>').join('')+'</div>':'';
    root.innerHTML='<div class="al-top"><span class="al-label">'+icon('steps')+(adjustable?'交互实验':'逐步演示')+'</span>'+
      '<span class="al-name"></span><span class="al-num"></span></div>'+tabs+
      (adjustable?'<div class="al-params"></div>':'')+
      (ids[0]==='dijkstra'?'<div class="al-legend"><span>已确定</span><span>本轮处理</span><span>箭头旁为边权</span></div>':'')+
      '<div class="al-stage"></div>'+
      '<div class="al-caption" aria-live="polite" aria-atomic="true"><div class="al-title"></div><div class="al-note"></div></div>'+
      '<div class="al-slider"><input type="range" aria-label="跳至步骤" min="1" value="1" step="1"></div>'+
      '<div class="al-controls"><button type="button" class="al-prev">'+icon('prev')+'上一步</button>'+
      '<button type="button" class="al-play"></button>'+
      '<button type="button" class="al-next">下一步'+icon('next')+'</button>'+
      '<select aria-label="播放速度" class="al-speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></div>';
    const el=s=>root.querySelector('.al-'+s);
    const play=el('play'), prev=el('prev'), next=el('next'), slider=root.querySelector('input');
    const speed=el('speed'), stage=el('stage'), status=el('caption');
    const tabsList=Array.from(root.querySelectorAll('.al-choice'));
    let frames=[], index=0, task=0, timer=null;
    let label='';
    root.setAttribute('role','group');
    root.setAttribute('aria-label',choices.map(c=>c.name).join('、')+'演示');

    function setPlay() {
      const state=timer!==null?'pause':index===frames.length-1?'replay':'play';
      if (label!==state) {
        label=state;
        play.innerHTML=icon(state)+({play:'播放',pause:'暂停',replay:'重播'})[state];
      }
      status.setAttribute('aria-live',timer===null?'polite':'off');
    }
    function pause() {
      clearTimeout(timer);
      timer=null;
      if (running===pause) running=null;
      setPlay();
    }
    function draw(animate) {
      const f=frames[index];
      const old=new Map();
      if(animate && !motion.matches) stage.querySelectorAll('.al-bar').forEach(b=>{
        if(!old.has(b.dataset.value)) old.set(b.dataset.value,[]);
        old.get(b.dataset.value).push(b.getBoundingClientRect().left);
      });
      el('title').textContent=f.title;
      el('note').textContent=f.note;
      el('num').textContent=(index+1)+' / '+frames.length;
      stage.innerHTML=f.view;
      stage.querySelectorAll('.al-network').forEach(paint);
      if(animate && !motion.matches && stage.animate) {
        stage.querySelectorAll('.al-bar').forEach(b=>{
          const from=old.get(b.dataset.value)?.shift();
          const dx=from===undefined?0:from-b.getBoundingClientRect().left;
          if(dx) b.animate([{transform:'translateX('+dx+'px)'},{transform:'translateX(0)'}],
                            {duration:330,easing:'cubic-bezier(.2,.8,.3,1)'});
        });
        stage.querySelectorAll('.al-cell.al-hot,.al-cell.al-ok').forEach(cell=>
          cell.animate([{transform:'scale(.9)',opacity:.6},{transform:'scale(1)',opacity:1}],{duration:235}));
      }
      prev.disabled=index===0;
      next.disabled=index===frames.length-1;
      slider.value=String(index+1);
      slider.setAttribute('aria-valuetext','第 '+(index+1)+' 步，'+f.title);
      slider.style.setProperty('--fraction',(100*index/Math.max(1,frames.length-1))+'%');
      setPlay();
    }
    // Measure the current example once at this width. Keep the slider and
    // buttons still when a queue grows, a chart changes or a caption wraps.
    let layout='';
    function reserveSpace() {
      const width=stage.getBoundingClientRect().width, key=task+'-'+width;
      if(!width || key===layout) return;
      layout=key;
      const probe=document.createElement('div');
      probe.className='al-probe';
      probe.setAttribute('aria-hidden','true');
      probe.style.width=width+'px';
      probe.innerHTML=frames.map(f=>'<div class="al-stage">'+f.view+'</div>'+
        '<div class="al-caption"><div class="al-title">'+esc(f.title)+'</div>'+
        '<div class="al-note">'+esc(f.note)+'</div></div>').join('');
      probe.querySelectorAll('.al-network').forEach(net=>{
        net.style.height=graphHeight(JSON.parse(net.dataset.net)[2],width)+'px';
      });
      root.append(probe);
      const height=sel=>Math.max(...Array.from(probe.querySelectorAll(sel),node=>node.getBoundingClientRect().height));
      const viewHeight=height('.al-stage'), noteHeight=height('.al-caption');
      probe.remove();
      stage.style.minHeight=Math.ceil(viewHeight)+'px';
      status.style.minHeight=Math.ceil(noteHeight)+'px';
    }
    function restart(nextFrames) {
      pause();
      index=0;
      frames=nextFrames;
      layout='';
      slider.max=String(frames.length);
      reserveSpace();
      draw(false);
    }
    function choose(n) {
      pause();
      task=n;
      const item=choices[task];
      el('name').textContent=tabsList.length?'':item.name;
      tabsList.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===n)));
      root.dataset.active=ids[n];
      if (adjustable) el('params').replaceChildren();
      if (item.configure) {
        item.configure(el('params'),values=>restart(item.make(values)),shared);
      } else {
        if (!cache.has(task)) cache.set(task,item.make());
        restart(cache.get(task));
      }
    }
    function seek(to,animate=true) {
      pause();
      index=Math.max(0,Math.min(to,frames.length-1));
      draw(animate);
    }
    function tick() {
      index=index===frames.length-1?0:index+1;
      if (index===frames.length-1) pause();
      else timer=setTimeout(tick,2600/Number(speed.value));
      draw(true);
    }
    play.addEventListener('click',()=>{
      if(timer!==null) return pause();
      if(running) running();
      running=pause;
      tick();
    });
    prev.addEventListener('click',()=>seek(index-1));
    next.addEventListener('click',()=>seek(index+1));
    slider.addEventListener('input',()=>seek(slider.valueAsNumber-1,false));
    speed.addEventListener('change',()=>{
      if(timer!==null) {
        clearTimeout(timer);
        timer=setTimeout(tick,2600/Number(speed.value));
      }
    });
    tabsList.forEach((button,n)=>button.addEventListener('click',()=>choose(n)));
    root.addEventListener('keydown',event=>{
      if(event.target===slider || event.target.tagName==='SELECT' || event.metaKey || event.ctrlKey || event.altKey) return;
      if(event.key==='ArrowLeft'||event.key==='ArrowRight') {
        event.preventDefault();
        seek(index+(event.key==='ArrowLeft'?-1:1));
      }
    });
    if (hideObserver) hideObserver.observe(root);
    stage.updateLayout=reserveSpace;
    if (resizeObserver) resizeObserver.observe(stage);
    root.hidden=false;
    choose(0);
    root.pausePlayback=pause;
  }
  const hideObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(e=>{ if(!e.isIntersecting && running===e.target.pausePlayback) running?.(); });
  }) : null;
  const resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(entries=>{
    entries.forEach(({target})=>{
      target.updateLayout();
      target.querySelectorAll('.al-network').forEach(paint);
    });
  }) : null;
  document.addEventListener('visibilitychange',()=>{if(document.hidden) running?.();});
  window.addEventListener('pagehide',()=>running?.());
  function init() {
    document.querySelectorAll('.algo-lab[data-algos]').forEach(root=>{
      try { mount(root); } catch(e) { root.hidden=true; console.error('算法演示未载入',root.id,e); }
    });
  }
  if (document.readyState==='complete') setTimeout(init,0);
  else document.addEventListener('DOMContentLoaded',init,{once:true});
})();
