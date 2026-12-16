'use strict';
const $=id=>document.getElementById(id), canvas=$('canvas'), status=$('status');
const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,depth:true});
if(!gl){status.textContent='WebGL 2 is required to view the mesh.';throw Error('WebGL2 unavailable')}
function shader(type,source){let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'#version 300 es\nin vec3 pos;uniform mat3 rot;uniform vec2 scale;uniform float zoom;uniform float pointSize;void main(){vec3 p=rot*pos;gl_Position=vec4(p.x*scale.x*zoom,p.y*scale.y*zoom,-p.z*.25,1.);gl_PointSize=pointSize;}'));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'#version 300 es\nprecision mediump float;uniform vec4 color;out vec4 frag;void main(){frag=color;}'));gl.bindAttribLocation(program,0,'pos');gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
const U={};for(const k of ['rot','scale','zoom','color','pointSize'])U[k]=gl.getUniformLocation(program,k);
let mesh=null, requested='sparse', dataCache={}, rotation=[12,40,0], zoom=1, through=false,nodes=false,locate=true,spin=false, dirty=true, last=0;
const rad=x=>x*Math.PI/180,wrap=x=>((x+180)%360+360)%360-180;
function matmul(a,b){let c=new Float32Array(9);for(let j=0;j<3;j++)for(let i=0;i<3;i++)for(let k=0;k<3;k++)c[j*3+i]+=a[k*3+i]*b[j*3+k];return c}
function matrix(){let [x,y,z]=rotation.map(rad), cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
 // Initial astronomical orientation: +Z up, +X faces camera, +Y to the right.
 let base=new Float32Array([0,0,1,1,0,0,0,1,0]);
 return matmul(new Float32Array([cz,sz,0,-sz,cz,0,0,0,1]),matmul(new Float32Array([1,0,0,0,cx,sx,0,-sx,cx]),matmul(new Float32Array([cy,0,-sy,0,1,0,sy,0,cy]),base)))}
function makeBuffer(target,arr){let b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,arr,gl.STATIC_DRAW);return b}
async function load(name){requested=name;status.hidden=false;status.textContent='LOADING MESH';
try{let d=dataCache[name];if(!d){let r=await fetch(name+'.bin');if(!r.ok)throw Error('Could not load mesh');let bytes=await r.arrayBuffer(),h=new Uint32Array(bytes,0,3),nv=h[0],nf=h[1],ne=h[2];if(bytes.byteLength!==12+nv*12+nf*12+ne*8)throw Error('Invalid mesh');
let p=new Float32Array(bytes,12,nv*3),f=new Uint32Array(bytes,12+nv*12,nf*3),e=new Uint32Array(bytes,12+nv*12+nf*12,ne*2);
d=dataCache[name]={nv,nf,ne,p:makeBuffer(gl.ARRAY_BUFFER,p),f:makeBuffer(gl.ELEMENT_ARRAY_BUFFER,f),e:makeBuffer(gl.ELEMENT_ARRAY_BUFFER,e)}}
if(requested!==name)return;mesh=d;status.hidden=true;$('counts').textContent=d.nv.toLocaleString()+' NODES / '+d.ne.toLocaleString()+' EDGES';$('method').textContent=name==='native'?'148 M NATIVE MESH':'RESAMPLED TERRAIN';dirty=true;
}catch(e){if(requested===name){status.hidden=false;status.textContent=e.message}}}
function ui(){['rx','ry','rz'].forEach((id,i)=>{$(id).value=Math.round(rotation[i]);$('o'+id[1]).textContent=Math.round(rotation[i])+'°'});$('zoom').value=zoom;$('ozm').textContent=zoom.toFixed(1)+'×';dirty=true}
function render(){let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;let dpr=Math.min(devicePixelRatio||1,2),pw=Math.round(w*dpr),ph=Math.round(h*dpr);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}gl.viewport(0,0,pw,ph);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(!mesh)return;
let m=matrix(), s=1.25*Math.min(w,h), sx=s/w,sy=s/h;gl.uniformMatrix3fv(U.rot,false,m);gl.uniform2f(U.scale,sx,sy);gl.uniform1f(U.zoom,zoom);gl.uniform1f(U.pointSize,2.6*dpr);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.p);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
gl.disable(gl.BLEND);
if(!through){gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.colorMask(false,false,false,false);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.f);gl.drawElements(gl.TRIANGLES,mesh.nf*3,gl.UNSIGNED_INT,0);gl.disable(gl.POLYGON_OFFSET_FILL);gl.colorMask(true,true,true,true)}
else gl.disable(gl.DEPTH_TEST);
gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);let opacity=requested==='native'?.33:requested==='medium'?.60:.94;if(through)opacity*=.8;gl.uniform4f(U.color,1,1,1,opacity);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.e);gl.drawElements(gl.LINES,mesh.ne*2,gl.UNSIGNED_INT,0);if(nodes){gl.uniform4f(U.color,1,1,1,.85);gl.drawArrays(gl.POINTS,0,mesh.nv)}gl.depthMask(true);
// Nominal surface intersection from 73 m source; annotation only.
let p=[11.582804/14,-2.887917/14,3.198615/14],q=[0,0,0];for(let i=0;i<3;i++)for(let j=0;j<3;j++)q[i]+=m[j*3+i]*p[j];let mark=$('marker');mark.style.display=locate&&(through||q[2]>.05)?'block':'none';mark.style.left=(w/2+q[0]*s*zoom/2)+'px';mark.style.top=(h/2-q[1]*s*zoom/2)+'px';
}
function loop(now){if(spin){rotation[1]=wrap(rotation[1]+Math.min(now-last,50)*.012);ui()}if(dirty){render();dirty=false}last=now;requestAnimationFrame(loop)}
new ResizeObserver(()=>dirty=true).observe(canvas);
document.querySelectorAll('[data-density]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-density]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));load(b.dataset.density)});
for(const [id,fn] of [['through',v=>through=v],['nodes',v=>nodes=v],['locate',v=>locate=v],['spin',v=>spin=v]]){let b=$(id);b.onclick=()=>{let val=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(val));fn(val);dirty=true}}
['rx','ry','rz'].forEach((id,i)=>$(id).oninput=e=>{rotation[i]=+e.target.value;ui()});$('zoom').oninput=e=>{zoom=+e.target.value;ui()};
$('reset').onclick=()=>{rotation=[12,40,0];zoom=1;spin=false;$('spin').setAttribute('aria-pressed','false');ui()};
let pointers=new Map(),dist=0;function distance(){let [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2)dist=distance()});
canvas.addEventListener('pointermove',e=>{let old=pointers.get(e.pointerId);if(!old)return;let dx=e.clientX-old.x,dy=e.clientY-old.y;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){let d=distance();if(dist>0)zoom=Math.max(.55,Math.min(4,zoom*d/dist));dist=d}else if(pointers.size===1){if(e.shiftKey)rotation[2]=wrap(rotation[2]+dx*.5);else{rotation[1]=wrap(rotation[1]+dx*.42);rotation[0]=wrap(rotation[0]+dy*.42)}}ui()});
for(let name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{pointers.delete(e.pointerId);dist=0});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.55,Math.min(4,zoom*Math.exp(-e.deltaY*.001)));ui()},{passive:false});
ui();load('sparse');requestAnimationFrame(loop);
