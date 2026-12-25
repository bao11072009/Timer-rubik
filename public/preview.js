// Flat cube net: U above L F R B, D below F.
function drawCube(scramble, target="cubePreview"){
 const faces={U:[0,1,0],D:[0,-1,0],R:[1,0,0],L:[-1,0,0],F:[0,0,1],B:[0,0,-1]};
 const colors={U:'#ffffff',D:'#f6d83c',R:'#e63d43',L:'#ff9035',F:'#29b875',B:'#3979e8'};
 let stickers=[];for(const [f,n] of Object.entries(faces)){let axis=n.findIndex(v=>v!==0);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){let p=[0,0,0];p[axis]=n[axis];p[(axis+1)%3]=a;p[(axis+2)%3]=b;stickers.push({p,n:n.slice(),color:colors[f]});}}
 function rot(v,axis,sign){let r=v.slice(),a=(axis+1)%3,b=(axis+2)%3;r[a]=-sign*v[b];r[b]=sign*v[a];return r;}
 for(const move of scramble.trim().split(/\s+/)){let n=faces[move[0]];if(!n)continue;let axis=n.findIndex(v=>v!==0),sgn=n[axis],turns=move.includes('2')?2:1,dir=move.includes("'")?sgn:-sgn;for(const s of stickers)if(s.p[axis]===sgn)for(let i=0;i<turns;i++){s.p=rot(s.p,axis,dir);s.n=rot(s.n,axis,dir);}}
 const svg=document.getElementById(target);if(!svg)return;svg.replaceChildren();
 const layout={U:[1,0],L:[0,1],F:[1,1],R:[2,1],B:[3,1],D:[1,2]};
 const project={U:([x,y,z])=>[x,-z],D:([x,y,z])=>[x,z],F:([x,y,z])=>[x,-y],B:([x,y,z])=>[-x,-y],R:([x,y,z])=>[-z,-y],L:([x,y,z])=>[z,-y]};
 for(const [f,n] of Object.entries(faces)){for(const s of stickers){if(!s.n.every((v,i)=>v===n[i]))continue;let [x,y]=project[f](s.p),[gx,gy]=layout[f];let rect=document.createElementNS('http://www.w3.org/2000/svg','rect');for(const [k,v] of Object.entries({x:gx*48+(x+1)*16+1,y:gy*48+(y+1)*16+1,width:14,height:14,rx:2,fill:s.color}))rect.setAttribute(k,v);svg.append(rect);}}
}
