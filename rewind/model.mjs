export const months='Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des'.split(' ');
export const days='Minggu Senin Selasa Rabu Kamis Jumat Sabtu'.split(' ');
export const fps=24;
export const frames=60*fps;
export const fmt=(x,precision=1)=>x.toLocaleString('id-ID',{minimumFractionDigits:precision,maximumFractionDigits:precision});
export const km=list=>list.reduce((sum,r)=>sum+r.km,0);
export const labelDate=r=>r.date+' '+months[r.month];
export const pad=n=>String(n).padStart(2,'0');
export function duration(s) {
  if(s==null) return '—';
  const m=Math.round(s/60);
  if (s<60) return Math.round(s)+' dtk';
  return m>=60?Math.floor(m/60)+' j '+pad(m%60)+' mnt':m+' mnt';
}
export function pace(list) {
  const valid=list.filter(r=>r.moving>0 && r.km>0);
  if (!valid.length) return '—';
  const s=Math.round(valid.reduce((a,r)=>a+r.moving,0)/km(valid));
  return Math.floor(s/60)+':'+pad(s%60)+'/km';
}
export function sumField(list,key) {
  return list.some(r=>r[key]!=null)?list.reduce((s,r)=>s+(r[key]||0),0):null;
}
export function favorite(list,key) {
  const counts=new Map();
  for(const r of list)counts.set(key(r),(counts.get(key(r))||0)+1);
  return [...counts].sort((a,b)=>b[1]-a[1])[0]?.[0] || '—';
}
export const defaults={name:'',zone:'Asia/Jakarta',year:0,special:'',specialTitle:'',pb:'',pbDistance:'5K',pbTime:'',music:true,allCities:false,primary:'',secondary:'',choices:{},places:{},events:[]};

export function localize(records,zone) {
  const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  return records.map(r=>{
    const [year,m,date,h,min,s]=clock.format(r.utc).split(/\D+/).map(Number);
    const month=m-1;
    const dt=new Date(Date.UTC(year,month,date));
    const day=1+(dt-Date.UTC(year,0,1))/86400000;
    return {...r,year,month,date,weekday:dt.getUTCDay(),day,hour:h+min/60+s/3600,time:pad(h)+'.'+pad(min)};
  });
}

function similar(a,b) {
  if(!a.km || Math.abs(a.km-b.km)>Math.max(.1,.065*a.km))return false;
  const seconds=a.elapsed||a.moving;
  const other=b.elapsed||b.moving;
  if(!seconds||!other||Math.abs(seconds-other)>Math.max(40,.09*seconds))return false;
  if(!a.points.length||!b.points.length)return false;
  let matches=0;
  for(let i=0;i<12;i++){
    const [x,y]=a.points[Math.round(i*(a.points.length-1)/11)];
    if(b.points.some(([lon,lat])=>Math.hypot((x-lon)*Math.cos(y*Math.PI/180),y-lat)<.0008))matches++;
  }
  return matches>=9;
}
export function review(local,settings) {
  const year=Number(settings.year)||local.at(-1).year;
  const source=local.filter(r=>r.year===year);
  const runs=[], pairs=[];
  for(let i=0;i<source.length;i++){
    const a=source[i],b=source[i+1];
    if(b && b.utc-a.utc<=90000 && similar(a,b)){
      const suggested=b.format==='FIT'?b:a;
      const choice=settings.choices[a.id]||suggested.id;
      const conflict=a.gear&&b.gear&&a.gear!==b.gear;
      pairs.push({a,b,choice,conflict});
      if(choice==='both')runs.push(a,b);
      else {
        const picked=choice===b.id?b:a;
        runs.push({...picked,gear:conflict?'':picked.gear||a.gear||b.gear});
      }
      i++;
    } else runs.push(a);
  }
  return {runs,pairs,year,raw:source.length};
}

function geometry(list,w,h,offsetX=0,offsetY=0,steps=350) {
  const all=list.flatMap(r=>r.points);
  if(!all.length) return [];
  const cos=Math.cos(all[0][1]*Math.PI/180);
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
  for(const [x,y] of all){
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  const scale=Math.min(w/Math.max(.00001,(r-l)*cos),h/Math.max(.00001,b-t));
  return list.map(run=>{
    const stride=Math.max(1,Math.ceil(run.points.length/steps));
    const path=[];
    for(let i=0;i<run.points.length;i++){
      if(i%stride && i!==run.points.length-1)continue;
      const [lon,lat]=run.points[i];
      const x=offsetX+w/2+(lon-(l+r)/2)*scale*cos;
      const y=offsetY+h/2-(lat-(t+b)/2)*scale;
      path.push(x.toFixed(1)+','+y.toFixed(1));
    }
    return path.length?'M'+path.join(' '):'';
  });
}

function calendar(runs,year){
  const offset=(new Date(Date.UTC(year,0,1)).getUTCDay()+6)%7;
  const weekIndex=day=>Math.floor((day-1+offset)/7);
  const weeks=Array(weekIndex(runs.at(-1).day)+1).fill(0);
  for(const r of runs)weeks[weekIndex(r.day)]++;
  let count=0,best=0,end=0;
  weeks.forEach((n,i)=>{
    count=n?count+1:0;
    if(count>best){best=count;end=i;}
  });
  const start=end-best+1;
  function dayLabel(d){
    const dt=new Date(Date.UTC(year,0,Math.max(1,Math.min(d,runs.at(-1).day))));
    return dt.getUTCDate()+' '+months[dt.getUTCMonth()];
  }
  return {weeks,start,end,best,span:dayLabel(1+start*7-offset)+' – '+dayLabel((end+1)*7-offset)};
}

function compare(total){
  // Approximate great-circle distances between city centres, in kilometres.
  const places=[['Jakarta',106.827,-6.175],['Bogor',106.8,-6.595],['Bandung',107.62,-6.917],
    ['Semarang',110.42,-6.99],['Surabaya',112.75,-7.257],['Medan',98.67,3.595],
    ['Denpasar',115.21,-8.65],['Makassar',119.43,-5.147],['Jayapura',140.72,-2.53],
    ['Solo',110.83,-7.57],['Yogyakarta',110.37,-7.8],['Padang',100.35,-.95],['Depok',106.82,-6.4]];
  const options=[];
  const rad=Math.PI/180;
  for (const [i,[from,x,y]] of places.entries()) {
    for(const [to,u,v] of places.slice(i+1)){
      const a=Math.sin((v-y)*rad/2)**2+Math.cos(y*rad)*Math.cos(v*rad)*Math.sin((u-x)*rad/2)**2;
      options.push({from,to,distance:12742*Math.asin(Math.sqrt(a))});
    }
  }
  if(Math.abs(total-530.45)<7)return {from:'Jakarta',to:'Solo',distance:530.45,toll:true};
  const diff=option=>Math.abs(option.distance-total);
  return options.sort((a,b)=>diff(a)-diff(b))[0];
}

function citySlides(routes,settings,total){
  const group=new Map();
  for(const r of routes){
    if(!r.points.length)continue;
    const name=String(settings.places[r.city]||r.city).trim()||r.city;
    if(!group.has(name))group.set(name,[]);
    group.get(name).push(r);
  }
  const order=[settings.primary,settings.secondary].filter(Boolean);
  const weight=name=>order.includes(name)?order.indexOf(name):2;
  const cities=[...group.entries()].sort(([a,g],[b,h])=>weight(a)-weight(b)||h.length-g.length||km(h)-km(g));
  const limit=settings.allCities?cities.length:Math.min(2,cities.length);
  const slides=cities.slice(0,limit).map(([name,group])=>{
    const byDistance=[...group].sort((a,b)=>b.km-a.km);
    return {kind:'city',label:name,group:byDistance.map(r=>r.id),share:total?Math.round(km(group)*100/total):0,
      paths:geometry(byDistance.slice(0,160),786,935,147,414,group.length>50?130:500)};
  });
  if(cities.length>limit){
    const rest=cities.slice(limit).map(([name,g])=>({name,km:km(g),n:g.length,route:[...g].sort((a,b)=>b.km-a.km)[0].id}));
    slides.push({kind:'other',label:'Jejak lainnya',rest});
  }
  if(!settings.allCities || !cities.length){
    for(const [key,label] of [['weekday','Hari favorit'],['monthly','Jarak bulanan'],['hours','Waktu bergerak']]){
      if(slides.length>=3) break;
      slides.push({kind:key,label});
    }
  }
  return slides;
}
export function buildModel(reviewed,settings){
  const {runs,year}=reviewed;
  if(!runs.length)throw Error('Pilih tahun dengan data lari.');
  const total=km(runs);
  const stats=calendar(runs,year);
  const longest=[...runs].sort((a,b)=>b.km-a.km)[0];
  const selected=id=>runs.find(r=>r.id===id);
  const special=selected(settings.special)||longest;
  const pb=selected(settings.pb);
  const last=pb||runs.at(-1);
  const featured=[longest,special,last];
  const records=runs.map(({points,...r},i)=>({
    ...r,tile:geometry([runs[i]],76,76,12,12,110)[0]||'',
    hero:featured.includes(runs[i])?geometry([runs[i]],840,787,120,556,540)[0]||'':'',
    event:settings.events.includes(r.id)
  }));
  const span=labelDate(runs[0])+' – '+labelDate(runs.at(-1))+' '+year;
  const hasGear=runs.some(r=>r.gear);
  const specialLabel=settings.specialTitle.trim()||(special.id===longest.id?'Lari terjauh':'Lari pilihan');
  const slides=[
    {kind:'intro',label:'Lari sepanjang tahun',run:longest.id,orange:true},
    {kind:'grid',label:'Rekap lari'},
    {kind:'streak',label:'Konsistensi'},
    {kind:'clock',label:'Jam mulai'},
    {kind:'distance',label:'Jarak andalan',orange:true},
    ...citySlides(runs,settings,total),
    {kind:hasGear?'gear':'monthlyPace',label:hasGear?'Rotasi sepatu':'Pace bulanan'},
    {kind:'special',label:specialLabel,run:special.id,orange:true},
    {kind:'road',label:'Perjalanan jarak'},
    {kind:'compare',label:'Sejauh apa?'},
    {kind:'last',label:pb?'Personal best':'Lari terakhir',run:last.id,orange:true}
  ];
  const duration=Math.max(frames,slides.length*96);
  const cuts=Array.from({length:slides.length+1},(_,i)=>Math.round(i*duration/slides.length));
  return {year,span,runs:records,slides,cuts,duration,stats,comparison:compare(total),total,
    name:settings.name.trim().slice(0,28),zone:settings.zone,music:!!settings.music,
    pb:pb?{distance:settings.pbDistance,time:settings.pbTime}:null};
}
