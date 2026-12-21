import path from 'node:path';
import fs from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {bundle} from '@remotion/bundler';
import {openBrowser,renderMedia,renderFrames,renderStill,selectComposition} from '@remotion/renderer';
import yazl from 'yazl';
import {pad} from './model.mjs';
let bundling;
export async function render(model,kind,index,folder,update){
  update(1,'Menyiapkan template');
  bundling??=bundle({entryPoint:path.resolve('rewind/compositions.jsx'),publicDir:path.resolve('public')}).catch(err=>{bundling=null;throw err});
  const serveUrl=await bundling;
  update(4,'Membuka mesin render');
  const browser=await openBrowser('chrome');
  try{
    const shared={serveUrl,inputProps:{model},puppeteerInstance:browser,timeoutInMilliseconds:120000};
    const video=kind==='video';
    const composition=await selectComposition({...shared,id:video?'Rewind':'Posters'});
    const common={...shared,composition};
    const base='Run-Rewind-'+model.year;
    const poster=i=>pad(i+1)+'-'+model.slides[i].kind+'.png';
    const file=path.join(folder,kind==='single'?poster(index):base+(video?'.mp4':'.zip'));
    if(video){
      await renderMedia({...common,codec:'h264',outputLocation:file,concurrency:2,crf:16,imageFormat:'jpeg',jpegQuality:96,
        onProgress:({progress})=>update(6+Math.floor(progress*92),'Merender video')});
    }else if(kind==='single'){
      update(30,'Membuat poster');
      await renderStill({...common,frame:index,output:file,imageFormat:'png'});
    }else{
      await renderFrames({...common,imageFormat:'png',outputDir:folder,concurrency:2,onStart:()=>{},
        onFrameUpdate:n=>update(6+Math.round(88*n/model.slides.length),'Membuat poster')});
      const images=(await fs.promises.readdir(folder)).filter(f=>f.endsWith('.png')).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
      if(images.length!==model.slides.length)throw Error('Jumlah poster tidak sesuai.');
      const zip=new yazl.ZipFile();
      const done=pipeline(zip.outputStream,fs.createWriteStream(file));
      images.forEach((f,i)=>zip.addFile(path.join(folder,f),poster(i),{compress:false}));
      zip.end();
      await done;
    }
    return file;
  }finally{await browser.close({silent:true});}
}
