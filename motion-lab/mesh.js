import * as T from './three.js'
// Share vertices only when the surface normal and finish match as well.
export function indexed(positions,normals,colors){
 const p=[],n=[],c=[],ids=[],seen=new Map()
 for(let i=0;i<positions.length;i+=3){
  const key=[positions,normals,colors].map(v=>Math.round(v[i]*1e5)+','+Math.round(v[i+1]*1e5)+','+Math.round(v[i+2]*1e5)).join('/')
  let id=seen.get(key)
  if(id===undefined){
   id=p.length/3;seen.set(key,id)
   for(let j=i;j<i+3;j++){p.push(positions[j]);n.push(normals[j]);c.push(colors[j])}
  }
  ids.push(id)
 }
 const g=new T.BufferGeometry()
 for(const [name,data] of [['position',p],['normal',n],['color',c]])g.setAttribute(name,new T.Float32BufferAttribute(data,3))
 g.setIndex(ids)
 return g
}
