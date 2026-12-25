# Super Nintendo

Build a web app called "Procedural 3D Theme World Generator: Super Nintendo World Edition". Its product quality, interaction design and visual polish should match the Procedural City Generator in OpenAI's official Showcase.

## Tasks and requirements

### 1. Research before designing
- Research OpenAI's Procedural City Generator online: full-screen 3D viewport, floating editor panel on the right, dropdown settings, icon-style view switchers, a dedicated lighting section, and the feel of a game-engine editor.
- Research Universal's Super Nintendo World (the Osaka version and the Epic Universe version in Orlando), including the Donkey Kong Country area: the multi-level bowl layout, the entry sequence and the interactive play.
- If you cannot go online, design from your own knowledge and flag unverified details.

### 2. Spatial and visual identity
Make the park a 3D side-scrolling game level you can walk into:
- **Enclosed bowl terrain:** high walls and stacked hills hide the outside world, with at least three height levels linked by stairs, platforms and walkways.
- **Entrance:** a giant green pipe and an ascending escalator that ends on a high viewpoint overlooking everything.
- **Key landmarks:** a bright kingdom castle on one side, a dark rocky villain fortress with red glow opposite, and a tall green domed peak in the distance.
- **Jungle expansion:** tropical plants, timber treehouses, a golden temple, a broken mine-cart track with a running cart, reached through a jungle passage.
- **Moving elements:** floating blocks, spinning coins, lifting platforms, back-and-forth mechanisms, a winding race track with original karts.
- **Style:** saturated primary colors, rounded volumes, outlines or toon shading; clear blue sky by day, and at night a pink-lit castle, red-glowing fortress and warm orange jungle lighting.

### 3. Procedural generation and real-time interaction
- Use Three.js / WebGL. Generate all geometry, materials, textures and animation in code, with no external models or online textures. Use instancing for repeated elements.
- Floating control panel, every change applied live:
  - Terrain: map size, level count, height difference, hill roundness
  - Level design: block density, coin count, number of moving platforms, mechanism speed
  - Zones: kingdom-to-jungle area ratio, water-to-greenery ratio
  - Theme: sunny kingdom / lava fortress / jungle sunset / retro pixel
  - Light: time of day, exposure, ambient fill, sun power and height
  - Camera: overhead, orbit, 2.5D side view, third-person follow, mine-cart view
  - Random seed and one-click regenerate
- **Gameplay:** an original little character walks and jumps with the keyboard (plus touch buttons); hitting blocks releases coins; a HUD shows the count; three mini challenges award three keys that unlock the fortress gate and closing fireworks. Every regenerated level must still be completable.
- The camera must not snap back after manual control, and the scene must fill the viewport.

### 4. Self-verification and iteration
Start a local server and actually play it in a browser: the page renders, the console has no errors, landmarks and zones are present, the character does not clip through geometry or fall off the map, the three-key flow can be completed, every parameter responds live, the same seed reproduces the same result, target 45+ FPS. Fix problems yourself, with at most 2–3 iteration rounds.

## Execution constraints and delivery
Decide the tech stack and project structure yourself. Do not stop to ask questions or wait for confirmation. Finish with a short report: design decisions, implemented features, gameplay and parameters, issues found in self-testing and remaining limitations, and how to run and access the app locally.