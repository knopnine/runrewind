import {copyFile} from 'node:fs/promises';
import {bundle} from './bundle.mjs';

await bundle({outdir: 'dist', write: true, hostedPreview: true});
await Promise.all([
  copyFile('rewind/index.html', 'dist/index.html'),
  copyFile('public/stride.wav', 'dist/stride.wav'),
]);
