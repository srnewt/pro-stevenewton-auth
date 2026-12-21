import { build } from 'esbuild';
const sdkVersion='11.10.0';
const modules=new Set(['app','auth','firestore','firestore/lite']);
await build({
  entryPoints:['framer/Membership.tsx'],bundle:true,platform:'browser',format:'esm',target:'es2022',jsx:'transform',outfile:'dist/Membership.js',external:['react','framer'],legalComments:'inline',
  plugins:[{name:'firebase-browser-modules',setup(b){b.onResolve({filter:/^firebase\//},args=>{const name=args.path.slice('firebase/'.length);if(!modules.has(name))throw new Error(`Unapproved Firebase module: ${args.path}`);return {path:`https://www.gstatic.com/firebasejs/${sdkVersion}/firebase-${name.replace('/','-')}.js`,external:true};});}}]
});

// Framer recognizes the actual default-exported JSX component and layout annotations.
// Preserve the tested SDK, rules-facing client and UI; replace only the adapter tail.
const {readFile,writeFile}=await import('node:fs/promises');
const compiled=await readFile('dist/Membership.js','utf8');
const marker='// framer/Membership.tsx';
const split=compiled.lastIndexOf(marker);
if(split<=compiled.indexOf(marker)||!compiled.slice(0,split).includes('function Portal(')||!compiled.slice(split).includes('Membership as default'))throw new Error('Unexpected bundle layout; refuse to emit a potentially incomplete native adapter');
const native=await readFile('framer/BSHMembership.tsx','utf8');
await writeFile('dist/BSHMembership.tsx',compiled.slice(0,split)+native);
