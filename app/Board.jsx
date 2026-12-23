import React, { useState } from "react";
import { Stage, Layer, Group, Rect, Text } from "react-konva";
import { api } from "./auth";
export default function Board({ note, onSaved }) {
  const [cards, setCards] = useState(
    () =>
      note.json_file?.cards ??
      (note.json_file?.elements ?? []).map((e) => ({
        text: e.initialText ?? e.text ?? "",
        x: Math.max(0, Math.min(1000, Math.round(e.left * 12) || 0)),
        y: Math.max(0, Math.min(800, Math.round(e.top * 12) || 0)),
      })),
  );
  const [sel, select] = useState(0),
    [revision, setRevision] = useState(note.revision),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  function change(next) {
    setCards(next);
    setStatus("Unsaved changes");
  }
  function edit(i, patch) {
    change(cards.map((c, k) => (k === i ? { ...c, ...patch } : c)));
  }
  async function save() {
    setBusy(true);
    try {
      const result = await api(
        "/notes/" + note.note_id,
        { revision, cards },
        "PUT",
      );
      setRevision(result.revision);
      setStatus("Saved");
      await onSaved();
    } catch (e) {
      setStatus(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="row">
        {note.editable && (
          <>
            <button
              disabled={busy || cards.length >= 100}
              onClick={() => {
                select(cards.length);
                change([
                  ...cards,
                  {
                    text: "New card",
                    x: 32 + (cards.length % 4) * 40,
                    y: 32 + (cards.length % 6) * 40,
                  },
                ]);
              }}
            >
              + Add card
            </button>
            <button className="primary" disabled={busy} onClick={save}>
              Save board
            </button>
          </>
        )}
        <span role="status">{status}</span>
      </div>
      <div className="board">
        <Stage width={1240} height={940}>
          <Layer>
            {cards.map((c, i) => (
              <Group
                key={i}
                x={c.x}
                y={c.y}
                draggable={note.editable && !busy}
                onClick={() => select(i)}
                onTap={() => select(i)}
                onDragEnd={(e) =>
                  edit(i, {
                    x: Math.min(1000, Math.max(0, Math.round(e.target.x()))),
                    y: Math.min(800, Math.max(0, Math.round(e.target.y()))),
                  })
                }
              >
                <Rect
                  width={218}
                  height={126}
                  fill="#f1dfbd"
                  stroke={i === sel ? "#cd9760" : "#705539"}
                  strokeWidth={3}
                />
                <Text
                  padding={15}
                  width={218}
                  height={126}
                  text={c.text}
                  fontFamily="Georgia"
                  fontSize={19}
                  fill="#342334"
                />
              </Group>
            ))}
          </Layer>
        </Stage>
      </div>
      {cards.length > 0 && (
        <label>
          Card text
          <textarea
            className="editor"
            disabled={busy}
            readOnly={!note.editable}
            value={cards[sel]?.text ?? ""}
            maxLength={4000}
            onChange={(e) => edit(sel, { text: e.target.value })}
          />
        </label>
      )}
    </>
  );
}
