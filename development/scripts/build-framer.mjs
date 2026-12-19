import { build } from 'esbuild';
const sdkVersion='11.10.0';
const modules=new Set(['app','auth','firestore']);
await build({
  entryPoints:['framer/Membership.tsx'],bundle:true,platform:'browser',format:'esm',target:'es2022',jsx:'transform',outfile:'dist/Membership.js',external:['react','framer'],legalComments:'inline',
  plugins:[{name:'firebase-browser-modules',setup(b){b.onResolve({filter:/^firebase\//},args=>{const name=args.path.split('/')[1];if(!modules.has(name))throw new Error(`Unapproved Firebase module: ${args.path}`);return {path:`https://www.gstatic.com/firebasejs/${sdkVersion}/firebase-${name}.js`,external:true};});}}]
});
