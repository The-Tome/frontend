import React, { useEffect, useRef, useState } from "react";
import { Stage, Layer, Group, Rect, Ellipse, Text } from "react-konva";
import { api } from "./auth";

const WIDTH = 2400, HEIGHT = 1600;
const defaults = { width: 218, height: 126, shape: "rectangle" };
const shapes = ["rectangle", "rounded", "oval"];
const clamp = (v, min, max) => Math.max(min, Math.min(Math.round(v), max));
function constrain(card) {
  const width = clamp(card.width, 100, 600), height = clamp(card.height, 72, 400);
  return { ...card, width, height, x: clamp(card.x, 0, WIDTH-width), y: clamp(card.y, 0, HEIGHT-height) };
}
function loadCards(data) {
  const source = data?.cards ?? (data?.elements ?? []).map(e => ({
    text: e.initialText ?? e.text ?? "", x: (e.left ?? 0)*12, y: (e.top ?? 0)*12,
    shape: e.className?.includes("circle") ? "oval" : "rectangle",
  }));
  return source.map(c => constrain({...defaults,...c}));
}

export default function Board({note,onSaved}) {
  const [cards,setCards] = useState(()=>loadCards(note.json_file));
  const [sel,select] = useState(0), [revision,setRevision] = useState(note.revision);
  const [status,setStatus] = useState(""), [busy,setBusy] = useState(false);
  const [menu,setMenu] = useState(null), [placing,setPlacing] = useState(false);
  const viewport = useRef(null), popup = useRef(null);
  const writable = note.editable && !busy, card = cards[sel];

  useEffect(()=>{
    function close(e){if(!popup.current?.contains(e.target)) setMenu(null)}
    function escape(e){if(e.key==="Escape"){setMenu(null);setPlacing(false)}}
    document.addEventListener("pointerdown",close); document.addEventListener("keydown",escape);
    return ()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",escape)};
  },[]);
  function change(next){setCards(next);setStatus("Unsaved changes")}
  function edit(i,patch){if(writable) change(cards.map((c,k)=>k===i?constrain({...c,...patch}):c))}
  function add(point){
    if(!writable || cards.length>=100)return;
    select(cards.length);change([...cards,constrain({...defaults,...point,text:"New card"})]);setMenu(null);setPlacing(false);
  }
  function context(e,i){
    if(!writable)return;
    e.evt.preventDefault();e.cancelBubble=true;
    if(i!==null)select(i);
    setMenu({i,point:e.target.getStage().getPointerPosition(),left:Math.max(0,Math.min(e.evt.clientX,innerWidth-220)),top:Math.max(0,Math.min(e.evt.clientY,innerHeight-310))});
  }
  function place(e){
    if(placing && writable){edit(sel,e.target.getStage().getPointerPosition());setPlacing(false)}
  }
  async function save(){
    setBusy(true);setMenu(null);
    try {const result=await api("/notes/"+note.note_id,{revision,cards},"PUT");setRevision(result.revision);setStatus("Saved");await onSaved()}
    catch(e){setStatus(e.message)}finally{setBusy(false)}
  }
  function controls(){
    return <><label>Shape <select value={card.shape} onChange={e=>edit(sel,{shape:e.target.value})}>{shapes.map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Width <input type="range" min="100" max="600" value={card.width} onChange={e=>edit(sel,{width:+e.target.value})}/></label>
      <label>Height <input type="range" min="72" max="400" value={card.height} onChange={e=>edit(sel,{height:+e.target.value})}/></label>
      <button onClick={()=>{setPlacing(true);setMenu(null)}}>Move to point…</button></>
  }
  return <><div className="row"><span>{note.editable ? "Can edit" : "View only · Ask the world owner for editor access."}</span>{note.editable&&<>
    <button disabled={!writable||cards.length>=100} onClick={()=>add({x:viewport.current.scrollLeft+32,y:viewport.current.scrollTop+32})}>+ Add card</button>
    <button className="primary" disabled={!writable} onClick={save}>Save board</button></>}
    <span role="status">{placing?"Click the destination on the board. Escape cancels.":status}</span></div>
    <div className="board" ref={viewport} onScroll={()=>setMenu(null)}>
      <Stage width={WIDTH} height={HEIGHT} onContextMenu={e=>context(e,null)} onClick={place} onTap={place}><Layer>
        {cards.map((c,i)=>{
          const paint={fill:"#f1dfbd",stroke:i===sel?"#cd9760":"#705539",strokeWidth:3};
          const inset=c.shape==="oval"?0.15:0;
          return <Group key={i} x={c.x} y={c.y} draggable={writable&&!placing}
            onClick={()=>{if(!placing) select(i)}} onTap={()=>{if(!placing)select(i)}} onContextMenu={e=>context(e,i)}
            onDragStart={()=>select(i)} onDragEnd={e=>{const bounded=constrain({...c,...e.target.position()});e.target.position({x:bounded.x,y:bounded.y});edit(i,bounded)}}>
            {c.shape==="oval"?<Ellipse x={c.width/2} y={c.height/2} radiusX={c.width/2} radiusY={c.height/2} {...paint}/>:<Rect width={c.width} height={c.height} cornerRadius={c.shape==="rounded"?20:0} {...paint}/>}
            <Text x={c.width*inset} y={c.height*inset} width={c.width*(1-2*inset)} height={c.height*(1-2*inset)} padding={12} text={c.text} fontFamily="Georgia" fontSize={19} fill="#342334"/>
          </Group>
        })}
      </Layer></Stage></div>
    {card&&<>{writable&&<div className="row card-controls">{controls()}</div>}<label>Card text<textarea className="editor" readOnly={!writable} maxLength={4000} value={card.text} onChange={e=>edit(sel,{text:e.target.value})}/></label></>}
    {menu&&writable&&<aside className="board-menu" ref={popup} style={{left:menu.left,top:menu.top}} aria-label="Board actions">
      <button disabled={cards.length>=100} onClick={()=>add(menu.point)}>Add card here</button>
      {menu.i!==null&&controls()}<button onClick={()=>setMenu(null)}>Close</button></aside>}
  </>;
}
