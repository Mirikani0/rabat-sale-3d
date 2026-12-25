# Rabat–Salé 3D

**Live demo:** [https://mirikani0.github.io/rabat-sale-3d/](https://mirikani0.github.io/rabat-sale-3d/)

An interactive, stylized 3D diorama of **Rabat** and **Salé** across the Bouregreg river mouth, built with **Three.js r188** and **Vite**. All textures are generated procedurally via `CanvasTexture` with zero external asset downloads.

## Highlights

- **8 clickable landmarks:**
  - Kasbah of the Udayas
  - Hassan Tower
  - Grand Théâtre de Rabat
  - Mausoleum of Mohammed V
  - Hassan II Bridge
  - Salé Médina
  - Marina Bouregreg
  - Mohammed VI Tower
- **Dynamic lighting:** Switch between **Morning**, **Golden**, and **Twilight** presets (with glowing windows and bridge lamps after dark).
- **Ambient motion:** Animated Rabat–Salé tram across the bridge, floukas on the Bouregreg, cars, and circling gulls.
- **Fully procedural & offline:** Every surface uses runtime `CanvasTexture` assets — no CDN dependencies or external downloads required.

## Setup (Offline-Friendly)

```powershell
npm install ; npm run dev
```

Open the local Vite URL printed in the terminal. To produce a production bundle in `dist/`:

```powershell
npm run build
```

## Controls

- **Orbit / pan / zoom:** Mouse drag / right-drag / scroll wheel (touch pinch/drag supported).
- **Camera presets:** **Hero**, **Kasbah**, **Hassan Tower**, **Salé Marina**, **Top Down**.
- **Lighting toggles:** **Morning**, **Golden**, **Twilight**.
- **Pause / Play:** `⏸` / `▶` button pauses or resumes scene motion.
- **Inspect landmarks:** Click any landmark to open its info card and fly to it; click empty space, click `×`, or press **`Esc`** to close.
