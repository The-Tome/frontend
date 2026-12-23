import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { auth, api } from "./auth";
import Board from "./Board";
import "../design/folio.css";
import "./style.css";

function App() {
  const [user, setUser] = useState(undefined),
    [profile, setProfile] = useState(null),
    [rows, setRows] = useState([]),
    [invites, setInvites] = useState([]),
    [world, W] = useState(null),
    [note, N] = useState(null),
    [panel, P] = useState(""),
    [error, E] = useState(""),
    [reg, R] = useState(false),
    [members, setMembers] = useState([]);
  const refresh = async () => {
    const [library, inbox] = await Promise.all([
      api("/library"),
      api("/inbox"),
    ]);
    setRows(library);
    setInvites(inbox);
  };
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        setProfile(null);
        W(null);
        N(null);
        P("");
        setRows([]);
        setInvites([]);
        if (u)
          api("/me")
            .then(setProfile)
            .catch((e) => E(e.message));
      }),
    [],
  );
  useEffect(() => {
    if (!profile?.username) return;
    const load = () => refresh().catch((e) => E(e.message));
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [profile]);
  async function run(fn) {
    E("");
    try {
      await fn();
    } catch (e) {
      E(e.message);
    }
  }
  const w = rows.find((r) => r.world_id === world),
    n = rows.find((r) => r.note_id === note && note !== null);
  function form(fn, children) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          run(() => fn(data));
        }}
      >
        {children}
      </form>
    );
  }
  const username = (
    <input
      name="username"
      placeholder="Username"
      aria-label="Username"
      required
      pattern="[a-z0-9_]{3,24}"
      title="3–24 lowercase letters, numbers or underscores"
    />
  );
  async function claim(name) {
    await api("/profile", { username: name });
    setProfile(await api("/me"));
  }
  return (
    <>
      <header>
        The Tome{" "}
        {profile?.username && (
          <button
            aria-label={"Notifications, " + invites.length + " pending"}
            onClick={() => P(panel === "inbox" ? "" : "inbox")}
          >
            🔔 {invites.length}
          </button>
        )}
        {user && <button onClick={() => signOut(auth)}>Sign out</button>}
      </header>
      <main>
        {error && <aside role="alert">{error}</aside>}
        {user === undefined ? (
          "Loading…"
        ) : !user ? (
          <>
            <h1>{reg ? "Join the archive" : "Enter the archive"}</h1>
            {form(
              async (d) => {
                if (reg) {
                  await createUserWithEmailAndPassword(
                    auth,
                    d.email,
                    d.password,
                  );
                  await claim(d.username);
                } else
                  await signInWithEmailAndPassword(auth, d.email, d.password);
              },
              <>
                {reg && username}
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="Email"
                  aria-label="Email"
                />
                <input
                  name="password"
                  type="password"
                  required
                  placeholder="Password"
                  aria-label="Password"
                />
                <button className="primary">
                  {reg ? "Create account" : "Sign in"}
                </button>
              </>,
            )}
            <div className="row">
              <button onClick={() => R(!reg)}>
                {reg ? "Use existing account" : "Register"}
              </button>
              <button
                onClick={() =>
                  run(() => signInWithPopup(auth, new GoogleAuthProvider()))
                }
              >
                Continue with Google
              </button>
            </div>
          </>
        ) : !profile?.username ? (
          <>
            <h1>Choose your username</h1>
            {form(
              (d) => claim(d.username),
              <>
                {username}
                <button>Claim username</button>
              </>,
            )}
          </>
        ) : (
          <>
            {panel === "inbox" && (
              <aside>
                <strong>Invitations</strong>
                {!invites.length && <p>No pending invitations.</p>}
                {invites.map((i) => (
                  <div key={i.id}>
                    <p>
                      @{i.username} invited you to {i.title} as {i.role}.
                    </p>
                    {["Accept", "Decline"].map((s, k) => (
                      <button
                        key={s}
                        onClick={() =>
                          run(async () => {
                            await api("/invite/" + i.id + "/respond", {
                              accept: !k,
                            });
                            await refresh();
                          })
                        }
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                ))}
              </aside>
            )}
            {w && (
              <button
                onClick={() => {
                  if (n) N(null);
                  else W(null);
                  P("");
                }}
              >
                ← {n ? w.world_name : "World library"}
              </button>
            )}
            <h1>{n?.note_name ?? w?.world_name ?? "Your worlds"}</h1>
            <div className="row">
              {!n && (!w || w.world_edit) && (
                <button className="primary" onClick={() => P("new")}>
                  + New {w ? "note" : "world"}
                </button>
              )}
              {w?.owner && (
                <button
                  onClick={() =>
                    run(async () => {
                      setMembers(
                        await api(
                          "/participants/" +
                            (n ? "note" : "world") +
                            "/" +
                            (note ?? world),
                        ),
                      );
                      P("share");
                    })
                  }
                >
                  Share {n ? "note" : "world"}
                </button>
              )}
            </div>
            {panel === "new" &&
              form(
                async (d) => {
                  await api(w ? "/notes" : "/worlds", {
                    title: d.title,
                    world,
                  });
                  P("");
                  await refresh();
                },
                <>
                  <input
                    name="title"
                    aria-label="Title"
                    placeholder="Title"
                    required
                    maxLength={120}
                  />
                  <button>Create</button>
                </>,
              )}
            {panel === "share" &&
              members.map((m) => (
                <p key={m.id}>
                  @{m.username} · {m.role} ·{" "}
                  {m.accepted ? "Participant" : "Invited"}{" "}
                  <button
                    onClick={() =>
                      run(async () => {
                        await api("/participants/" + m.id, undefined, "DELETE");
                        setMembers(members.filter((x) => x.id !== m.id));
                      })
                    }
                  >
                    Remove
                  </button>
                </p>
              ))}
            {panel === "share" &&
              form(
                async (d) => {
                  await api("/invite", {
                    kind: n ? "note" : "world",
                    id: note ?? world,
                    to: d.username,
                    role: d.role,
                  });
                  P("sent");
                },
                <>
                  {username}
                  <select name="role" aria-label="Permission">
                    <option value="viewer">Can view</option>
                    <option value="editor">Can edit</option>
                  </select>
                  <button>Invite</button>
                </>,
              )}
            {panel === "sent" && <p role="status">Invitation sent.</p>}
            {n ? (
              <Board key={n.note_id} note={n} onSaved={refresh} />
            ) : (
              <div className="grid">
                {(w
                  ? rows.filter((r) => r.world_id === world && r.note_id)
                  : Array.from(
                      new Map(rows.map((r) => [r.world_id, r])).values(),
                    )
                ).map((r) => (
                  <button
                    className="cover"
                    key={w ? r.note_id : r.world_id}
                    onClick={() => {
                      if (w) N(r.note_id);
                      else W(r.world_id);
                      P("");
                    }}
                  >
                    {w ? r.note_name : r.world_name}
                    <small>
                      {w
                        ? (r.editable ? "Open board · Can edit" : "Open board · View only")
                        : r.owner
                          ? "Your world"
                          : "Shared with you"}
                    </small>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
