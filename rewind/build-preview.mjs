import {copyFile} from 'node:fs/promises';
import {build} from 'esbuild';
import towns from 'all-the-cities';
import {bundle} from './bundle.mjs';

await Promise.all([
  bundle({outdir: 'dist', write: true, hostedPreview: true}),
  build({
    entryPoints: ['rewind/import-worker.mjs'],
    bundle: true,
    outfile: 'dist/import-worker.js',
    format: 'esm',
    minify: true,
    define: {
      __CITY_DATA__: JSON.stringify(towns.map(town => [town.name, ...town.loc.coordinates, town.population])),
    },
  }),
]);
await Promise.all([
  copyFile('rewind/index.html', 'dist/index.html'),
  copyFile('public/stride.wav', 'dist/stride.wav'),
]);
