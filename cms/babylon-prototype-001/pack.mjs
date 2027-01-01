import {build} from 'esbuild';
import {cpSync,readFileSync,writeFileSync} from 'node:fs';
await build({entryPoints:['main.js'],bundle:true,format:'esm',target:'es2022',minify:true,outfile:'preview/main.js',legalComments:'eof'});
cpSync('public','preview',{recursive:true});writeFileSync('preview/index.html',readFileSync('index.html'));
