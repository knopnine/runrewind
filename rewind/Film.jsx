import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolateColors, staticFile, useCurrentFrame} from 'remotion';
import '@fontsource/archivo-black/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-800.css';
import {months,days,fps as FPS,km,fmt,pace,pad as num,duration,labelDate,favorite,sumField} from './model.mjs';
const INK='#0e0e10', PAPER='#f4f2ed', ORANGE='#ff5005', GREY='#a9a9ae', darkRule='#343437';
const clamp = x => Math.max(0, Math.min(1,x));
const ease = x => 1-(1-clamp(x))**3;
const pop = (t,delay=0,duration=.46)=>ease((t-delay)/duration);
const pos = (left,top,width) => ({position:'absolute',left,top,width});
const heavy = {fontFamily:'"Archivo Black"',letterSpacing:'-0.065em',lineHeight:.96,whiteSpace:'nowrap'};
const small = {fontFamily:'Barlow',fontWeight:800,fontSize:24,letterSpacing:3,textTransform:'uppercase',lineHeight:1.2};
const smooth = value => {
  const x = clamp(value);
  return x*x*(3-2*x);
};
// Each outgoing item fades over 11 frames, with up to 6 frames of stagger.
const RemainingFrames = React.createContext(Infinity);
function useFadeOut() {
  const remaining = React.useContext(RemainingFrames);
  return (order=0) => smooth((remaining - 6*(1-clamp(order)))/11);
}
function Reveal({t,at=0,x=64,y,w=952,style,children}) {
  const fadeOut = useFadeOut();
  const opacity = smooth((t-at)/.38)*fadeOut(y/1750);
  return <div style={{...pos(x,y,w),opacity,...style}}>{children}</div>;
}
function Head({t,children,at=.02,size=151,y=153,color,style}) {
  return <Reveal t={t} at={at} y={y} style={{...heavy,color,fontSize:size,textTransform:'uppercase',...style}}>{children}</Reveal>;
}
function Stats({t,y=1480,at=.9,items,accent=ORANGE}) {
  const fadeOut = useFadeOut();
  return <div style={{...pos(64,y,952),display:'flex',justifyContent:'space-between'}}>
    {items.map(([label,value],i)=>{
      const opacity=smooth((t-at-i*.085)/.35)*fadeOut(.6+i*.12);
      return <div key={label} style={{opacity}}>
        <div style={{...small,opacity:.79,fontSize:22}}>{label}</div>
        <div style={{...heavy,fontSize:Math.min(53,1470/items.length/Math.max(1,String(value).length)),marginTop:21,color:i===0?accent:undefined}}>{value}</div>
      </div>;
    })}
  </div>;
}
function Rule({t,y,at=.16,color=darkRule}) {
  const fadeOut = useFadeOut();
  return <div style={{...pos(64,y,952*pop(t,at,.65)),height:2,background:color,opacity:fadeOut(y/1750)}}/>;
}
function Svg({children,style}) {
  const fadeOut = useFadeOut();
  const t = React.useContext(Timing);
  return <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{...pos(0,0,1080),opacity:smooth(t/.32)*fadeOut(.54),overflow:'visible',...style}}>{children}</svg>;
}
function Trace({d,p,color=ORANGE,width=6,opacity=1}){
  if(p<=0)return null;
  return <path d={d} fill="none" stroke={color} opacity={opacity} strokeWidth={width}
    strokeLinecap="round" strokeLinejoin="round" pathLength={1}
    strokeDasharray={p>=1?undefined:'1 1'} strokeDashoffset={p>=1?0:1-clamp(p)}/>;
}

const Timing=React.createContext(5);
const fit=(text,max=140,width=940)=>Math.min(max,width/(.79*Math.max(1,String(text).length)));
const distanceText=(n,p=1)=>fmt(n,p)+' km';
const summary=(list)=>[
  [list.length===1?'Jarak':'Sesi',list.length===1?distanceText(list[0].km,2):list.length],
  ['Waktu bergerak',duration(sumField(list,'moving'))],
  ['Elevasi',sumField(list,'gain')==null?'—':fmt(sumField(list,'gain'),0)+' m']
];
function Hero({t,model,slide}){
  const r=model.runs.find(r=>r.id===slide.run);
  const opening=slide.kind==='intro', pb=slide.kind==='last' && model.pb;
  const title=pb?'PB '+pb.distance:slide.label;
  const value=fmt(model.total*pop(t,.09,1.32));
  const subtitle=opening?model.name:labelDate(r)+' '+model.year;
  const shownTitle=r.title.length>44?r.title.slice(0,43)+'…':r.title;
  return <>
    {opening?<><Head t={t} size={165}>{model.year}</Head>
      <Head t={t} at={.1} y={333} size={fit(fmt(model.total),208,803)} color={PAPER}>
        {value}<span style={{fontSize:72,marginLeft:20,color:INK}}>KM</span>
      </Head></>:<>
      <Head t={t} size={fit(title,170)}>{title}</Head>
      <Head t={t} y={315} at={.12} size={fit(subtitle,104)} color={PAPER}>{subtitle}</Head>
    </>}
    {r.hero?<Svg>
      <Trace d={r.hero} p={1} color={INK} opacity={.13*pop(t,.15)} width={6}/>
      <Trace d={r.hero} p={clamp((t-.27)/2)} color={INK} width={8}/>
    </Svg>:<Reveal t={t} y={780} style={{...heavy,fontSize:fit(opening?model.runs.length+' sesi':pace([r]),166),textAlign:'center'}}>
      {opening?model.runs.length+' sesi':pace([r])==='—'?distanceText(r.km):pace([r])}
    </Reveal>}
    <Rule t={t} y={1398} color={INK}/>
    {!opening&&<Head t={t} y={1442} at={.44} size={fit(shownTitle,68)}>{shownTitle}</Head>}
    {pb&&pb.time?<Head t={t} y={1544} at={.75} size={117} color={PAPER}>{pb.time}</Head>:
      <Stats t={t} y={opening?1480:1570} items={summary(opening?model.runs:[r])} accent={PAPER}/>}
  </>;
}
function Grid({t,model}){
  const fadeOut=useFadeOut();
  const runs=model.runs;
  const list=runs.slice(0,320);
  const cols=Math.max(1,Math.ceil(Math.sqrt(list.length*.8)));
  const rows=Math.ceil(list.length/cols);
  const h=Math.min(1150/rows,952/cols)-2;
  const long=runs.filter(r=>r.km>=10).length;
  return <>
    <Head t={t} size={190}>{model.year}</Head>
    <Head t={t} size={fit(runs.length,108,340)} color={ORANGE} y={178} style={{textAlign:'right'}}>{Math.round(runs.length*pop(t,0,1.35))}</Head>
    <Reveal t={t} y={300} style={{...small,textAlign:'right'}}>Sesi lari</Reveal>
    <div style={{...pos(64,405,952),display:'grid',gridTemplateColumns:'repeat('+cols+',1fr)',gap:2}}>
      {list.map((r,i)=>{
        const p=pop(t,.13+1.36*i/list.length,.42);
        const highlight=r.km>=10 && t>1.68+i/list.length*.33;
        return <div key={r.id} style={{height:h,background:highlight?ORANGE:'#1b1b1e',opacity:p*fadeOut(i/list.length)}}>
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            {r.tile?<Trace d={r.tile} p={p} color={highlight?PAPER:ORANGE} width={2.2}/>:<path stroke={GREY} strokeWidth="2" d="M35 50H65"/>}
            {r.event&&<circle cx="88" cy="12" r="6" fill={PAPER}/>}
          </svg>
        </div>;
      })}
    </div>
    <Reveal t={t} y={1613} at={1.33} style={{fontSize:31,display:'flex',justifyContent:'space-between'}}>
      <span style={{color:ORANGE}}>{long} sesi ≥ 10 km</span>
      {runs.some(r=>r.event)&&<span>● Event</span>}
      <span style={{color:GREY}}>{list.length<runs.length?'320 sesi pertama':runs.some(r=>!r.tile)?'— Tanpa GPS':'Urut tanggal'}</span>
    </Reveal>
  </>;
}
function Streak({t,model}){
  const fadeOut=useFadeOut();
  const {weeks,best,span,start,end}=model.stats;
  return <>
    <Head t={t} color={ORANGE} size={213}>{Math.round(best*pop(t,.05,1.32))}</Head>
    <Head t={t} y={193} size={107} style={{textAlign:'right'}}>Minggu</Head>
    <Reveal t={t} y={320} style={{...small,fontSize:32,textAlign:'right'}}>Berturut-turut</Reveal>
    <Rule t={t} y={456}/>
    <Reveal t={t} y={503} style={{...small,display:'flex',justifyContent:'space-between'}}><span>Sesi per pekan</span><span>{span}</span></Reveal>
    <div style={{...pos(64,604,952),display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:6}}>
      {weeks.map((n,i)=>{
        const hot=i>=start&&i<=end && t>.48+(i-start)/best*1.25;
        return <div key={i} style={{height:99,background:hot?ORANGE:'#1d1d20',color:hot?INK:n?PAPER:'#777',opacity:pop(t,.12+i*.009)*fadeOut(i/weeks.length),padding:'8px 12px'}}>
          <div style={{fontSize:19}}>{num(i+1)}</div><div style={{...heavy,textAlign:'center',fontSize:50}}>{n}</div>
        </div>;
      })}
    </div>
    <Stats t={t} y={1520} items={[[ 'Pekan aktif',weeks.filter(Boolean).length],['Hari lari',new Set(model.runs.map(r=>r.day)).size],['Total sesi',model.runs.length]]}/>
  </>;
}
function Clock({t,model}){
  const {runs}=model;
  const fadeOut=useFadeOut();
  const am=runs.filter(r=>r.hour<12),pm=runs.filter(r=>r.hour>=12);
  const max=Math.max(1,...runs.map(r=>r.km));
  const polar=(hour,rad)=>[540+rad*Math.sin(hour*Math.PI/12),802-rad*Math.cos(hour*Math.PI/12)];
  const rows=[['SESI',g=>g.length],['JARAK',g=>distanceText(km(g))],['PACE',pace],
    ['HARI FAVORIT',g=>favorite(g,r=>days[r.weekday])],['JAM FAVORIT',g=>favorite(g,r=>num(Math.floor(r.hour))+'.00')]];
  return <>
    <Head t={t} size={167} color={ORANGE} style={{display:'flex',justifyContent:'space-between'}}><span>AM</span><span style={{color:PAPER}}>VS</span><span>PM</span></Head>
    <Svg>
      {[135,212,270,333,414].map(radius=><circle key={radius} cx={540} cy={802} r={radius*pop(t,.05,.7)} fill="none" stroke={darkRule} strokeWidth={2}/>)}
      {Array.from({length:8},(_,i)=>{
        const [x,y]=polar(i*3,111);
        return <text key={i} x={x} y={y+8} textAnchor="middle" fill={GREY} fontSize={23}>{num(i*3)}</text>;
      })}
      {runs.map((r,i)=>{
        const p=pop(t,.22+i/runs.length*1.35,.56);
        const [x,y]=polar(r.hour,139+(25+247*r.km/max)*p);
        return <circle key={i} cx={x} cy={y} r={p*8} opacity={fadeOut(i/runs.length)} fill={r.hour<12?'#ffac7b':ORANGE} stroke={INK} strokeWidth={1}/>;
      })}
    </Svg>
    <Head t={t} y={764} size={fit(runs.length,72,184)} style={{textAlign:'center'}}>{runs.length}</Head>
    <Reveal t={t} y={1236} style={{...small,color:GREY,display:'flex',justifyContent:'space-between'}}><span>PM</span><span>{model.zone}</span><span>AM</span></Reveal>
    {rows.map(([name,get],i)=><Reveal key={i} t={t} at={.46+i*.11} y={1295+74*i} style={{display:'flex',alignItems:'center',height:74,borderTop:'2px solid '+darkRule}}>
      <span style={{...heavy,fontSize:39,flex:1}}>{get(pm)}</span><span style={{...small,color:GREY}}>{name}</span><span style={{...heavy,fontSize:39,color:ORANGE,flex:1,textAlign:'right'}}>{get(am)}</span>
    </Reveal>)}
  </>;
}
function Distances({t,model}){
  const fadeOut=useFadeOut();
  const {runs}=model;
  const groups=[['DI BAWAH 5 KM',runs.filter(r=>r.km<5)],['5 HINGGA <10 KM',runs.filter(r=>r.km>=5&&r.km<10)],['10 KM KE ATAS',runs.filter(r=>r.km>=10)]];
  const unit=Math.ceil(Math.max(...groups.map(([,g])=>g.length))/90);
  return <>
    <Head t={t} size={140}>Jarak</Head><Head t={t} y={293} at={.08} size={140} color={PAPER}>Andalan</Head>
    {groups.map(([label,group],i)=>{
      const y=505+i*365;
      return <React.Fragment key={label}><Rule t={t} y={y} color={INK}/>
        <Reveal t={t} at={.15+i*.1} y={y+40}>
          <div style={small}>{label}</div>
          <div style={{...heavy,fontSize:fit(group.length,141,345),marginTop:15,color:i===1?PAPER:INK}}>{group.length}</div>
          <div style={{fontSize:34,marginTop:10}}>{fmt(km(group))} km</div>
          <div style={{...pos(370,47,580),display:'grid',gridTemplateColumns:'repeat(15,1fr)',gap:9}}>
            {group.filter((_,i)=>i%unit===0).map((r,j)=><div key={j} style={{height:30,background:i===1?PAPER:INK,opacity:fadeOut(j*unit/group.length)*pop(t,.32+i*.12+j*.015,.18)}}/>)}
          </div>
        </Reveal></React.Fragment>;
    })}
    <Reveal t={t} y={1650} style={small}>Satu kotak {unit>1?'≈':'='} {unit} sesi</Reveal>
  </>;
}
function City({t,model,slide}){
  const fade=useFadeOut();
  const group=slide.group.map(id=>model.runs.find(r=>r.id===id)), top=group[0];
  return <>
    <Head t={t} size={fit(slide.label,163)} color={ORANGE}>{slide.label}</Head>
    <Svg>{slide.paths.map((d,i)=><Trace key={i} d={d} p={clamp((t-.22-i/slide.paths.length*.93)/1.27)}
      width={slide.paths.length>4?4:7} opacity={(i===0?1:.52)*fade(i/slide.paths.length)}/>)}</Svg>
    <Stats t={t} y={1420} items={[['Sesi',group.length],['Hari',new Set(group.map(r=>r.day)).size],['Jarak',distanceText(km(group))],['Porsi jarak',slide.share+'%']]}/>
    <Rule t={t} y={1570}/>
    <Reveal t={t} y={1610} at={.67} style={{fontSize:35,display:'flex',justifyContent:'space-between'}}><span>Terjauh · {labelDate(top)}</span><span>{distanceText(top.km,2)} · {pace([top])}</span></Reveal>
    {group.length>160&&<Reveal t={t} y={1680} style={small}>160 rute terjauh</Reveal>}
  </>;
}
function Other({t,slide,model}){
  const n=Math.min(slide.rest.length,6), h=1230/n;
  return <>
    <Head t={t} size={139}>Jejak</Head><Head t={t} y={285} at={.09} color={ORANGE} size={139}>Lainnya</Head>
    {slide.rest.slice(0,n).map((g,i)=>{
      const y=465+i*h;
      const route=model.runs.find(r=>r.id===g.route);
      return <React.Fragment key={i}><Rule t={t} y={y}/>
        <Reveal t={t} y={y+16} at={.24+i*.12} style={{height:h-32,display:'flex',alignItems:'center',gap:56}}>
          <svg viewBox="0 0 100 100" width={310} height={h-32}><Trace d={route.tile} p={clamp((t-.22-i*.13)/1.2)} width={1.8}/></svg>
          <div><div style={{...heavy,textTransform:'uppercase',fontSize:fit(g.name,80,580)}}>{g.name}</div>
            <div style={{fontSize:36,marginTop:24,color:ORANGE}}>{distanceText(g.km,2)} · {g.n} sesi</div></div>
        </Reveal>
      </React.Fragment>;
    })}
    {slide.rest.length>n&&<Reveal t={t} y={1700} style={small}>+ {slide.rest.length-n} kota lainnya</Reveal>}
  </>;
}
function Bars({t,slide,model}){
  const {kind,label}=slide;
  const week=kind==='weekday', time=kind==='hours', speed=kind==='monthlyPace';
  const list=(week?days:months).map((s,i)=>{
    const group=model.runs.filter(r=>(week?r.weekday:r.month)===i);
    const val=week?group.length:time?sumField(group,'moving'):speed?(pace(group)==='—'?0:km(group.filter(r=>r.moving>0))/sumField(group,'moving')*3600):km(group);
    return [s,val,week?val+' sesi':time?duration(val):speed?pace(group):distanceText(val)];
  });
  const max=Math.max(...list.map(r=>r[1]),1e-6);
  return <><Head t={t} size={fit(label,136)} color={ORANGE}>{label}</Head>
    {speed&&<Reveal t={t} y={322} style={small}>Panjang batang menunjukkan kecepatan</Reveal>}
    {list.map(([s,n,v],i)=><Reveal key={s} t={t} at={.1+i*.065} y={426+i*1240/list.length} style={{display:'flex',alignItems:'center',fontSize:38,height:91,borderTop:'2px solid '+darkRule}}>
      <div style={{width:170}}>{s}</div><div style={{width:530*n/max*pop(t,.2+i*.065,1),height:24,background:n===max?ORANGE:'#8d8d93'}}/><div style={{marginLeft:'auto'}}>{v}</div>
    </Reveal>)}</>;
}
function Gear({t,model}){
  const {runs}=model;
  const fade=useFadeOut();
  const all=[...new Set(runs.map(r=>r.gear).filter(Boolean))].map(name=>[name,runs.filter(r=>r.gear===name)]).sort((a,b)=>km(b[1])-km(a[1]));
  const groups=all.length>4?[...all.slice(0,3),['Sepatu lainnya',all.slice(3).flatMap(g=>g[1])]]:all;
  const missing=runs.filter(r=>!r.gear);
  const h=1100/groups.length;
  const max=Math.max(...runs.map(r=>r.km),.001);
  return <>
    <Head t={t} size={147}>Rotasi</Head><Head t={t} y={294} at={.07} color={ORANGE} size={147}>Sepatu</Head>
    {groups.map(([name,list],i)=>{
      const y=500+i*h;
      return <Reveal key={name} t={t} y={y} at={.16+i*.14}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline'}}>
          <span style={{...heavy,fontSize:fit(name,48,700)}}>{name}</span><span style={{...heavy,color:ORANGE,fontSize:fit(distanceText(km(list)),43,250)}}>{distanceText(km(list))}</span></div>
        <div style={{fontSize:29,color:GREY,marginTop:10}}>{list.length} sesi · {pace(list)}</div>
        <div style={{...pos(0,104,952),height:h-148,borderBottom:'2px solid '+darkRule}}>
          {months.map((m,j)=><div key={m} style={{...pos(j*952/12,0,2),height:'100%',background:darkRule}}/>)}
          {list.map((r,j)=><div key={r.id} style={{position:'absolute',bottom:0,left:Math.min(945,952*(r.month+(r.date-1)/new Date(Date.UTC(model.year,r.month+1,0)).getUTCDate())/12),background:ORANGE,width:7,height:(h-148)*r.km/max*pop(t,.22+i*.09+r.day/366,.54),opacity:fade(j/list.length)}}/>)}
        </div>
      </Reveal>;
    })}
    <Reveal t={t} y={1570} style={{...small,fontSize:20,color:GREY,display:'grid',gridTemplateColumns:'repeat(12,1fr)'}}>{months.map(m=><span key={m}>{m}</span>)}</Reveal>
    <Rule t={t} y={1640}/><Reveal t={t} y={1670} style={small}>{all.length} pasang{missing.length?' · '+missing.length+' sesi tanpa info sepatu':''}</Reveal>
  </>;
}
function Road({t,model}){
  const {runs,total}=model;
  let cumulative=0;
  const list=runs.map(r=>({r,value:cumulative+=r.km}));
  const x=r=>82+906*r.day/366,y=n=>1345-790*n/(total||1);
  const path='M82,1345 '+list.map(({r,value})=>x(r)+','+y(value)).join(' ');
  return <>
    <Head t={t} size={fit(distanceText(total),161)} color={ORANGE}>{distanceText(total*pop(t,.1,1.6))}</Head>
    <Reveal t={t} y={349} style={small}>Jarak kumulatif · {model.year}</Reveal>
    <Svg>
      {[0,1,2,3,4].map(i=><g key={i}><path stroke={darkRule} strokeWidth="2" d={'M70 '+y(i*total/4)+'h940'}/><text fontSize={25} x="70" y={y(i*total/4)-15} fill={GREY}>{fmt(i*total/4)}</text></g>)}
      <Trace d={path} p={clamp((t-.23)/1.7)} width={8}/>
      {list.map(({r,value},i)=><circle key={i} cx={x(r)} cy={y(value)} r={pop(t,.31+i/list.length*1.72,.18)*5} fill={PAPER}/>)}
      {months.map((m,i)=><text key={m} x={80+i*77} y={1410} fontSize={26} fill={GREY}>{m}</text>)}
    </Svg>
    <Stats t={t} y={1545} items={[.25,.5,.75,1].map(p=>[Math.round(p*100)+'% jarak',labelDate(list.find(l=>l.value>=total*p).r)])}/>
  </>;
}
function Compare({t,model}){
  const {from,to,distance,toll}=model.comparison;
  const d='M156 595 C 880 595 977 685 757 840 S 140 944 230 1111 S 733 1172 928 1302';
  return <>
    <Head t={t} size={fit(distanceText(model.total),150)} color={ORANGE}>{distanceText(model.total)}</Head>
    <Head t={t} size={fit(from,104)} y={409}>{from}</Head>
    <Svg>
      <path d={d} stroke={darkRule} fill="none" strokeWidth="8" strokeDasharray="10 17"/>
      <Trace d={d} p={clamp((t-.28)/1.76)} width={9}/>
      <circle cx={156} cy={595} r={25} fill={PAPER}/><circle cx={928} cy={1302} r={25*pop(t,1.93)} fill={PAPER}/>
    </Svg>
    <Head t={t} size={fit(to,105)} at={.78} y={1362} style={{textAlign:'right'}}>{to}</Head>
    <Rule t={t} y={1530}/>
    <Reveal t={t} y={1582} at={.71} style={{fontSize:42}}>≈ {fmt(model.total/distance,2)} × {toll?'jarak via tol':'jarak garis lurus'} · {distanceText(distance)}</Reveal>
    <Reveal t={t} y={1660} style={{...small,color:GREY}}>Ilustrasi jarak{toll?' · Databoks, 2022':''}</Reveal>
  </>;
}
const types={intro:Hero,special:Hero,last:Hero,grid:Grid,streak:Streak,clock:Clock,distance:Distances,city:City,other:Other,gear:Gear,road:Road,compare:Compare};
export function Poster({model,index,frame=null}){
  const slide=model.slides[index],Component=types[slide.kind]||Bars;
  const t=frame===null?9:frame/FPS;
  const remaining=frame===null?Infinity:model.cuts[index+1]-model.cuts[index]-frame-1;
  const color=s=>s?.orange?ORANGE:INK;
  const bg=interpolateColors(smooth((10-Math.min(10,remaining))/10),[0,1],[color(slide),color(model.slides[index+1])]);
  return <RemainingFrames.Provider value={remaining}><Timing.Provider value={t}>
    <div className="art" style={{position:'relative',width:1080,height:1920,overflow:'hidden',background:bg,color:slide.orange?INK:PAPER,fontFamily:'Barlow',fontWeight:600,lineHeight:1.2,textAlign:'left'}}>
      <Reveal t={t} y={83} style={{...small,color:slide.orange?INK:GREY,display:'flex',justifyContent:'space-between'}}>
        <span>{slide.kind==='city'?'Jejak '+model.year:slide.label}</span><span>{num(index+1)} / {num(model.slides.length)}</span>
      </Reveal>
      <Component t={t} model={model} slide={slide}/>
      <Reveal t={t} at={.3} y={1794} style={{fontSize:28,display:'flex',justifyContent:'space-between',color:slide.orange?INK:GREY}}>
        <span>{model.name||'Run Rewind'}</span><span>{model.span}</span>
      </Reveal>
    </div></Timing.Provider></RemainingFrames.Provider>;
}
function Motion({model,index}){return <Poster model={model} index={index} frame={useCurrentFrame()}/>;}
export function Film({model,preview=false}){
  return <AbsoluteFill style={{backgroundColor:INK}}>
    {model.slides.map((slide,i)=><Sequence key={i} from={model.cuts[i]} durationInFrames={model.cuts[i+1]-model.cuts[i]}><Motion model={model} index={i}/></Sequence>)}
    {model.music&&<Audio src={preview?'/stride.wav':staticFile('stride.wav')} loop volume={frame=>Math.min(1,(model.duration-frame)/24)}/>}
  </AbsoluteFill>;
}
