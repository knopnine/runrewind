import {openPromise} from 'yauzl';
import {parse} from 'csv-parse/sync';
import {Decoder, Stream} from '@garmin/fitsdk';
import {XMLParser} from 'fast-xml-parser';
import {gunzipSync} from 'node:zlib';
import {parentPort, workerData} from 'node:worker_threads';
import towns from 'all-the-cities';

const limit = 48 * 1024 * 1024;
const xml = new XMLParser({ignoreAttributes: false, removeNSPrefix: true, processEntities: false});
const list = value => value == null ? [] : [value].flat();

async function readEntry(zip, entry) {
  if (!entry || entry.uncompressedSize > limit) throw Error('File data terlalu besar atau hilang.');
  const stream = await zip.openReadStreamPromise(entry);
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const data = Buffer.concat(chunks);
  return /\.gz$/i.test(entry.fileName) ? gunzipSync(data, {maxOutputLength:limit}) : data;
}

function gps(data, name) {
  if (/\.fit(\.gz)?$/i.test(name)) {
    const fit = new Decoder(Stream.fromByteArray(data));
    const {messages} = fit.read({convertDateTimesToDates:false, convertTypesToStrings:false, mergeHeartRates:false});
    const scale = 180 / 2**31;
    return (messages.recordMesgs || []).map(p=>[p.positionLong * scale, p.positionLat * scale]);
  }
  const doc = xml.parse(data.toString('utf8'));
  if (doc.gpx) {
    return list(doc.gpx.trk).flatMap(track=>list(track.trkseg))
      .flatMap(segment=>list(segment.trkpt)).map(p=>[+p['@_lon'], +p['@_lat']]);
  }
  return list(doc.TrainingCenterDatabase?.Activities?.Activity)
    .flatMap(a=>list(a.Lap)).flatMap(l=>list(l.Track)).flatMap(t=>list(t.Trackpoint))
    .map(t=>[+t.Position?.LongitudeDegrees, +t.Position?.LatitudeDegrees]);
}

function sample(points) {
  const good = points.filter(([x,y])=>Math.abs(x)<=180 && Math.abs(y)<=90 && (x||y));
  if (good.length<2) return [];
  const count = Math.min(550,good.length);
  return Array.from({length:count},(_,i)=>good[Math.round(i*(good.length-1)/(count-1))].map(v=>+v.toFixed(5)));
}

// Offline place names are suggestions. Small districts can share a running area.
const known = [
  ['Jakarta',106.825,-6.245,12],['Tasikmalaya',108.23,-7.35,7.8],
  ['Bandung Barat',107.454,-6.865,3],['Magelang',110.235,-7.54,6],
  ['Pangandaran',108.498,-7.787,3]
];
const tiles = new Map();
for (const town of towns) {
  const [x,y] = town.loc.coordinates;
  const key = Math.floor(x)+','+Math.floor(y);
  if (!tiles.has(key)) tiles.set(key,[]);
  tiles.get(key).push(town);
}
function place(points) {
  if (!points.length) return '';
  const [x,y] = [0,1].map(i=>points.map(p=>p[i]).sort((a,b)=>a-b)[Math.floor(points.length/2)]);
  const distance = (lon,lat)=>111.2*Math.hypot((lon-x)*Math.cos(y*Math.PI/180),lat-y);
  for (const [name,lon,lat,radius] of known) if (distance(lon,lat)<=radius) return name;
  let nearest='Area lain', score=Infinity;
  for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++) {
    for(let j=Math.floor(y)-1;j<=Math.floor(y)+1;j++) {
      for(const town of tiles.get(i+','+j) || []) {
        const d=distance(...town.loc.coordinates);
        const weighted=d+(town.population>=100000?0:town.population>=15000?3:7);
        if (d<30 && weighted<score) {nearest=town.name; score=weighted;}
      }
    }
  }
  return nearest;
}

function numeric(value) {
  if (!value?.trim()) return null;
  const n=Number(value.trim().replace(',','.'));
  if (Number.isFinite(n) && n>=0) return n;
  const time=value.match(/^(\d+):(\d\d):(\d\d)$/);
  return time ? 3600*Number(time[1])+60*Number(time[2])+Number(time[3]) : null;
}
function timestamp(value) {
  const s=value?.trim() || '';
  if (!s) return NaN;
  return Date.parse(/(?:Z|[+-]\d\d:?\d\d|UTC|GMT)$/i.test(s) ? s : s.replace(/(\d{4}), /,'$1 ').replace(/^(\d{4}-\d\d-\d\d)T/,'$1 ')+' UTC');
}

export async function importArchive(file,progress=()=>{}) {
  const zip=await openPromise(file,{lazyEntries:true,autoClose:false});
  try {
    const files=new Map();
    for await (const entry of zip.eachEntry()) {
      if (/activities\.csv$|\.(gpx|fit|tcx)(\.gz)?$/i.test(entry.fileName)) files.set(entry.fileName,entry);
    }
    const name=[...files.keys()].find(key=>/(^|\/)activities\.csv$/i.test(key));
    if (!name) throw Error('activities.csv tidak ditemukan. Pilih ZIP ekspor akun Strava.');
    const prefix=name.slice(0,name.lastIndexOf('/')+1);
    const [header,...rows]=parse(await readEntry(zip,files.get(name)),{bom:true,skip_empty_lines:true,relax_column_count:true});
    if (!header) throw Error('activities.csv kosong.');
    const keys=header.map(k=>k.trim().toLowerCase());
    const col=(row,k)=>row[keys.indexOf(k)]?.trim() || '';
    const dist=keys.indexOf('distance'), precise=keys.lastIndexOf('distance');
    const records=[];
    const candidates=rows.filter(row=>/^(run|trail run|trailrun|virtual run|virtualrun|lari)$/i.test(col(row,'activity type')||col(row,'sport type')));
    const singleMeters=precise===dist && candidates.some(row=>numeric(row[dist])>1000);
    for (const [idx,row] of candidates.entries()) {
      const utc=timestamp(col(row,'activity date')||col(row,'start time'));
      if (!Number.isFinite(utc)) continue;
      const km0=numeric(row[dist]);
      const meters=numeric(row[precise]) ?? numeric(col(row,'distance (m)'));
      const km=(precise!==dist || singleMeters || dist<0) && meters!=null ? meters/1000 : (km0??numeric(col(row,'distance (km)'))??0);
      const moving=numeric(col(row,'moving time'));
      const elapsed=numeric(col(row,'elapsed time'));
      const filename=col(row,'filename').replaceAll('\\','/').replace(/^\.\//,'');
      let points=[];
      const entry=files.get(prefix+filename) || files.get(filename);
      if(entry) {
        try { points=sample(gps(await readEntry(zip,entry),filename)); }
        catch { /* A broken route still has a usable activity row. */ }
      }
      records.push({id:String(idx),utc,km,moving,elapsed,gain:numeric(col(row,'elevation gain')),
        title:col(row,'activity name').slice(0,100)||'Lari',gear:col(row,'activity gear').slice(0,80),
        format:filename.toLowerCase().match(/\.(fit|tcx|gpx)(?:\.gz)?$/)?.[1].toUpperCase()||'CSV',
        city:place(points),points});
      progress((idx+1)/candidates.length);
    }
    if (!records.length) throw Error('Tidak ditemukan aktivitas lari dengan tanggal yang terbaca di activities.csv.');
    return {records:records.sort((a,b)=>a.utc-b.utc),skipped:candidates.length-records.length};
  } finally { zip.close(); }
}

if (parentPort) importArchive(workerData,progress=>parentPort.postMessage({progress}))
  .then(data=>parentPort.postMessage({data}))
  .catch(error=>parentPort.postMessage({error:error.message}));
