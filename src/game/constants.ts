// Tuned fake-physics constants. All units are invented ("world units", u).
// These are the dials to turn when tuning feel — none of this is real physics.
//
// Model summary:
//  - No continuous central (sun) gravity: open space is drift-in-a-straight-line
//    so navigating between planets is easy and approachable.
//  - Each planet has a strong local gravity well active inside its (large)
//    sphere of influence. Approach a planet and you're visibly pulled in and can
//    settle into orbit.
//  - Fly too far from the sun and a spring force gently pulls you back.

// Simulation ----------------------------------------------------------------
export const FIXED_DT = 1 / 120; // physics step (s); render is decoupled
export const MAX_SUBSTEPS = 8; // clamp catch-up steps after a slow frame

// Spacecraft ----------------------------------------------------------------
export const THRUST_ACCEL = 16.0; // u/s^2 (Newtonian; used by the guided launch)
export const TURN_RATE = 1.6; // rad/s pitch/yaw/roll from WASDQE
export const START_RADIUS = 320; // ship spawns this far from the sun

// Arcade flight (physics/arcadeFlight.ts) -----------------------------------
// No Man's Sky-style "point and go", but redirection is THRUST-driven:
//  - Turning alone doesn't change your path — you keep drifting (space inertia).
//  - Thrust reorients your momentum: while Shift is held, velocity is pulled
//    hard toward the nose so the new thrust direction dominates the old one.
// Speed is otherwise retained (no drag). Ctrl brakes.
export const ARCADE_ACCEL = 24.0; // u/s^2 speed gain while Shift held
export const ARCADE_BRAKE = 30.0; // u/s^2 speed loss while Ctrl held
export const ARCADE_MAX_SPEED = 70.0; // u/s speed cap
export const ARCADE_REDIRECT = 5.0; // how hard thrust swings momentum to the nose (per s)

// Planet gravity (inside SOI only) ------------------------------------------
// accel toward planet = PLANET_G * planet.mass / dist^2
// Masses in solarSystem.ts are ~200 * size — huge worlds with heavy, dominant
// wells. The orbit-capture assist below does most of the "make orbiting easy"
// work, so gravity strength is mostly for feel.
export const PLANET_G = 1.0;

// Orbit-capture assist (physics/orbitAssist.ts) -----------------------------
// Active only while coasting inside a SOI: damps approach speed and eases you
// into a circular orbit so capturing is nearly automatic. Raise for even easier
// (snappier) capture; lower for a looser, more manual feel.
export const RADIAL_DAMP = 2.2; // per-second decay of radial (approach) speed
export const TANGENTIAL_EASE = 1.1; // per-second easing toward circular speed

// Boundary spring ("too far from the sun") ----------------------------------
export const BOUNDARY_R = 25000; // beyond the outermost planet's SOI
export const BOUNDARY_K = 0.02; // inward accel per unit past BOUNDARY_R (u/s^2 per u)

// Guided launch (systems/LaunchGuide.ts) ------------------------------------
// The intro: ship starts on the first planet's surface, only Shift works, and a
// scripted gravity-turn ascent carries it into orbit in ~30s of held thrust.
// A climb-speed governor caps the ascent rate so the ~30s pacing is stable
// regardless of gravity/thrust; a throttle taper near the top lets the assist
// round the trajectory into a clean circular orbit.
export const LAUNCH_THRUST = 40.0; // u/s^2 available during the guided ascent
export const LAUNCH_TARGET_ALT = 1.6; // target orbit radius as a multiple of planet size
export const LAUNCH_TURN_EXP = 2.0; // gravity-turn curve (higher = stays vertical longer)
export const LAUNCH_CLIMB_CAP = 6.5; // max outward climb speed (u/s) — governs ~30s pace
export const LAUNCH_TAPER_START = 0.85; // ascent progress where throttle starts backing off
// Launch camera zooms in and FOLLOWS the ship (absolute units behind it), so the
// takeoff reads as a close, fast climb rather than a wide planet shot.
export const LAUNCH_CAM_DIST = 34.0; // 2D side-cam distance behind the ship (units)
export const LAUNCH_CAM_LERP = 4.0; // launch camera smoothing (per second)

// Planet-shrink illusion: during the launch, the pad planet visually scales
// down as the ship climbs (on top of natural perspective) to exaggerate how far
// you've travelled, then eases back to full size once you're flying.
export const LAUNCH_SHRINK_FLOOR = 0.4; // smallest visual scale at the top of the climb
export const LAUNCH_RESTORE_LERP = 1.2; // how fast the planet returns to full size in flight

// Orbit detection -----------------------------------------------------------
export const ORBIT_DWELL = 1.2; // seconds bound inside a SOI before it counts

// Starfield -----------------------------------------------------------------
export const STAR_COUNT = 3000;
export const STAR_FIELD_RADIUS = 48000;

// Camera --------------------------------------------------------------------
export const CAM_DISTANCE = 34; // chase distance behind the ship
export const CAM_HEIGHT = 11; // chase height above the ship
export const CAM_LERP = 4.0; // camera position smoothing (per second)
export const CAM_LOOK_LEAD = 16; // look-ahead distance in front of the ship

// Speed-reactive field of view: widens toward BASE+BOOST at top speed for a
// warp/"going fast" rush; eases back as you slow.
export const CAM_BASE_FOV = 60; // resting field of view (deg)
export const CAM_FOV_BOOST = 42; // extra FOV added at full speed (deg)
export const CAM_FOV_LERP = 3.0; // FOV easing (per second)
