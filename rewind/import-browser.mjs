import {BlobReader, ZipReader} from '@zip.js/zip.js/lib/zip-core-native.js';
import {entryLimit, isActivityFile, readActivities} from './import-core.mjs';

function collectBytes() {
  const chunks = [];
  let size = 0;
  const writable = new WritableStream({
    write(chunk) {
      size += chunk.byteLength;
      if (size > entryLimit) throw Error('File data terlalu besar.');
      chunks.push(chunk);
    },
  });
  return {writable, blob: () => new Blob(chunks)};
}

async function readEntry(entry) {
  if (entry.uncompressedSize > entryLimit || entry.encrypted) {
    throw Error('File data terlalu besar atau terkunci.');
  }
  const bytes = collectBytes();
  await entry.getData(bytes.writable, {checkSignature: true});
  const blob = bytes.blob();
  if (!/\.gz$/i.test(entry.filename)) return new Uint8Array(await blob.arrayBuffer());

  const expanded = collectBytes();
  await blob.stream().pipeThrough(new DecompressionStream('gzip')).pipeTo(expanded.writable);
  return new Uint8Array(await expanded.blob().arrayBuffer());
}

export async function importBrowserArchive(file, place, progress = () => {}) {
  const zip = new ZipReader(new BlobReader(file), {useWebWorkers: false});
  try {
    const files = new Map();
    for await (const entry of zip.getEntriesGenerator()) {
      if (!entry.directory && isActivityFile(entry.filename)) files.set(entry.filename, entry);
    }
    return await readActivities(files, readEntry, place, progress);
  } finally {
    await zip.close();
  }
}
