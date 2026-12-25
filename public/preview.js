// 3D sticker preview, computed from the actual scramble.
function drawCube(scramble){
 const faces={U:[0,1,0],D:[0,-1,0],R:[1,0,0],L:[-1,0,0],F:[0,0,1],B:[0,0,-1]};
 const colors={U:'#f5f5f5',D:'#f6d83c',R:'#e63d43',L:'#ff9035',F:'#29b875',B:'#3979e8'};
 let stickers=[];
 for(const [f,n] of Object.entries(faces)){
  const axis=n.findIndex(v=>v!==0);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   let p=[0,0,0];p[axis]=n[axis];p[(axis+1)%3]=a;p[(axis+2)%3]=b;
   stickers.push({p,n:n.slice(),color:colors[f]});
  }
 }
 function rot(v,axis,sign){let r=v.slice(),a=(axis+1)%3,b=(axis+2)%3;r[a]=-sign*v[b];r[b]=sign*v[a];return r;}
 for(const move of scramble.trim().split(/\s+/)){
  let n=faces[move[0]];if(!n)continue;
  let axis=n.findIndex(v=>v!==0),sgn=n[axis],turns=move.includes('2')?2:1;
  let dir=move.includes("'")?sgn:-sgn;
  for(const s of stickers)if(s.p[axis]===sgn)for(let i=0;i<turns;i++){s.p=rot(s.p,axis,dir);s.n=rot(s.n,axis,dir);}
 }
 const svg=document.getElementById('cubePreview');if(!svg)return;
 svg.replaceChildren();
 const project=([x,y,z])=>[90+(x-z)*24,78+(x+z)*13.8-y*28];
 const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k);
 for(const s of stickers){
  if(![s.n[0],s.n[1],s.n[2]].some(v=>v===1))continue;
  const axis=s.n.findIndex(v=>v!==0),u=[0,0,0],v=[0,0,0];u[(axis+1)%3]=1;v[(axis+2)%3]=1;
  const c=add(s.p,s.n,0.5);
  const pts=[[-.47,-.47],[.47,-.47],[.47,.47],[-.47,.47]].map(([a,b])=>project(add(add(c,u,a),v,b)).join(',')).join(' ');
  let poly=document.createElementNS('http://www.w3.org/2000/svg','polygon');poly.setAttribute('points',pts);poly.setAttribute('fill',s.color);poly.setAttribute('stroke','#11151d');poly.setAttribute('stroke-width','1.7');poly.setAttribute('stroke-linejoin','round');svg.append(poly);
 }
}
