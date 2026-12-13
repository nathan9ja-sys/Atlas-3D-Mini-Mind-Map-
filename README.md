# Atlas 3D — Accessible 3D Mind Map

An interactive, accessible 3D mind map built with **Three.js** and vanilla ES modules (`index.html`, `styles.css`, `data.js`, `app.js`, `scenery.js`) — zero build step required.

## Highlights
- **3D Visual Correlation:** Levitating idea nodes encoded by color and 3D shape (Sphere, Diamond, Cube, Tetrahedron) linked by animated pure-emission light beams with relationship labels (*Grounds*, *Reinforces*, *In Tension With*, *Expresses*).
- **Center Character & Stage:** An articulated martial-arts gi character wandering inside a `12.6 × 12.6` glowing square platform with live tethered beams following him as he moves.
- **Full Accessibility:** Synchronized ARIA outline tree, relationship-traversal Inspector, `aria-live="polite"` announcements, keyboard navigation, **2D Correlation** fallback view (`V`), **Reduced Motion** (`M`), and **High Contrast** mode.
- **Live BC Sky & Valley Scenery:** Solar elevation synced to British Columbia (`America/Vancouver`) time (with a HUD phase preview toggle), animated waterfall & river, swaying 3D grass, dense BC pines/deciduous trees, point-to-point recurring steam train, and subtle sky movements.
- **Custom Blender `.glb` Integration & Workshop Domain:** Click `House.glb` on the ridge to enter the custom Blender interior (`AntiHome.glb`) and edit/break down ideas or double-click any floating idea to edit and spawn sub-sections.

## Run Locally
ES module imports require an HTTP server (do not open `index.html` via `file://`):

```sh
python3 -m http.server 4174
```

Then open **http://localhost:4174**.

## Host on GitHub Pages
1. Push this repository to GitHub on branch `main`.
2. Open **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment**, choose **Deploy from a branch**, select **`main`** and **`/ (root)`**, and click **Save**.

## Keyboard Shortcuts
- `↑` / `↓` — Step through visible nodes
- `←` / `→` — Jump between connected neighbors
- `Enter` — Focus camera on selected node
- `+` / `-` — Zoom camera in / out
- `R` — Reset camera view
- `V` — Toggle 3D Graph / 2D Correlation view
- `M` — Toggle Reduced Motion
- `/` — Focus search box
- `?` — Open shortcuts modal
- **Double-click** any idea — Edit title/text and break it down into orbiting sub-sections
