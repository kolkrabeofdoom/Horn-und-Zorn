# Horn & Zorn, Copyright (C) 2026 kolkrabeofdoom. SPDX-License-Identifier: AGPL-3.0-or-later
import sys;
from run import S
s=S(560,315,1)
s.ev("__g.setMode('two');__g.startMatch(__g.FIGHTERS[3],__g.FIGHTERS[4],'wald')");s.g.wait_for_function("__g.screen=='fight'")
s.ev("(()=>{const G=__g.G;G.phase='fight';G.f[0].x=-1.1;G.f[1].x=1.1;G.f[0].special('f')})()");
print(s.ev("""(()=>{const G=__g.G,fx=__g.fx,c=document.createElement('canvas');c.width=56;c.height=31;const g=c.getContext('2d',{willReadFrequently:true});
const lum=()=>{fx.render();g.drawImage(__g.renderer.domElement,0,0,56,31);const d=g.getImageData(0,0,56,31).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];return s/d.length|0};
const out=[];for(let i=0;i<60;i++){__g.update(1/60,false);const l=lum();if(l<6){out.push('black '+i);
 const sc=G.scene;for(const o of sc.children){if(!o.visible)continue;o.visible=false;const q=lum();o.visible=true;if(q>6)out.push((o.type+' '+(o.material?.type||'')+' '+sc.children.indexOf(o)+' '+q));}
 for(const f of G.f)out.push(f.st+JSON.stringify(f.pose.hip)+f.u.hairG.attributes.position.array.some(isNaN)+f.u.hairG.attributes.normal.array.some(isNaN)+' fl'+f.u.U.uFlash.value);
 break;}}return out})()"""))
s.close()
