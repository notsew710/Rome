# Rome Reborn — Colosseum 80 AD

A browser-based first-person prototype of the Colosseum at its opening in 80 AD.

## Run it
Open `index.html` in a modern browser with an internet connection. The 3D engine (Three.js) is loaded from jsDelivr.

If your browser blocks module loading from a local file, serve the folder:
- `python -m http.server 8000`
- Open `http://localhost:8000`

## Controls
- Click **Enter the Colosseum**
- Mouse: look around
- W / A / S / D: move
- Esc: exit first-person mode

## Prototype notes
This is a first playable visual prototype built from procedural geometry, not a historically exact or fully detailed 3D scan. The architecture is an interpretive reconstruction intended to establish the visual direction and interaction. Next production steps: replace block geometry with a researched, detailed Colosseum model; add collision/navigation meshes, accessible tour stops, historical annotations, soundscape, and Quest/WebXR support.
