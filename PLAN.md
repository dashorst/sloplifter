# Helicopter rescue game implementation plan

Build a side-scrolling rescue game with Three.js and original low-poly scenery. A storm has cut off a coastal settlement. Fly from a harbor pad to stranded residents, avoid tanks and aircraft, and navigate sea caves to reach the last group. Use 3D models with movement constrained to a vertical plane so players can judge clearances.

## 1. Prove browser support first

- Set up Vite, TypeScript, Three.js, Vitest and a lockfile. Provide npm scripts for dev, test, build and preview. Use relative asset paths for static hosting.
- Render a helicopter, landing pad and cave opening using WebGLRenderer and an orthographic camera. Check WebGL 2 availability before starting and show a useful error if unavailable. See the [Three.js renderer requirements](https://threejs.org/docs/pages/WebGLRenderer.html).
- Start audio from a Start button. Resize the viewport on rotation, cap pixel ratio at 2 and pause on lost focus. Clear pressed controls and reset elapsed time on resume.
- **Pass when** the production build loads from a static server in Safari on macOS and iPhone, Chrome and Firefox. Confirm audio starts after a tap and rotation preserves the flight area.

## 2. Make one rescue playable

- Keep simulation in src/game, independent of Three.js. Run fixed 1/60-second updates with a capped catch-up loop. Keep rendering in src/render and map keyboard and touch events to the same actions in src/input.
- Implement horizontal acceleration, lift, drag, descent and a forgiving hover. Use arrow keys or WASD and a touch stick. Add camera look-ahead and clamp scrolling to level bounds.
- Place one house and a home pad. Land gently near the house for automatic boarding, then return to unload. Display seats, delivered count and direction home. Allow restart after a crash.
- **Pass when** a player can complete a round with either input method. Test that hard landings cause a crash and each passenger counts exactly once, only after delivery.

## 3. Add hazards and caves

- Define terrain, landing zones, houses, patrol paths and objectives as typed level data in src/levels. Derive solid terrain meshes and collision boundaries from the same geometry.
- Add tanks with visible aiming cues and aircraft with predictable passes. Start with evasion as the defense. Tune each hazard separately before combining them.
- Build a second mission through a sea cave. Keep foreground rocks clear of the flight plane, light the exit and give the helicopter room to turn back. Test ceiling, floor and rotor clearance at maximum speed.
- **Pass when** both missions are completable without damage, crashes restore a consistent mission state and a full cabin leaves remaining residents available for a later trip.

## 4. Polish and release

- Add original rotor and warning sounds, a mute control, pause, mission results and replay. Use instancing for repeated scenery and scale back shadows and render resolution on slower devices.
- Automate simulation tests and browser smoke tests in Chromium, Firefox and WebKit. Verify separately in real Safari on macOS and iOS, including touch, sound, backgrounding and resuming.
- **Release when** a full playthrough passes on each target, with a proposed frame-rate goal of 60 fps on desktop and at least 30 fps on the tested phone. Record versions, devices and results in README.md alongside controls and build instructions.

The first delivery is stages 1 and 2. Validate flight feel and Safari performance before building the remaining missions.
