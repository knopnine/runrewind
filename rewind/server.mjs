import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {randomUUID} from 'node:crypto';
import {Worker} from 'node:worker_threads';
import {pipeline} from 'node:stream/promises';
import {build} from 'esbuild';
import {sampleData} from './demo.mjs';
import {defaults,localize,review,buildModel} from './model.mjs';
import {render} from './render.mjs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const port=Number(process.env.REWIND_PORT||3415);
const origin='http://127.0.0.1:'+port;
const sessions=new Map(),jobs=new Map();
let queue=Promise.resolve();
const assets=new Map();
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.woff':'font/woff','.mp4':'video/mp4','.zip':'application/zip','.png':'image/png','.wav':'audio/wav'};
async function compile(){
  const result=await build({entryPoints:['rewind/web.jsx'],bundle:true,write:false,outdir:'dist',format:'esm',minify:true,loader:{'.woff2':'file','.woff':'file'},define:{'process.env.NODE_ENV':'"production"'}});
  for(const f of result.outputFiles)assets.set('/'+path.basename(f.path),f.contents);
  assets.set('/',await fs.promises.readFile('rewind/index.html'));
}
function readZip(file){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./import.mjs',import.meta.url),{workerData:file});
    worker.on('message',msg=>{if(msg.data)resolve(msg.data);if(msg.error)reject(Error(msg.error))});
    worker.on('error',reject);
    worker.on('exit',()=>reject(Error('Gagal membaca arsip.')));
  });
}
const clean=folder=>fs.promises.rm(folder,{recursive:true,force:true,maxRetries:3}).catch(()=>{});
const temp=()=>fs.promises.mkdtemp(path.join(os.tmpdir(),'run-rewind-'));
setInterval(()=>{
  for(const [key,s] of sessions)if(Date.now()-s.ts>3*3600000)sessions.delete(key);
  for(const [key,job] of jobs)if(job.done && Date.now()-job.done>3600000){
    jobs.delete(key);
    if(job.dir)void clean(job.dir);
  }
},60000).unref();
const app=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  const reply=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))};
  const file=async(f,download)=>{
    const size=(await fs.promises.stat(f)).size;
    const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
    const start=m?+m[1]:0,end=m&&m[2]?Math.min(+m[2],size-1):size-1;
    if(start>end)return reply({},416);
    if(download)res.setHeader('Content-Disposition','attachment; filename="'+path.basename(f)+'"');
    if(m)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
    res.writeHead(m?206:200,{'Content-Type':types[path.extname(f)],'Content-Length':end-start+1,'Accept-Ranges':'bytes'});
    await pipeline(fs.createReadStream(f,{start,end}),res);
  };
  try{
    if(req.headers.host!=='127.0.0.1:'+port || (req.headers.origin&&req.headers.origin!==origin)||req.headers['sec-fetch-site']==='cross-site')return reply({},403);
    const url=req.url.split('?')[0];
    if(req.method==='GET'){
      if(assets.has(url)){res.writeHead(200,{'Content-Type':types[url==='/'?'.html':path.extname(url)]});return res.end(assets.get(url))}
      if(url==='/stride.wav')return await file('public/stride.wav');
      const job=jobs.get(url.split('/')[3]);
      if(url.startsWith('/api/jobs/')&&job)return reply({progress:job.progress,message:job.message,error:job.error,filename:job.file&&path.basename(job.file)});
      if(url.startsWith('/api/download/')&&job?.file)return await file(job.file,true);
    }
    if(req.method==='POST'&&req.headers['x-rewind']==='1'){
      if(url==='/api/import'){
        const dir=await temp();
        try{
          const f=path.join(dir,'export.zip');
          await pipeline(req,fs.createWriteStream(f));
          const data=await readZip(f);
          const id=randomUUID();
          sessions.set(id,{records:data.records,ts:Date.now()});
          return reply({...data,id});
        }finally{await clean(dir)}
      }
      let body='';
      req.setEncoding('utf8');
      for await(const buf of req){body+=buf.toString();if(body.length>2e6)throw Error('Pengaturan terlalu besar.')}
      const {id,settings,kind,index}=JSON.parse(body);
      if(url==='/api/forget'){sessions.delete(id);return reply({ok:true})}
      if(url==='/api/export'){
        const s=id==='demo'?sampleData():sessions.get(id);
        if(!s)throw Error('Sesi berakhir. Buka ulang ZIP kamu.');
        s.ts=Date.now();
        const opts={...defaults,...settings};
        const model=buildModel(review(localize(s.records,opts.zone),opts),opts);
        if(!['single','posters','video'].includes(kind)||(kind==='single'&&(!Number.isInteger(index)||!model.slides[index])))throw Error('Pilihan ekspor tidak valid.');
        const key=randomUUID(),job={progress:0,message:'Menunggu giliran'};
        jobs.set(key,job);
        queue=queue.then(async()=>{
          try{
            job.dir=await temp();
            job.file=await render(model,kind,index,job.dir,(p,m)=>{job.progress=p;job.message=m});
            job.progress=100;job.message='Siap diunduh';
          }catch(err){console.error(err);job.error='Render gagal. '+err.message.slice(0,230)}
          finally{job.done=Date.now()}
        });
        return reply({key});
      }
    }
    reply({},404);
  }catch(err){if(!res.headersSent&&!res.destroyed)reply({error:err.message},400)}
});
await compile();
app.requestTimeout=0;
const launch=()=>{
  console.log('Run Rewind · '+origin);
  if(process.argv.includes('--open')&&process.platform==='win32'){
    spawn('rundll32.exe',['url.dll,FileProtocolHandler',origin],{windowsHide:true,stdio:'ignore'}).on('error',()=>{});
  }
};
app.on('error',async error=>{
  if(error.code==='EADDRINUSE'){
    const home=await fetch(origin).then(r=>r.text()).catch(()=>'');
    if(home.includes('<title>Run Rewind'))return launch();
  }
  console.error(error.message);
  process.exitCode=1;
});
app.listen(port,'127.0.0.1',launch);
