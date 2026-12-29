/* Network experiments share the course player, with recomputable inputs. */
(() => {
  'use strict';
  const {svg}=window.AlgoLab;
  const escape=value=>String(value).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);

  function demo(id,name,controls,make) {
    // Values are never read as free-form HTML. Use the selected index to
    // retain the declared type (e.g. a numeric window or a bit string).
    function configure(container,run,shared) {
      const fields=controls.map(([key,text,options,initial])=>{
        const label=document.createElement('label');
        label.textContent=text;
        const select=document.createElement('select');
        select.name=key;
        const values=options.map(o=>Array.isArray(o)?o:[o,o]);
        const start=values.findIndex(([v])=>v===initial);
        if(start<0) throw Error(id+' 缺少默认选项 '+key);
        for (const [v,caption] of values) select.add(new Option(caption,String(v)));
        const retained=values.findIndex(([v])=>v===shared.get(key));
        select.selectedIndex=retained<0 ? start : retained;
        select.addEventListener('change',update);
        label.append(select);
        container.append(label);
        return {key,select,values,start};
      });
      const reset=document.createElement('button');
      reset.type='button';
      reset.textContent='还原参数';
      reset.addEventListener('click',()=>{
        fields.forEach(({select,start})=>select.selectedIndex=start);
        update();
      });
      container.append(reset);
      function update() {
        const params={};
        for(const {key,select,values} of fields) {
          params[key]=values[select.selectedIndex][0];
          shared.set(key,params[key]);
        }
        reset.disabled=fields.every(f=>f.select.selectedIndex===f.start);
        run(params);
      }
      update();
    }
    window.AlgoLab.demo(id,name,make,configure);
  }

  const color=key=>'var(--al-'+key+')';
  const text=(x,y,s,size=14,fill='fg',anchor='middle')=>
    '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color(fill)+'" font-weight="550" text-anchor="'+anchor+'">'+escape(s)+'</text>';
  function flow(actors,events) {
    const visible=events.slice(-7);
    const w=336, step=39, h=43+step*visible.length;
    const pad=actors.length===2?50:35;
    const at=i=>pad+(w-pad*2)*i/(actors.length-1);
    let g='';
    actors.forEach((name,i)=>{
      const x=at(i);
      g+='<path d="M'+x+' 25V'+(h-1)+'" stroke="var(--al-edge)" stroke-dasharray="4 4"/>';
      g+=text(x,16,name,actors.length>4?12:14);
    });
    visible.forEach(([from,to,label,mark='done'],i)=>{
      const x=at(from),lost=mark==='bad',target=at(to),dir=Math.sign(target-x);
      const end=lost?x+(target-x)*.73:target,y=56+step*i,c=color(mark);
      if(!dir) {
        g+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+c+'"/>';
      } else {
        g+='<path d="M'+x+' '+y+'H'+(end-dir*(lost?6:7))+'" fill="none" stroke-width="2.2" stroke="'+c+'"'+
          (mark==='off'?' stroke-dasharray="5 3"':i===visible.length-1?' pathLength="1" class="al-flow"':'')+'/>';
        g+=lost?'<path d="M'+(end-5)+' '+(y-5)+'l10 10m-10 0 10-10" stroke="'+c+'" stroke-width="2.8"/>':
          '<path d="M'+end+' '+y+'l'+(-dir*9)+' -4.6v9.2Z" fill="'+c+'"/>';
      }
      const units=Array.from(String(label)).reduce((s,v)=>s+(v.charCodeAt(0)>255?1:.59),0);
      const size=Math.min(14,302/Math.max(1,units));
      const box=Math.min(w,Math.ceil(units*size+12));
      const center=Math.max(box/2,Math.min(w-box/2,(x+target)/2));
      g+='<rect x="'+(center-box/2)+'" y="'+(y-25)+'" rx="4" width="'+box+'" height="20" fill="var(--al-bg)"/>';
      g+=text(center,y-10,label,size,mark==='off'?'muted':mark);
    });
    return svg(w,h,g);
  }

  function plot(values,opts={}) {
    const {start=1,x='轮次',y='',count=values.length,max=0,threshold,hot='hot'}=opts;
    const cap=Math.max(...values,1,max,threshold||0);
    const X=i=>38+i*278/Math.max(count-1,1), Y=v=>169-135*v/cap;
    let g=text(8,16,y,13,'muted','start')+text(324,210,x,13,'muted','end');
    for(const fraction of [0,.25,.5,.75,1]) {
      const v=cap*fraction,py=Y(v);
      g+='<path d="M38 '+py+'H316" stroke="var(--al-line)"/>'+text(33,py+4,+v.toFixed(1),12,'muted','end');
    }
    if(threshold!=null) {
      g+='<path d="M38 '+Y(threshold)+'H316" stroke="var(--al-bad)" stroke-width="1.6" stroke-dasharray="5 4"/>';
      g+=text(322,16,'门限 '+threshold,13,'bad','end');
    }
    for(let i=0;i<count;i+=Math.max(1,Math.ceil(count/9))) g+=text(X(i),188,start+i,12,'muted');
    g+='<polyline points="'+values.map((v,i)=>X(i)+','+Y(v)).join(' ')+'" fill="none" stroke-width="2.6" stroke-linejoin="round" stroke="var(--al-done)"/>';
    values.forEach((v,i)=>{
      const last=i===values.length-1;
      g+='<circle cx="'+X(i)+'" cy="'+Y(v)+'" r="'+(last?5:3.4)+'" fill="'+color(last?hot:'done')+'" stroke="var(--al-bg)" stroke-width="1"/>';
    });
    return svg(336,216,g);
  }
  window.NetLab=Object.freeze({...window.AlgoLab,demo,flow,plot});
})();
