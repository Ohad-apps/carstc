# A rc car game. Open world and alot of cars. 2d but aa graphics

## Orchestrator plan
{
 "project_type": "game-web",
 "genre_skill": "canvas-simulation",
 "acceptance_tests": [
  "Game loads in browser without errors and renders a playable open world map (min 2000x2000 world units)",
  "Player can select from at least 5 distinct RC car models with different stats (speed, handling, acceleration)",
  "Car physics simulate realistic RC behavior: drift, weight transfer, traction loss, and collision response",
  "Open world contains at least 3 distinct biomes/areas (e.g., asphalt, dirt, grass) with different friction coefficients",
  "Multiple AI cars (min 3) navigate the world simultaneously using basic pathfinding/steering behaviors",
  "Graphics render with anti-aliasing enabled: smooth curves, no jagged edges on car sprites/terrain at 1080p",
  "Camera follows player car smoothly with zoom/pan controls; maintains 60 FPS on desktop Chrome/Firefox"
 ],
 "implementation_order": [
  "Set up project structure: index.html, style.css, app.js with canvas initialization and game loop",
  "Implement core rendering engine: camera system, world-to-screen transform, anti-aliased drawing helpers",
  "Create open world map system: procedural or tiled terrain with multiple surface types and friction values",
  "Build RC car physics engine: rigid body with Ackermann steering, differential, tire slip model, suspension",
  "Implement car entity system: player input handling, car selection UI, stats configuration for 5+ car variants",
  "Add AI car system: steering behaviors (wander, follow, avoid), spawn manager for multiple concurrent cars",
  "Polish graphics: car sprites with rotation caching, terrain textures, particle effects (dust, tire marks), UI/HUD",
  "Optimize and test: spatial partitioning for collision, LOD rendering, performance profiling, cross-browser fixes"
 ],
 "risks": [
  "Realistic RC physics tuning is time-consuming; may need simplified arcade model to hit deadline",
  "Rendering many cars + large world at 60 FPS requires spatial indexing and view frustum culling",
  "Anti-aliased canvas rendering at high DPI can cause performance issues on mobile/integrated GPUs",
  "AI navigation in open world without predefined roads needs robust steering behaviors to avoid stuck states",
  "Asset creation (car sprites, terrain textures) for 'AA graphics' may exceed scope without provided assets"
 ],
 "estimated_requests": 12,
 "rationale": "This is a canvas-simulation game-web project requiring a custom physics engine for RC car handling, open world rendering with multiple surface types, AI car management, and high-quality anti-aliased 2D graphics. The complexity spans physics, rendering optimization, AI, and content systems, justifying 12 model calls across implementation phases."
}

## Spec
{
 "name": "RC Car Open World",
 "goal": "Build a 2D open-world RC car simulation with realistic physics, multiple car models, diverse terrain biomes, AI traffic, and anti-aliased graphics running at 60 FPS in desktop browsers.",
 "core_feature": "Realistic RC car physics (Ackermann steering, tire slip, weight transfer, differential) on a large procedural world with multiple surface friction zones, 5+ selectable car variants, and 3+ concurrent AI cars using steering behaviors.",
 "screens": [
  "Main Menu / Car Selection",
  "Open World Gameplay",
  "Pause / Settings Overlay",
  "Stats / Telemetry HUD"
 ],
 "features": [
  "Procedural open world (2000x2000+ units) with 3+ biomes (asphalt, dirt, grass) each with distinct friction coefficients",
  "5+ RC car models with unique stats: speed, handling, acceleration, weight, drivetrain",
  "Physics engine: rigid body, Ackermann steering, limited-slip differential, Pacejka-style tire slip, suspension spring/damper",
  "Player input: keyboard/gamepad with analog throttle/steering, drift assist toggle",
  "AI car system: 3+ simultaneous agents using wander, separation, alignment, cohesion, and obstacle avoidance",
  "Camera: smooth follow with configurable lag, zoom (mouse wheel), pan (middle drag), world bounds clamping",
  "Anti-aliased rendering: canvas 2D context with imageSmoothingEnabled, high-DPI scaling, sprite rotation caching",
  "Visual polish: terrain texture tiling, tire mark particles, dust/kickup per surface, car sprites with normal-mapped lighting illusion",
  "Spatial partitioning (quadtree) for broad-phase collision and view frustum culling",
  "HUD: speedometer, gear indicator, mini-map, car selector hotkeys, FPS counter"
 ],
 "data": "Procedural terrain seed, car spec JSON (mass, wheelbase, track width, CoG height, power curve, diff lock %, tire curves), biome friction table, AI personality params (aggression, wander radius, max speed), camera config (follow distance, lerp factor, zoom limits).",
 "acceptance_tests": [
  "Game loads in browser without errors and renders a playable open world map (min 2000x2000 world units)",
  "Player can select from at least 5 distinct RC car models with different stats (speed, handling, acceleration)",
  "Car physics simulate realistic RC behavior: drift, weight transfer, traction loss, and collision response",
  "Open world contains at least 3 distinct biomes/areas (e.g., asphalt, dirt, grass) with different friction coefficients",
  "Multiple AI cars (min 3) navigate the world simultaneously using basic pathfinding/steering behaviors",
  "Graphics render with anti-aliasing enabled: smooth curves, no jagged edges on car sprites/terrain at 1080p",
  "Camera follows player car smoothly with zoom/pan controls; maintains 60 FPS on desktop Chrome/Firefox",
  "Tire marks and dust particles appear and fade correctly per surface type during acceleration/braking/cornering",
  "Car selection UI shows live stat bars and persists choice across respawns"
 ],
 "language": "en"
}

## Design
{
 "mockup": "static HTML/CSS mockup screenshot is the target"
}

## Critique
SKIPPED (visual judge/critic unavailable). Not a pass.
