import React, { useRef } from "react";

const corners = [
  ["top-left", -1, -1, "↖"], ["top-right", 1, -1, "↗"],
  ["bottom-left", -1, 1, "↙"], ["bottom-right", 1, 1, "↘"],
];
const limit = (value, min, max) => Math.min(max, Math.max(min, Math.round(value)));

export default function ResizeHandles({ card, boardWidth, boardHeight, onResize }) {
  const gesture = useRef(null);
  function start(event) {
    if (event.button !== 0 || gesture.current) return;
    const button = event.currentTarget;
    const bounds = button.parentElement.getBoundingClientRect();
    gesture.current = { id: event.pointerId, card, x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    button.setPointerCapture(event.pointerId);
  }
  function move(event, hx, hy) {
    const initial = gesture.current;
    if (initial?.id !== event.pointerId) return;
    const bounds = event.currentTarget.parentElement.getBoundingClientRect();
    const dx = event.clientX - bounds.left - initial.x;
    const dy = event.clientY - bounds.top - initial.y;
    const c = initial.card;
    const right = c.x + c.width, bottom = c.y + c.height;
    const width = limit(c.width + hx * dx, 100, Math.min(600, hx < 0 ? right : boardWidth - c.x));
    const height = limit(c.height + hy * dy, 72, Math.min(400, hy < 0 ? bottom : boardHeight - c.y));
    onResize({ width, height, x: hx < 0 ? right - width : c.x, y: hy < 0 ? bottom - height : c.y });
  }
  return corners.map(([name, hx, hy, arrow]) => (
    <span key={name} aria-hidden="true" title={`Drag to resize from ${name}`} className="resize-handle"
      style={{ left: card.x + (hx > 0 ? card.width : 0), top: card.y + (hy > 0 ? card.height : 0), cursor: hx === hy ? "nwse-resize" : "nesw-resize" }}
      onPointerDown={start} onPointerMove={event => move(event, hx, hy)}
      onLostPointerCapture={event => { if (gesture.current?.id === event.pointerId) gesture.current = null; }}>
      {arrow}
    </span>
  ));
}
