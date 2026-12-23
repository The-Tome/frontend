# The Tome · proposed experience

Open [the interactive wireframes](./index.html) in a browser. The prototype starts at the library with a sample world. Changes last for the current page session. The assistant uses a scripted suggestion.

```mermaid
flowchart TD
  A[Sign in or return] --> B[World library]
  B -->|Create and name a world| C[Empty world]
  B -->|Open existing world| D[World notebook]
  C -->|Create first note| E[Note board]
  D -->|Open or create note| E
  E -->|Edit text or arrange cards| E
  E -->|Ask for inspiration| F[Review AI suggestion]
  F -->|Add as editable card| E
  F -->|Discard| E
  E -->|Back to world| D
  D -->|Switch worlds| B
```

## Screen wireframes

| Screen | Header | Main area | Primary action |
| --- | --- | --- | --- |
| Library | The Tome / Worlds | World covers with note counts | New world |
| World notebook | Worlds / World name | Note index, or first-note invitation | New note |
| Board | World / Note title | Editable cards on a spatial board | Add card |
| Assistant review | Board stays visible | Draft inspired by the current note | Add to board or discard |

The world is the unit of navigation. A note is a board so a writer can keep a character, location, and unresolved question side by side. AI drafts stay separate until accepted. The prototype assumes a signed-in writer. Production would need authentication, durable saves, and a model integration.
