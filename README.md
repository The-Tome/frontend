# The Tome
A React and Vite worldbuilding notebook with Konva boards. On Node 22, run npm ci and then:
```sh
VITE_AUTH_EMULATOR=true npm run dev
```
Open http://localhost:3100 with the API listening on port 3001. For a seeded demo, sign in as vesper@tome.test with Folio-vesper-2026!. The backend README covers database and emulator setup. Omit VITE_AUTH_EMULATOR for real Firebase sign-in.

Open a world to create notes. Select a board card to edit its text, drag to reposition, then save. Owners can share worlds or notes by username. Recipients accept from the bell. The library and inbox refresh every 15 seconds. Reload a board to see another writer's latest saved changes.

Run npm run build for dist/. Production hosting must route /api/* to the Express service with the /api prefix removed. The design folder contains the original interactive wireframes.
