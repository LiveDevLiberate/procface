// 双主题对比度、控件边界/尺寸、状态与空态、焦点裁切、断点与窄屏滚动提示验收。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');

const html=path.resolve(__dirname,'../web/procface-web.html');
const pairs=['accent','cpu','load','mem','disk','net','irq'];
const breakpoints=[{width:1440,charts:4,topology:6},{width:1121,charts:4,topology:6},{width:1120,charts:2,topology:6},
  {width:1081,charts:2,topology:6},{width:1080,charts:2,topology:3},{width:641,charts:2,topology:3},
  {width:640,charts:1,topology:2},{width:375,charts:1,topology:2}];

const fixture=async()=>{
 const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 base='http://192.0.2.1:9387';session='visual';viewSession=base+'|'+session;connected=true;
 $('connectionConfig').open=false;$('device').textContent='设备：'+base;
 $('intervalState').textContent='采样间隔：1 s';$('connection').textContent='已连接';$('connection').dataset.state='ok';
 showTrace({state:'running',options:{pid:42},identity:{pid:42,starttime_ticks:123}});
 const b=(sequence,group,metrics)=>({session_id:session,sequence,uptime_s:sequence,group,complete:true,processes:[],samples:metrics.map(([metric,entity,value,unit])=>({session_id:session,sequence,uptime_s:sequence,metric,entity,value,unit,kind:'gauge',status:'ok'}))});
 for(let n=1;n<=3;n++)await ingest(b(n,'system',[['cpu.usage','cpu',n*10,'percent'],['load.1m','system',n/10,'tasks'],['memory.available_bytes','system',1024*1024*n,'bytes'],['disk.read_bytes_per_second','sda',n*1024,'bytes/second'],['network.rx_bytes_per_second','eth0',n*2048,'bytes/second'],['interrupts.per_second','cpu0',n*100,'per_second']]));
 await ingest({...b(4,'process',[]),processes:Array.from({length:40},(_,i)=>({identity:{pid:i===0?42:100+i,starttime_ticks:123},name:'proc'+(i+1),state:i%7===3?'D':'R',uid:0,rss_bytes:4096*(i+1),threads:1+i%4,cpu_seconds:i,cpu_percent:i%17}))});
 await ingest(b(5,'trace',[['process.cpu_usage','process:42:123',5,'percent'],['process.rss_bytes','process:42:123',4096,'bytes'],['trace.status','process:42:123',{name:'worker',threads:2},'text']]));
 render();await raf();
};

const fixtureSource='('+fixture.toString()+')()';

(async()=>{
 const server=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end(fs.readFileSync(html));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:process.env.PROCFACE_BROWSER_CHANNEL||'msedge',headless:true});
 const evidence={};
 try{
  for(const scheme of ['light','dark']){
   const context=await browser.newContext({viewport:{width:1280,height:820},deviceScaleFactor:2,colorScheme:scheme});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url);
   await page.waitForFunction(()=>db!==null);
   const empty=await page.evaluate(async()=>{
    const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    render();await raf();
    const box=sel=>{const e=document.querySelector(sel);if(!e)return null;const s=getComputedStyle(e),r=e.getBoundingClientRect();
      return {height:Math.round(r.height*10)/10,borderStyle:s.borderTopStyle,borderWidth:s.borderTopWidth,text:e.textContent};};
    const result={charts:box('#chartsEmpty')};
    switchTab('process');await raf();
    result.processes=box('#processesEmpty td');
    switchTab('trace');await raf();
    result.trace=box('#traceFieldsEmpty');
    switchTab('overview');await raf();
    const height=sel=>{const e=document.querySelector(sel);return e?Math.round(e.getBoundingClientRect().height*10)/10:null;};
    result.heights={address:height('#address'),connect:height('#connect'),language:height('#language'),refresh:height('#refreshHistory'),tab:height('#label-overview')};
    const prev=$('language').value;
    $('language').value='en';$('language').dispatchEvent(new Event('change'));await raf();
    result.i18nEn={charts:$('chartsEmpty')?.textContent,processes:document.querySelector('#processesEmpty td')?.textContent,
      trace:$('traceFieldsEmpty')?.textContent,hint:$('processScrollHint')?.textContent,aria:$('processScroll')?.getAttribute('aria-label')};
    $('language').value=prev;$('language').dispatchEvent(new Event('change'));await raf();
    const focus=$('address');
    focus.focus({focusVisible:true});
    const fs=getComputedStyle(focus);
    result.focus={outlineWidth:fs.outlineWidth,outlineOffset:fs.outlineOffset,outlineColor:fs.outlineColor};
    focus.blur();
    return result;
   });
   const raw=await page.evaluate(async src=>{
    const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const rgba=s=>{if(!s)return null;if(s[0]==='#'){const h=s.slice(1);return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),1];}const m=/rgba?\(([^)]+)\)/.exec(s);if(!m)return null;const p=m[1].split(/[ ,/]+/).filter(Boolean).map(Number);return[p[0],p[1],p[2],p[3]??1];};
    const composite=(fg,bg)=>fg[3]>=1?[fg[0],fg[1],fg[2]]:[fg[0]*fg[3]+bg[0]*(1-fg[3]),fg[1]*fg[3]+bg[1]*(1-fg[3]),fg[2]*fg[3]+bg[2]*(1-fg[3])];
    const lum=c=>{const f=v=>{v/=255;return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;};return 0.2126*f(c[0])+0.7152*f(c[1])+0.0722*f(c[2]);};
    const ratio=(a,b)=>{const x=lum(a),y=lum(b);return Math.round(((Math.max(x,y)+0.05)/(Math.min(x,y)+0.05))*100)/100;};
    const tok=k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim();
    const ctx=k=>rgba(tok(k));
    const cs=sel=>getComputedStyle(document.querySelector(sel));
    const color=sel=>rgba(cs(sel).color);
    const border=sel=>rgba(cs(sel).borderTopColor);

    await eval(src);

    const text={
      body:ratio(color('body'),ctx('--bg')),version:ratio(color('#version'),ctx('--surface')),
      tableHead:ratio(color('thead th'),ctx('--surface-2')),chartMinmax:ratio(color('.chart-minmax'),ctx('--surface')),
      ghostAction:ratio(color('#refreshHistory'),ctx('--surface')),footer:ratio(color('.footbar'),ctx('--bg')),
      traceState:ratio(color('#traceState'),ctx('--surface')),processState:ratio(color('#processState'),ctx('--surface-2')),
      ok:ratio(ctx('--ok'),ctx('--surface')),warn:ratio(ctx('--warn'),ctx('--surface')),err:ratio(ctx('--err'),ctx('--surface'))
    };
    message('对比度检查',true);
    const messageBg=composite(rgba(cs('#message').backgroundColor),ctx('--bg'));
    const messageCheck={contrast:ratio(color('#message'),messageBg),symbol:getComputedStyle($('message'),'::before').content};
    message('');
    const controls={
      input:{value:border('#address'),token:ctx('--control-border'),onBg:ratio(border('#address'),ctx('--bg')),onSurface:ratio(border('#address'),ctx('--surface'))},
      select:{value:border('#language'),onBg:ratio(border('#language'),ctx('--bg')),onSurface:ratio(border('#language'),ctx('--surface'))},
      button:{value:border('#connect'),onBg:ratio(border('#connect'),ctx('--bg')),onSurface:ratio(border('#connect'),ctx('--surface'))},
      kbd:{value:border('.kbd'),onSurface:ratio(border('.kbd'),ctx('--surface'))},
      grid:{onSurface:ratio(ctx('--control-border'),ctx('--surface'))}
    };
    const curves={},pairs={};
    for(const name of ['accent','cpu','cpu-text','load','mem','disk','net','irq']){
      const r=ratio(ctx('--'+name),ctx('--surface'));
      curves[name]=r;
      if(name!=='cpu-text')pairs[name]=r;
    }
    const spot={ratio:ratio(rgba(cs('.chart-cur').color),ctx('--surface')),matches:rgba(cs('.chart-cur').color).join(',')===ctx('--cpu-text').join(',')};

    const height=sel=>{const e=document.querySelector(sel);return e?Math.round(e.getBoundingClientRect().height*10)/10:null;};
    const font=sel=>{const s=cs(sel);return {size:s.fontSize,line:s.lineHeight};};
    switchTab('trace');
    const heights={startTrace:height('#startTrace'),stopTrace:height('#stopTrace'),pid:height('#pid')};
    const fonts={message:font('#message'),traceState:font('#traceState'),processState:font('#processState'),historyState:font('#historyState')};
    switchTab('overview');

    const bar=$('historyToolbar');bar.dataset.busy='true';
    const busy={opacity:getComputedStyle(bar).opacity,shadow:getComputedStyle(bar).boxShadow,
      suffix:getComputedStyle($('traceState'),'::after').content};
    delete bar.dataset.busy;

    const clipRing=el=>{
      const r=el.getBoundingClientRect(),ring={left:r.left-4,top:r.top-4,right:r.right+4,bottom:r.bottom+4};
      for(let a=el.parentElement;a;a=a.parentElement){
        const s=getComputedStyle(a);
        if(s.overflowX==='visible'&&s.overflowY==='visible')continue;
        const ar=a.getBoundingClientRect();
        if(ring.left<ar.left-0.5||ring.top<ar.top-0.5||ring.right>ar.right+0.5||ring.bottom>ar.bottom+0.5)
          return a.id||a.className||a.tagName;
      }
      return null;
    };
    const focusCheck={};
    for(const [name,el]of [['refreshHistory',$('refreshHistory')],['chartOp',document.querySelector('.chart-ops button')]]){
      el.focus({focusVisible:true});
      const s=getComputedStyle(el);
      focusCheck[name]={outlineWidth:s.outlineWidth,outlineOffset:s.outlineOffset,outlineColor:s.outlineColor,clipped:clipRing(el)};
      el.blur();
    }
    switchTab('process');
    const acts=document.querySelectorAll('.tbl-act');
    for(const [name,el]of [['firstRow',acts[0]],['lastRow',acts[acts.length-1]]]){
      el.focus({focusVisible:true});
      const s=getComputedStyle(el);
      focusCheck[name]={outlineWidth:s.outlineWidth,outlineOffset:s.outlineOffset,outlineColor:s.outlineColor,clipped:clipRing(el)};
      el.blur();
    }
    $('processScroll').scrollTop=0;
    switchTab('overview');
    return {text,messageCheck,controls,curves,spot,pairs,heights,fonts,busy,focusCheck};
   },fixtureSource);
   const widths=[];
   const measureWidth=()=>page.evaluate(()=>({
     pageOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
     charts:getComputedStyle(document.querySelector('#charts')).gridTemplateColumns.split(' ').filter(Boolean).length,
     topology:getComputedStyle(document.querySelector('#topologyOverview')).gridTemplateColumns.split(' ').filter(Boolean).length,
     canvas:document.querySelector('#charts canvas')?.clientHeight
   }));
   await page.setViewportSize({width:1280,height:820});
   await page.waitForTimeout(80);
   const wide=await page.evaluate(async()=>{
    const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    switchTab('process');await raf();
    const process={hidden:$('processScrollHint').hidden,scrollWidth:$('processScroll').scrollWidth,clientWidth:$('processScroll').clientWidth};
    switchTab('overview');await raf();
    return {process};
   });
   for(const spec of breakpoints){
     await page.setViewportSize({width:spec.width,height:820});
     await page.waitForTimeout(100);
     const w=await measureWidth();
     widths.push({width:spec.width,...w});
   }
   const narrow=await page.evaluate(async()=>{
    const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    switchTab('process');await raf();
    const hint=$('processScrollHint'),hs=getComputedStyle(hint);
    const process={hidden:hint.hidden,scrollWidth:$('processScroll').scrollWidth,clientWidth:$('processScroll').clientWidth,font:hs.fontSize,marginTop:hs.marginTop,
      pageOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
    switchTab('overview');await raf();
    document.querySelector('.topology-card').click();await raf();
    const th=$('topologyScrollHint'),ts=getComputedStyle(th);
    const topology={hidden:th.hidden,scrollWidth:$('topology').scrollWidth,clientWidth:$('topology').clientWidth,font:ts.fontSize,marginTop:ts.marginTop,
      pageOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
    $('topologyBack').click();
    return {process,topology};
   });
   assert.deepEqual(errors,[]);
   evidence[scheme]={empty,raw:{...raw,widths},hints:{wide,narrow}};
   await context.close();
  }
  const fail=[];
  const check=(label,ok,detail)=>{if(!ok)fail.push(label+(detail===undefined?'':' → '+detail));};
  for(const scheme of ['light','dark']){
   const {empty,raw,hints}=evidence[scheme];
   for(const [name,value]of Object.entries(raw.text))check(`${scheme} 文本对比度 ${name}`,value>=4.5,value);
   check(`${scheme} 消息错误文本`,raw.messageCheck.contrast>=4.5,raw.messageCheck.contrast);
   check(`${scheme} 消息错误符号`,(raw.messageCheck.symbol||'').includes('■'),raw.messageCheck.symbol);
   for(const [name,c]of Object.entries(raw.controls)){
     const values=[c.onBg,c.onSurface,c.onSurface].filter(Number.isFinite);
     check(`${scheme} 控件边界 ${name}`,Math.min(...values)>=3,Math.min(...values));
   }
   for(const [name,c]of Object.entries(raw.curves))check(`${scheme} 曲线 ${name} 对比度`,c>=4.5,c);
   check(`${scheme} CPU 读数色`,raw.spot.matches&&raw.spot.ratio>=4.5,JSON.stringify(raw.spot));
   check(`${scheme} 输入框使用 control-border`,raw.controls.input.value.join(',')===raw.controls.input.token.join(','),raw.controls.input.value.join(','));
   check(`${scheme} kbd 使用 control-border`,raw.controls.kbd.value.join(',')===raw.controls.input.token.join(','),raw.controls.kbd.value.join(','));
   for(const [name,h]of Object.entries(raw.heights))check(`${scheme} 控件高度 ${name}`,Math.abs(h-24)<=0.6,h);
   for(const [name,f]of Object.entries(raw.fonts)){
     check(`${scheme} 状态字号 ${name}`,f.size==='11px',f.size);
     check(`${scheme} 状态行高 ${name}`,Math.abs(parseFloat(f.line)-11*1.35)<=0.3,f.line);
   }
   check(`${scheme} 忙碌条透明度`,Number(raw.busy.opacity)===0.8,raw.busy.opacity);
   check(`${scheme} 忙碌条 accent 内阴影`,/inset/.test(raw.busy.shadow)&&/2px/.test(raw.busy.shadow),raw.busy.shadow);
   check(`${scheme} 忙碌省略号`,raw.busy.suffix==='…'||raw.busy.suffix==='"…"',raw.busy.suffix);
   for(const [name,f]of Object.entries(raw.focusCheck)){
     check(`${scheme} 焦点宽度 ${name}`,f.outlineWidth==='2px',f.outlineWidth);
     check(`${scheme} 焦点偏移 ${name}`,f.outlineOffset==='2px',f.outlineOffset);
     check(`${scheme} 焦点裁切 ${name}`,f.clipped===null,f.clipped);
   }
   for(const [name,box]of [['charts',empty.charts],['processes',empty.processes],['trace',empty.trace]]){
     check(`${scheme} 空态 ${name} 高度`,box&&box.height>=96,box&&box.height);
     check(`${scheme} 空态 ${name} 虚线`,box&&box.borderStyle==='dashed'&&box.borderWidth==='1px',box&&(box.borderStyle+'/'+box.borderWidth));
     check(`${scheme} 空态 ${name} 文本`,!!(box&&box.text.trim()),box&&box.text);
   }
   check(`${scheme} 空态控件高度`,Object.values(empty.heights).every(h=>h===null||Math.abs(h-24)<=0.6),JSON.stringify(empty.heights));
   check(`${scheme} 空态焦点`,empty.focus.outlineWidth==='2px'&&empty.focus.outlineOffset==='2px',empty.focus.outlineWidth+'/'+empty.focus.outlineOffset);
   check(`${scheme} EN 空态图表`,empty.i18nEn.charts==='Waiting for metric samples',empty.i18nEn.charts);
   check(`${scheme} EN 空态进程`,empty.i18nEn.processes==='Waiting for process samples',empty.i18nEn.processes);
   check(`${scheme} EN 空态 Trace`,empty.i18nEn.trace==='Waiting for Trace data',empty.i18nEn.trace);
   check(`${scheme} EN 滚动提示`,empty.i18nEn.hint==='Scroll horizontally for more columns',empty.i18nEn.hint);
   check(`${scheme} EN 滚动区域 aria`,empty.i18nEn.aria==='Process table, scrollable horizontally',empty.i18nEn.aria);
   check(`${scheme} 1280 进程表无溢出`,hints.wide.process.hidden===true&&hints.wide.process.scrollWidth<=hints.wide.process.clientWidth+1,JSON.stringify(hints.wide.process));
   for(const w of raw.widths){
     const spec=breakpoints.find(b=>b.width===w.width);
     check(`${scheme} ${w.width}px 页面横向溢出`,w.pageOverflow<=0,w.pageOverflow);
     check(`${scheme} ${w.width}px 图表列数`,w.charts===spec.charts,w.charts);
     check(`${scheme} ${w.width}px 概览列数`,w.topology===spec.topology,w.topology);
     const expected=w.width<=640?120:102;
     check(`${scheme} ${w.width}px 图表高度`,w.canvas===expected,w.canvas);
   }
   for(const name of ['process','topology']){
     const h=hints.narrow[name];
     check(`${scheme} 375 ${name} 滚动提示可见`,h.hidden===false,JSON.stringify(h));
     check(`${scheme} 375 ${name} 容器内滚动`,h.scrollWidth>h.clientWidth,h.scrollWidth+'/'+h.clientWidth);
     check(`${scheme} 375 ${name} 提示字号`,h.font==='10.5px',h.font);
     check(`${scheme} 375 ${name} 提示间距`,h.marginTop==='6px',h.marginTop);
     check(`${scheme} 375 ${name} 页面横向溢出`,h.pageOverflow<=0,h.pageOverflow);
   }
   evidence[scheme].report={text:raw.text,message:raw.messageCheck.contrast,controls:raw.controls,pairs:raw.pairs,curves:raw.curves,widths:raw.widths};
  }
  for(const name of pairs){
   const light=evidence.light.raw.pairs[name],dark=evidence.dark.raw.pairs[name];
   check(`跨主题配对 ${name} ≤1.5`,Math.max(light,dark)/Math.min(light,dark)<=1.5,`${light}/${dark}`);
  }
  if(process.env.PROCFACE_SCREENSHOT_DIR){
   fs.mkdirSync(process.env.PROCFACE_SCREENSHOT_DIR,{recursive:true});
   for(const scheme of ['light','dark']){
    const context=await browser.newContext({viewport:{width:1280,height:820},deviceScaleFactor:2,colorScheme:scheme});
    const page=await context.newPage();
    await page.goto(url);await page.waitForFunction(()=>db!==null);
    await page.evaluate(async src=>{await eval(src);},fixtureSource);
    await page.screenshot({path:path.join(process.env.PROCFACE_SCREENSHOT_DIR,`${scheme}-overview-1280x820.png`),fullPage:true});
    await page.setViewportSize({width:375,height:812});
    await page.waitForTimeout(150);
    await page.getByRole('tab',{name:'进程',exact:true}).click();
    await page.waitForTimeout(150);
    await page.screenshot({path:path.join(process.env.PROCFACE_SCREENSHOT_DIR,`${scheme}-process-375x812.png`)});
    await page.getByRole('tab',{name:'Trace',exact:true}).click();
    await page.waitForTimeout(150);
    await page.screenshot({path:path.join(process.env.PROCFACE_SCREENSHOT_DIR,`${scheme}-trace-375x812.png`)});
    await context.close();
   }
  }
  console.log(JSON.stringify(Object.fromEntries(Object.entries(evidence).map(([k,v])=>[k,v.report])),null,2));
  if(fail.length){console.error('视觉验收失败：\n- '+fail.join('\n- '));process.exitCode=1;}
  else console.log('视觉验收通过：双主题 AA、control-border ≥3:1、24px 控件、11px/1.35 状态文本、2px/2px 焦点无裁切、空态/忙碌态/滚动提示、640/1080/1120 断点与页面无横向溢出。');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
