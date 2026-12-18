import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require=createRequire(import.meta.url);
function localOnnx(){
 return {name:'local-onnx-runtime',apply:'build',generateBundle(){
  const runtimeRequire=createRequire(require.resolve('@huggingface/transformers'));
  const dir=dirname(runtimeRequire.resolve('onnxruntime-web'));
  for(const name of readdirSync(dir)){
   if(/^ort-wasm.*\.(wasm|mjs)$/.test(name))this.emitFile({type:'asset',fileName:'onnx/'+name,source:readFileSync(join(dir,name))});
  }
 }};
}
export default defineConfig({worker:{format:'es'},plugins:[react(),localOnnx()]});
