import {register} from 'node:module';import fs from 'node:fs';
const {buildBody,BIND}=await import('../site/js/unicorn.mjs');const {FIGHTERS}=await import('../site/js/data.mjs');
const g=buildBody(FIGHTERS[0]);fs.writeFileSync('/tmp/body.json',JSON.stringify({p:[...g.attributes.position.array],i:[...g.index.array],bind:BIND}));console.log(g.attributes.position.count,g.index.count/3);
