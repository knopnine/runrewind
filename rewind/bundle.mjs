import {build} from 'esbuild';

export function bundle({outdir, write, hostedPreview = false}) {
  return build({
    entryPoints: ['rewind/web.jsx'],
    bundle: true,
    outdir,
    write,
    format: 'esm',
    minify: true,
    loader: {'.woff2': 'file', '.woff': 'file'},
    define: {
      'process.env.NODE_ENV': '"production"',
      __HOSTED_PREVIEW__: JSON.stringify(hostedPreview),
    },
  });
}
