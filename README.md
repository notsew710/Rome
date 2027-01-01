# Rome Reborn — Colosseum 80 AD

An interactive first-person 3D reconstruction of the Flavian Amphitheatre (the Colosseum) and its
surrounding Roman city at its opening in 80 AD, built with Three.js and WebGL.

## Run it

Open `index.html` in a modern browser with an internet connection (Three.js is loaded from jsDelivr).
If your browser blocks module loading from a local file, serve the folder:

- `python -m http.server 8000`
- Open `http://localhost:8000`

## Controls

- Click **Enter the Colosseum** to start.
- Desktop: mouse to look around (click-and-drag look also works if pointer lock is blocked),
  W / A / S / D or arrow keys to move, Shift to walk faster, Esc to return to the title screen.
- Touch devices: left stick to move, swipe on the scene to look, two-finger swipe to look while
  pinching, pinch with two fingers to zoom, **EXIT** to return to the title screen.

## What is in the scene

- **The Colosseum exterior:** curved travertine facade with 80 bays, three arcade storeys
  (Tuscan, Ionic and Corinthian half-columns, arches, keystones and entablatures), the attic with
  pilasters, windows and bronze shields, the top cornice and corbels, and 80 velarium masts.
  Statues stand in the upper arcades, painted SPQR banners hang from the cornices, and bronze
  statues on marble pedestals flank the four axial gates. The south gate carries a marble
  inscription plaque.
- **Inside the bowl:** the podium wall with marble parapet and painted frieze, the podium
  walkway, stepped seating in three zones (marble, travertine and wooden top tiers) with
  walkways between them and radial aisles, arena stairs up to the podium, the top portico
  with columns and a tiled roof, and the imperial pulvinar with purple canopy, banners and a
  gilded throne.
- **Arena and hypogeum:** sand arena floor, four grand gate portals, and an open viewing cutaway
  with a wooden barrier where the underground hypogeum can be seen below (parallel service
  corridors, chamber walls, wooden hoists and cages, lit by warm lamps).
- **Velarium:** a striped linen awning rigged from the masts covers the south-west half of the
  cavea, with a scalloped valance and rope rigging.
- **The city:** travertine plaza and cobbled ring around the amphitheatre, four avenues lined
  with Roman apartment blocks (insulae) with shops, awnings, shutters and balconies, market
  stalls, umbrella pines and cypresses, the gilded Colossus of Nero, a grand peripteral temple,
  two aqueduct arcades, the terraced Palatine Hill with its palace, and a hazy distant skyline.
- **People:** about 3,900 seated spectators on the tiers, citizens strolling and walking along
  the avenues, shoppers at the stalls, and guards at the gates.
- **Lighting and atmosphere:** late-afternoon sun with soft shadows, physically based materials
  (albedo, normal and roughness maps generated at load), environment reflections, hemisphere and
  bounce fill light, a procedural sky with clouds and sun disc, warm haze and floating dust
  motes in the sunlight.

## Navigation and collision

The player walks at eye height (about 1.7 m) with smooth acceleration and a light head bob.
Collision keeps the player on walkable ground: you can enter through any of the four axial gates,
walk the tunnels, stand in the arena, climb the stairs to the podium and up the seating tiers to
the top gallery, and roam the plaza, avenues, temple forecourt and the Court of the Colossus.
Building blocks, stalls, trees, statues, the pulvinar, the hypogeum barrier and the hill all block
movement. The inner edge of the podium and the top gallery have parapet limits.

## Project layout

- `index.html` — page shell, UI and styles; loads `js/main.js` as an ES module with an import map.
- `js/main.js` — renderer, sky shader, sun and shadows, environment map, dust, world assembly, loop.
- `js/layout.js` — shared plan of the amphitheatre (ellipses, levels, seating profile, stairs,
  gates) and the ground-height function used by both the geometry and the player.
- `js/texcore.js`, `js/mats-stone.js`, `js/mats-misc.js`, `js/decals.js`, `js/materials.js` —
  procedural PBR textures and materials, banners, plaque and environment map.
- `js/build.js` — geometry helpers (merging, elliptical strips, moldings, arch panels, statues).
- `js/colosseum*.js` — facade, bays/columns/attic, decor, cavea/arena, tunnels/hypogeum,
  portico/pulvinar/velarium and the orchestrator.
- `js/city*.js` — paving, avenues, insulae, stalls, trees, temple, aqueduct, hill, Colossus.
- `js/people.js` — instanced seated spectators, walking citizens and static groups.
- `js/player.js` — desktop and touch controls, collision, ground following, debug helpers.

## Notes and limits

- Everything is procedural: geometry is built in code and textures are generated on the canvas at
  load. It is an interpretive reconstruction, not a photogrammetry scan, and some details are
  simplified for real-time rendering on a wide range of devices.
- The first load takes a few seconds while textures and merged geometry are built; later frames
  are cached. The scene is around 0.9 million triangles in about 80 draw calls, with the crowd
  drawn with instancing and the sun shadow map rendered once (the sun and buildings are static).
- Adding `?debug` to the URL exposes `window.__rome` with helper functions (`go`, `walk`, `state`,
  `info`) used for testing.
- Historical note: the arena floor is shown complete except for one viewing cutaway so that the
  hypogeum can be seen; at the actual opening in 80 AD the arena was covered with sand for the games.
