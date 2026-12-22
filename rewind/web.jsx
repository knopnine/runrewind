import React,{useState,useEffect,useMemo,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {ArrowRight,ArrowLeft,ChevronLeft,ChevronRight,Check,Download,FileArchive,Film as FilmIcon,HelpCircle,ShieldCheck,Image as ImageIcon,Images,LoaderCircle,Upload,Play,ChevronDown,X,MapPin,Timer,CalendarDays,CopyCheck,Volume2,SlidersHorizontal} from 'lucide-react';
import '@fontsource-variable/manrope/index.css';
import './web.css';
import {Film,Poster} from './Film';
import {sampleData} from './demo.mjs';
import {buildModel,defaults,review,localize,fmt,pad,labelDate,fps} from './model.mjs';
const request=async(url,data)=>{
  const res=await fetch('/api/'+url,data?{method:'POST',headers:{'X-Rewind':'1'},body:data instanceof Blob?data:JSON.stringify(data)}:{});
  const json=await res.json();
  if(json.error)throw Error(json.error);
  return json;
};
function Brand(){return <div className="brand"><svg viewBox="0 0 47 32" width="42"><path fill="currentColor" d="M0 16 24 0 18 32ZM22 16 46 0 40 32Z"/></svg>Run Rewind</div>}
function Preview({model,index}){
  const box=useRef();
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>box.current?.style.setProperty('--scale',entry.contentRect.width/1080));
    observer.observe(box.current);
    return ()=>observer.disconnect();
  },[]);
  return <div className="poster" ref={box}><div><Poster model={model} index={index}/></div></div>
}
function Showcase(){
  const model=useMemo(()=>buildModel(review(localize(sampleData().records,defaults.zone),defaults),defaults),[]);
  return <div className="showcase" aria-hidden="true">
    <svg className="track" viewBox="0 0 800 740">{Array.from({length:11},(_,i)=><path key={i} d={'M-50 '+(660+17*i)+' C320 '+(690+13*i)+' 430 '+(520+22*i)+' 478 '+(340+25*i)+' S555 '+(-10+15*i)+' 923 '+(39+17*i)} stroke="#ff712d" strokeWidth="1.1" fill="none"/>)}</svg>
    <div className="card left"><Preview model={model} index={1}/></div>
    <div className="card right"><Preview model={model} index={3}/></div>
    <div className="card center">
      <svg viewBox="0 0 300 534">
        <rect width="300" height="534" fill="#ff5005"/>
        <g fill="#101012" fontFamily="Barlow" fontWeight="800" letterSpacing="1" fontSize="7.6">
        <text x="19" y="30">REKAP LARI STRAVA</text><text x="279" y="30" textAnchor="end">01 / 13</text>
        <g fontFamily="Archivo Black" letterSpacing="-5" fontSize="85"><text x="13" y="111">{model.year}</text></g>
        <text x="18" y="149" fill="#fff6ec" fontFamily="Archivo Black" letterSpacing="-2" fontSize="35">{fmt(model.total)} KM</text>
        <g transform="translate(6 1)" stroke="#111113" strokeLinejoin="round" strokeLinecap="round" strokeWidth="3.3" fill="none">
        <path d="M57 388l10 -21 14 -6 21 -31 -13 -12 7 -14 -29 -23 14 -24 14 5 9 -14 17 -29 7 -3 11 4 17 -31 19 8 6 -5 13 -29 16 2 8 10 -3 10 -12 20 -22 -8 -3 8 16 11 -14 21 22 16 6 -5 18 14 -16 17 -8 -4 -6 7 -13 -8 -11 8 4 10 -17 33 17 13 -7 13 -24 -1 -7 8 -26 4 -23 23 -16 1 -2 6 -22 6"/>
        <path d="M102 330l15 6 16 -1 7 3 12 -2 17 -20M89 318l10 -18 17 11 12 -17 -4 -6 8 -10 -27 -18 -10 2"/>
        <circle cx="57" cy="388" r="6.2" fill="#fff6ec"/><circle cx="210" cy="165" r="5.5" fill="#fff6ec"/></g>
        <path stroke="#111" d="M19 432H281"/>
        <text x="19" y="459">SESI LARI</text><text x="109" y="459">PEKAN AKTIF</text><text x="231" y="459">KOTA</text>
        <g fontFamily="Archivo Black" fontSize="30" letterSpacing="-1.8"><text x="18" y="493">{model.runs.length}</text><text x="108" y="493">{model.stats.weeks.filter(Boolean).length}</text><text x="230" y="493">3</text></g></g>
      </svg>
    </div>
  </div>
}
function Landing({open}){
  const input=useRef();
  const importer=useRef(null);
  const [loading,setLoading]=useState(false),[error,setError]=useState(''),[drag,setDrag]=useState(false);
  const [progress,setProgress]=useState(0);
  useEffect(()=>{
    if (!__HOSTED_PREVIEW__) return;
    const worker=new Worker('/import-worker.js',{type:'module'});
    importer.current=worker;
    worker.onerror=()=>{worker.terminate();if(importer.current===worker)importer.current=null};
    return ()=>{importer.current?.terminate();importer.current=null};
  },[]);
  function cancel(){
    importer.current?.terminate();
    importer.current=null;
    setLoading(false);
  }
  function importInBrowser(file){
    const worker=importer.current??new Worker('/import-worker.js',{type:'module'});
    importer.current=worker;
    const fail=message=>{
      cancel();
      setError('ZIP belum bisa dibaca. '+message);
    };
    worker.onerror=()=>fail('Pemuatan pemroses arsip gagal. Coba lagi.');
    worker.onmessage=({data:result})=>{
      if(result.error)fail(result.error);
      else if(result.data)open(result.data);
      else setProgress(result.progress);
    };
    worker.postMessage(file);
  }
  async function load(file){
    if(!file||loading)return;
    if(!/\.zip$/i.test(file.name))return setError('Pilih file berformat ZIP dari ekspor akun Strava.');
    setLoading(true);setError('');setProgress(0);
    try{
      if(__HOSTED_PREVIEW__)importInBrowser(file);
      else open(await request('import',file));
    }
    catch(e){setError('ZIP belum bisa dibaca. '+e.message);setLoading(false)}
  }
  return <main className="landing">
    <section className="copy">
      <div className="eyebrow"><i/> STRAVA RUN WRAP</div>
      <h1>Setahun lari,<br/><em>satu cerita.</em></h1>
      <p className="intro">{__HOSTED_PREVIEW__?'Buka arsip Strava untuk melihat pratinjau poster dan video rekap lari.':'Ubah arsip Strava kamu jadi 13 poster dan satu video rekap lari yang siap dibagikan.'}</p>
      <div className={'uploadbox'+(drag?' active':'')} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);load(e.dataTransfer.files[0])}}>
        <input hidden ref={input} type="file" accept=".zip,application/zip" onChange={e=>{load(e.target.files[0]);e.target.value=''}}/>
        <button disabled={loading} className="primary" onClick={()=>input.current.click()}>{loading?<><LoaderCircle className="spin"/> Membaca aktivitas…</>:<><Upload/> Pilih ZIP Strava</>}</button>
        <span>{loading?__HOSTED_PREVIEW__?'Diproses di browser · '+Math.round(progress*100)+'%':'Memproses data di perangkat ini':'atau tarik file ke sini'}</span>
        {__HOSTED_PREVIEW__&&loading&&<button className="quiet" onClick={cancel}>Batalkan</button>}
      </div>
      {__HOSTED_PREVIEW__&&<p>Arsip Strava tetap di perangkat ini. Gunakan aplikasi lokal untuk mengunduh hasil.</p>}
      {error&&<p className="error" role="alert">{error}</p>}
      <button className="demo" disabled={loading} onClick={()=>open({...sampleData(),id:'demo'})}><Play size={16} fill="currentColor"/>Coba data contoh<ArrowRight size={16}/></button>
    </section>
    <Showcase/>
  </main>;
}
function Field({label,children}){return <label className="field"><span>{label}</span>{children}</label>}
function Fold({Icon,label,badge,children,open=false}){return <details open={open}><summary><Icon/>{label}{badge&&<b>{badge}</b>}<ChevronDown/></summary><div className="fields">{children}</div></details>}
const desc=r=>labelDate(r)+' · '+fmt(r.km,2)+' km · '+r.title;
function Editor({data,reset}){
  const [opts,setOpts]=useState(defaults),[index,setIndex]=useState(0),[video,setVideo]=useState(false),[job,setJob]=useState(null);
  const change=patch=>{setOpts(o=>({...o,...patch}));setJob(null)};
  const localized=useMemo(()=>localize(data.records,opts.zone),[data,opts.zone]);
  const years=[...new Set(localized.map(r=>r.year))].reverse();
  const reviewed=useMemo(()=>review(localized,opts),[localized,opts]);
  const {runs,year,pairs,raw}=reviewed;
  const cities=[...new Set(runs.filter(r=>r.points.length).map(r=>r.city))];
  const names=[...new Set(cities.map(c=>opts.places[c]?.trim()||c))];
  const model=useMemo(()=>buildModel(reviewed,opts),[reviewed,opts]);
  const n=model.slides.length;
  const i=Math.min(index,n-1);
  const busy=job&&!job.error&&!job.filename;
  const invalidTime=model.pb&&opts.pbTime&&!/^(?:\d{1,2}:)?[0-5]?\d:[0-5]\d$/.test(opts.pbTime);
  const goto=j=>{setIndex(j);setVideo(false);if(!busy&&job?.kind==='single')setJob(null)};
  const byYear=patch=>{change({...defaults,name:opts.name,music:opts.music,zone:opts.zone,...patch});setIndex(0)};
  const selectRun=(key,empty)=><select value={opts[key]} onChange={e=>change({[key]:e.target.value})}><option value="">{empty}</option>{runs.map(r=><option value={r.id} key={r.id}>{desc(r)}</option>)}</select>;
  async function download(kind){
    if(invalidTime)return setJob({error:'Periksa waktu PB. Gunakan mm:ss atau j:mm:ss.'});
    setJob({kind,message:'Menyiapkan ekspor',progress:0});
    try{
      const {key}=await request('export',{id:data.id,settings:opts,kind,index:i});
      for(;;){
        await new Promise(r=>setTimeout(r,850));
        const next=await request('jobs/'+key);
        setJob({...next,kind,key});
        if(next.filename)break;
      }
    }catch(e){setJob({error:e.message})}
  }
  return <main className="workspace">
    <div className="boardhead"><button className="quiet" disabled={busy} onClick={reset}><ArrowLeft/>{__HOSTED_PREVIEW__&&data.id==='demo'?'Kembali':'Ganti file'}</button>
      <span>{data.id==='demo'?'Data contoh · ':''}{year} / {runs.length} sesi / {fmt(model.total)} km</span></div>
    <div className="board">
      <section className="settings"><h2><SlidersHorizontal/>Atur rekap</h2>
      <fieldset disabled={!!busy}>
      <Fold Icon={CalendarDays} label="Data lari" open>
        <Field label="Nama di poster"><input maxLength={28} placeholder="Nama atau @username" value={opts.name} onChange={e=>change({name:e.target.value})}/></Field>
        <div className="duo"><Field label="Tahun"><select value={year} onChange={e=>byYear({year:+e.target.value})}>{years.map(y=><option key={y}>{y}</option>)}</select></Field>
          <Field label="Zona waktu"><select value={opts.zone} onChange={e=>byYear({zone:e.target.value})}>{Object.entries({'Asia/Jakarta':'WIB','Asia/Makassar':'WITA','Asia/Jayapura':'WIT',UTC:'UTC'}).map(([zone,label])=><option value={zone} key={zone}>{label}</option>)}</select></Field></div>
        <p>{raw} entri · {runs.filter(r=>r.points.length).length} sesi dengan GPS{data.skipped?' · '+data.skipped+' tanggal tidak terbaca':''}</p>
      </Fold>
      {pairs.length>0&&<Fold Icon={CopyCheck} label="Potensi duplikat" badge={pairs.length}>
        <p>Sesi dengan waktu, durasi, jarak, dan rute serupa digabung. Rekaman FIT diutamakan. Pilih rekaman yang ingin dipakai.</p>
        {pairs.map(({a,b,choice,conflict})=><Field key={a.id} label={labelDate(a)+' · '+a.time}><select value={choice} onChange={e=>change({choices:{...opts.choices,[a.id]:e.target.value}})}>{[a,b].map(r=><option key={r.id} value={r.id}>{r.format} · {fmt(r.km,2)} km · {r.title}</option>)}<option value="both">Pakai keduanya</option></select>{conflict&&choice!=='both'&&<small>Info sepatu berbeda, dikosongkan.</small>}</Field>)}
      </Fold>}
      <Fold Icon={MapPin} label="Jejak per kota" badge={names.length||'–'}>
        <p>{cities.length?'Nama kota diperkirakan dari GPS. Koreksi atau samakan namanya untuk menggabungkan rute.':'Tidak ada GPS. Rekap memakai grafik pengganti.'}</p>
        {cities.map(c=><Field key={c} label={c}><input maxLength={26} value={opts.places[c]??c} onChange={e=>change({places:{...opts.places,[c]:e.target.value},primary:'',secondary:''})}/></Field>)}
        {cities.length>0&&<>
        <label className="toggle"><input type="checkbox" checked={opts.allCities} onChange={e=>change({allCities:e.target.checked})}/>Satu slide untuk setiap kota</label>
        <p>Mode standar menampilkan dua kota utama dan merangkum sisanya. Mode per kota menyesuaikan jumlah slide.</p>
        {['primary','secondary'].map((k,j)=><Field label={'Kota utama '+(j+1)} key={k}><select value={opts[k]} onChange={e=>change({[k]:e.target.value})}><option value="">Otomatis</option>{names.filter(c=>c!==opts[j?'primary':'secondary']).map(c=><option key={c}>{c}</option>)}</select></Field>)}</>}
      </Fold>
      <Fold Icon={Timer} label="Momen & personal best">
        <Field label="Lari pilihan">{selectRun('special','Otomatis · lari terjauh')}</Field>
        <Field label="Judul slide pilihan"><input maxLength={24} placeholder="Misalnya Birthday Run" value={opts.specialTitle} onChange={e=>change({specialTitle:e.target.value})}/></Field>
        <Field label="Personal best di slide penutup">{selectRun('pb','Gunakan lari terakhir')}</Field>
        {model.pb&&<><div className="duo"><Field label="Jarak PB"><select value={opts.pbDistance} onChange={e=>change({pbDistance:e.target.value})}>{['1K','5K','10K','15K','HM','FM'].map(d=><option key={d}>{d}</option>)}</select></Field>
        <Field label="Waktu PB"><input maxLength={8} placeholder="mm:ss" value={opts.pbTime} onChange={e=>change({pbTime:e.target.value.replace(/[^0-9:]/g,'')})}/></Field></div>
        <p className={invalidTime?'error':''}>{invalidTime?'Gunakan format mm:ss atau j:mm:ss.':'Isi sesuai catatan PB Strava. Jika kosong, poster menampilkan statistik sesi penuh.'}</p></>}
        <Field label="Tandai event di grid rute"><select value="" onChange={e=>{if(e.target.value)change({events:[...opts.events,e.target.value]})}}><option value="">Tambah event</option>{runs.filter(r=>!opts.events.includes(r.id)).map(r=><option key={r.id} value={r.id}>{desc(r)}</option>)}</select></Field>
        {runs.filter(r=>opts.events.includes(r.id)).map(r=><button key={r.id} className="event" onClick={()=>change({events:opts.events.filter(id=>id!==r.id)})}>{desc(r)}<X/></button>)}
      </Fold>
      <Fold Icon={Volume2} label="Audio video"><label className="toggle"><input type="checkbox" checked={opts.music} onChange={e=>change({music:e.target.checked})}/>Musik latar Stride</label></Fold>
      </fieldset>
      </section>

      <section className="viewer">
        <div className="tabs">{[false,true].map(v=><button key={String(v)} aria-pressed={video===v} onClick={()=>setVideo(v)}>{v?<FilmIcon/>:<ImageIcon/>}{v?'Video':'Poster'}</button>)}</div>
        <div className="stage">{video?<Player component={Film} inputProps={{model,preview:true}} durationInFrames={model.duration} fps={fps} compositionWidth={1080} compositionHeight={1920} style={{width:'100%'}} controls autoPlay loop/>:<Preview model={model} index={i}/>}</div>
        {!video?<div className="navslides"><button aria-label="Poster sebelumnya" onClick={()=>goto((i+n-1)%n)}><ChevronLeft/></button><span>{pad(i+1)} / {pad(n)}</span><button aria-label="Poster berikutnya" onClick={()=>goto((i+1)%n)}><ChevronRight/></button></div>:<p>{Math.round(model.duration/fps)} detik · {opts.music?'Dengan musik':'Tanpa musik'}</p>}
      </section>
      <aside>
        {!__HOSTED_PREVIEW__&&<section className="export">
          <h2>Ekspor rekap</h2>
          <p>1080 × 1920 px · Format story 9:16</p>
          <button disabled={busy} className="primary" onClick={()=>download('posters')}><FileArchive/>{n} poster PNG <span>ZIP</span></button>
          <button disabled={busy} className="secondary" onClick={()=>download('video')}><FilmIcon/>Video {Math.round(model.duration/fps)} detik <span>MP4</span></button>
          {!video&&<button disabled={busy} className="quiet" onClick={()=>download('single')}><ImageIcon/>Ekspor poster {pad(i+1)} saja</button>}
          {job&&<div role="status">{job.error?<p className="error">{job.error}</p>:job.filename?<a className="primary" href={'/api/download/'+job.key} download={job.filename}><Download/>Unduh {job.filename.split('.').at(-1).toUpperCase()}</a>:<><progress value={job.progress} max="100"/><p>{job.message} · {job.progress}%</p></>}</div>}
        </section>}
        <section className="list"><h2><Images/>Urutan slide</h2>
          {model.slides.map((s,j)=><button key={j} className={i===j&&!video?'selected':''} onClick={()=>goto(j)}><span>{pad(j+1)}</span>{s.label}{i===j&&!video&&<ChevronRight/>}</button>)}
        </section>
      </aside>
    </div>
  </main>
}
function App(){
  const [data,open]=useState(null);
  const dialog=useRef();
  return <>
    <header><div className="wrapper"><Brand/><nav><span><ShieldCheck/>{__HOSTED_PREVIEW__?'Diproses di browser':'Diproses lokal'}</span><button className="quiet" onClick={()=>dialog.current.showModal()}><HelpCircle/>Panduan</button></nav></div></header>
    <div className="wrapper">{data?<Editor data={data} reset={()=>{if(!__HOSTED_PREVIEW__&&data.id!=='demo')request('forget',{id:data.id}).catch(()=>{});open(null)}}/>:<Landing open={open}/>}
    <footer><span><Images/>{__HOSTED_PREVIEW__?'Pratinjau poster':'13 poster PNG'}</span><span><FilmIcon/>Video 60 detik</span>{!__HOSTED_PREVIEW__&&<span><ShieldCheck/>Tanpa unggah ke cloud</span>}</footer></div>
    <dialog ref={dialog}><button className="close" aria-label="Tutup" onClick={()=>dialog.current.close()}><X/></button>
      {__HOSTED_PREVIEW__?<><h2>Cara membuat pratinjau</h2><ol><li>Unduh arsip akun dari pengaturan Strava.</li><li>Pilih ZIP yang berisi <strong>activities.csv</strong> atau pilih <strong>Coba data contoh</strong>.</li><li>Atur rekap, lalu buka tab Poster atau Video.</li></ol><p>Arsip diproses di browser dan data sesi hilang saat halaman dimuat ulang. Gunakan aplikasi lokal untuk mengunduh hasil.</p></>:<>
      <h2>Cara membuat rekap</h2>
      <ol><li>Di situs Strava, buka pengaturan akun dan minta arsip data akun. Unduh file ZIP dari email Strava.</li>
        <li>Pilih ZIP asli yang berisi <strong>activities.csv</strong>. Periksa tahun, zona waktu, duplikat, kota, dan personal best.</li>
        <li>Pratinjau poster dan video, pilih format ekspor, lalu klik Unduh setelah render selesai.</li></ol>
      <p>ZIP diproses di komputer ini. File sementara ekspor tersedia selama satu jam saat aplikasi berjalan. Periksa rute GPS dan nama sebelum membagikan hasil.</p></>}
      <button className="primary" onClick={()=>dialog.current.close()}><Check/>Mengerti</button>
    </dialog>
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
