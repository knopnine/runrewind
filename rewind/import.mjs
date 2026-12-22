import {openPromise} from 'yauzl';
import {gunzipSync} from 'node:zlib';
import {parentPort, workerData} from 'node:worker_threads';
import towns from 'all-the-cities';

import {cityLookup, entryLimit, isActivityFile, readActivities} from './import-core.mjs';

const place = cityLookup(towns.map(town => [town.name,...town.loc.coordinates,town.population]));

async function readEntry(zip, entry) {
  if (!entry || entry.uncompressedSize > entryLimit) throw Error('File data terlalu besar atau hilang.');
  const stream = await zip.openReadStreamPromise(entry);
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const data = Buffer.concat(chunks);
  return /\.gz$/i.test(entry.fileName) ? gunzipSync(data, {maxOutputLength:entryLimit}) : data;
}

export async function importArchive(file,progress=()=>{}) {
  const zip=await openPromise(file,{lazyEntries:true,autoClose:false});
  try {
    const files=new Map();
    for await (const entry of zip.eachEntry()) {
      if (isActivityFile(entry.fileName)) files.set(entry.fileName,entry);
    }
    return await readActivities(files, entry => readEntry(zip,entry), place, progress);
  } finally { zip.close(); }
}

if (parentPort) importArchive(workerData,progress=>parentPort.postMessage({progress}))
  .then(data=>parentPort.postMessage({data}))
  .catch(error=>parentPort.postMessage({error:error.message}));
