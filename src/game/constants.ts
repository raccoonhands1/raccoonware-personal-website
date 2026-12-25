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
export const THRUST_ACCEL = 40.0; // u/s^2 (Newtonian; default for ship.applyThrust)
export const START_ORBIT_ALT = 1.6; // spawn orbit radius as a multiple of the first planet's size

// Floaty rotation — the vessel carries angular momentum so it feels weighty:
// WASDQE add spin, and it coasts to a stop rather than snapping.
export const TURN_ACCEL = 2.2; // rad/s^2 added while a rotation key is held
export const TURN_DAMP = 1.3; // per-second bleed of spin when you let go (low = floaty)
export const TURN_MAX = 1.5; // rad/s cap on rotation rate

// Arcade throttle flight (physics/arcadeFlight.ts) --------------------------
// KSP-style throttle/turbo over a "point and go" base:
//  - Shift accelerates up to the resting max; keep holding at the cap to engage
//    TURBO and push to the turbo max.
//  - Ctrl brakes. Letting go coasts (speed retained), only bleeding any turbo
//    overspeed back down to the resting max.
//  - Under thrust, momentum swings toward the nose; coasting just drifts.
export const ARCADE_MAX_CRUISE = 150.0; // resting top speed (no turbo)
export const ARCADE_MAX_TURBO = 250.0; // top speed while turbo (Shift held at the cap)
export const ARCADE_ACCEL = 80.0; // u/s^2 while accelerating (Shift)
export const ARCADE_BRAKE = 100.0; // u/s^2 while braking (Ctrl)
export const ARCADE_DECEL = 60.0; // u/s^2 bleed of turbo overspeed back to cruise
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

// Approach scaling (Engine.updatePlanetScales) -----------------------------
// Planets read small far away and swell to a FIXED near-field enlargement as
// you approach — fixed (not distance-tied) so that perspective keeps growing
// them the closer you get, which is what makes them loom and feel planet-sized.
// Purely visual (physics always uses cfg.size). The clearance clamp only kicks
// in as an anti-clip safety right at the surface.
export const PLANET_SCALE_MIN = 0.5; // visual scale when far away (depth cue)
export const PLANET_SCALE_NEAR = 1.5; // fixed enlargement once you're near
export const PLANET_SCALE_RANGE = 2.0; // full enlargement within this multiple of the SOI
export const PLANET_SCALE_CLEARANCE = 28; // anti-clip: keep the surface this far below the ship
export const PLANET_SCALE_LERP = 4.0; // easing of the scale change (per second)

// Boundary spring ("too far from the sun") ----------------------------------
// Kept tight around the planet ring (radius 3000) so you stay near the action in
// the stabilized 2.5D flight instead of drifting off into empty space.
export const BOUNDARY_R = 8000;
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
export const LAUNCH_CLIMB_CAP = 22.0; // max outward climb speed (u/s) — governs the ascent pace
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

// Surface / landing (game/surface/*) ----------------------------------------
// A separate spherical world you fly around after pressing L while orbiting.
// Its own scene keeps the ship in good-precision coordinates; the sky + fog
// horizon sell the planet scale. Press L again (or climb past the ceiling) to
// take off back to orbit.
export const SURFACE_RADIUS = 50000; // planet sphere radius in the surface scene
export const SURFACE_GRAVITY = 24; // u/s^2 pull toward the planet centre
export const SURFACE_THRUST = 90; // u/s^2 thrust along the nose
export const SURFACE_DRAG = 0.7; // per-second velocity damping (atmospheric feel)
export const SURFACE_MAX_SPEED = 220; // u/s cap on the surface
export const SURFACE_SPAWN_ALT = 140; // hover height the ship arrives at
export const SURFACE_CLEARANCE = 8; // how far the ship stays above the ground
export const SURFACE_CEILING = 4200; // climb above this to auto-return to orbit
export const SURFACE_FOG_NEAR = 1200; // horizon haze start
export const SURFACE_FOG_FAR = 14000; // horizon haze full

// Orbit detection -----------------------------------------------------------
export const ORBIT_DWELL = 1.2; // seconds bound inside a SOI before it counts

// Starfield -----------------------------------------------------------------
export const STAR_COUNT = 3000;
export const STAR_FIELD_RADIUS = 90000;

// Camera --------------------------------------------------------------------
export const CAM_DISTANCE = 34; // chase distance behind the ship
export const CAM_HEIGHT = 11; // chase height above the ship
export const CAM_LERP = 4.0; // camera position smoothing (per second)
export const CAM_UP_LERP = 4.5; // camera roll (up-vector) smoothing — lower = more lag
export const CAM_LOOK_LEAD = 16; // look-ahead distance in front of the ship

// Speed-reactive field of view: widens toward BASE+BOOST at top speed for a
// warp/"going fast" rush; eases back as you slow.
export const CAM_BASE_FOV = 60; // resting field of view (deg)
export const CAM_FOV_BOOST = 42; // extra FOV added at full speed (deg)
export const CAM_FOV_LERP = 3.0; // FOV easing (per second)

// Bloom (post-processing) ----------------------------------------------------
// A selective bloom over the space scene: only HDR-bright pixels (the black
// hole's accretion disk + photon ring, the sun) exceed the threshold and glow.
// This is what gives the black hole dgreenheck's luminous look.
export const BLOOM_STRENGTH = 0.9; // glow intensity
export const BLOOM_RADIUS = 0.4; // glow spread
export const BLOOM_THRESHOLD = 0.85; // brightness above which pixels bloom

// Super boost / hyperspace jump ---------------------------------------------
// Hold turbo (Shift at the cap) for SUPER_CHARGE_TIME seconds to charge, then
// press Space to engage — but ONLY in deep space (clear of every planet's SOI).
// Speed jumps to the super max and steering is drastically limited (committed
// to a near-straight run). Approaching any planet cancels it.
export const SUPER_CHARGE_TIME = 5.0; // seconds of continuous turbo to charge
export const SUPER_MAX_SPEED = 800.0; // top speed during super boost
export const SUPER_ACCEL = 300.0; // u/s^2 ramp into super-boost speed
export const SUPER_DECEL = 350.0; // u/s^2 bleed back to cruise after the boost ends
export const SUPER_STEER = 0.12; // steering authority multiplier while boosting
export const DEEP_SPACE_MARGIN = 1.5; // super boost needs to be this * SOI clear of any planet
