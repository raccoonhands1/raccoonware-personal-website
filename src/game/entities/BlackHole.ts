// A raymarched Schwarzschild black hole you can fly your ship around.
//
// The technique is ported from dgreenheck/webgpu-black-hole (a WebGPU/TSL
// full-screen raymarcher) into a plain WebGL GLSL shader so it drops into this
// project's existing WebGLRenderer instead of forcing a renderer migration.
//
// Unlike a full-screen backdrop, this is a LOCALIZED in-world object: the shader
// runs on a bounding sphere placed at the hole's world position, marches photon
// paths through curved spacetime in the hole's local frame, and outputs
// TRANSPARENT wherever a ray escapes without hitting the disk or horizon — so
// the existing starfield, planets, and your ship composite around it and it
// reads as a real thing in space that you can circle. Purely visual (no
// gravity), so the hand-tuned orbital physics are untouched.
//
// Per pixel it: cuts the black event-horizon shadow, bends background light
// around it (gravitational lensing), renders a temperature-ramped accretion
// disk with swirling turbulence and relativistic Doppler beaming (the side
// rotating toward you is brighter), and lights the photon ring at the photon
// sphere. Because it only draws over the bounding sphere's screen footprint, it
// costs nothing when far and scales with the `steps` dial when you're close.

import * as THREE from "three";
import type { BlackHoleConfig } from "@/data/solarSystem";

const VERT = /* glsl */ `
    varying vec3 vWorldPos;
    void main() {
        vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const FRAG = /* glsl */ `
    precision highp float;
    varying vec3 vWorldPos;

    uniform vec3 uCamPos;      // camera position, world space
    uniform vec3 uCenter;      // black hole centre, world space
    uniform mat3 uToLocal;     // world -> disk-local rotation (tilts the disk)
    uniform float uTime;
    uniform float uRs;         // event-horizon radius, world units
    uniform float uDiskInner;  // world units
    uniform float uDiskOuter;  // world units
    uniform float uBound;      // raymarch volume radius, world units
    uniform float uLensing;
    uniform float uDoppler;
    uniform float uRotSpeed;
    uniform float uSteps;
    uniform float uTempFalloff;
    uniform float uTurbScale;
    uniform float uTurbSharp;
    uniform float uBrightness;
    uniform vec3 uRingColor;

    #define MAX_STEPS 160

    // --- value noise / fbm ---------------------------------------------------
    float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float noise(vec3 x) {
        vec3 i = floor(x), f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                       mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                       mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
    float fbm(vec3 p) {
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.02; a *= 0.5; }
        return s;
    }

    // Blackbody-ish temperature ramp: x=1 hottest (blue-white) -> 0 coolest (red).
    vec3 blackbodyRamp(float x) {
        x = clamp(x, 0.0, 1.0);
        vec3 red = vec3(0.85, 0.09, 0.02);
        vec3 orange = vec3(1.0, 0.52, 0.16);
        vec3 white = vec3(1.0, 0.96, 0.90);
        vec3 blue = vec3(0.75, 0.82, 1.0);
        if (x < 0.33) return mix(red, orange, x / 0.33);
        if (x < 0.66) return mix(orange, white, (x - 0.33) / 0.33);
        return mix(white, blue, (x - 0.66) / 0.34);
    }

    // Accretion-disk shading at a local hit point (disk lies in local XZ, y=0).
    // rN is radius in Schwarzschild-radius units. Follows dgreenheck's model:
    // blackbody temperature profile, D^3 Doppler beaming, sharp Keplerian FBM.
    vec3 diskColor(vec3 hit, float rN, vec3 rd, out float a) {
        float rIn = uDiskInner / uRs;
        float rOut = uDiskOuter / uRs;
        float t = clamp((rN - rIn) / (rOut - rIn), 0.0, 1.0);
        float ang = atan(hit.z, hit.x);

        // Temperature profile T(r) ~ (rIn/r)^falloff: hot inner, cooling outward.
        vec3 col = blackbodyRamp(pow(rIn / rN, uTempFalloff));

        // Relativistic Doppler beaming: D = 1/(1 - beta*cos), brightness ~ D^3.
        // Keplerian orbital speed (faster inner). The side sweeping toward the
        // viewer blazes and blueshifts; the receding side dims and reddens.
        float rotSign = sign(uRotSpeed);
        vec3 velDir = vec3(-sin(ang) * rotSign, 0.0, cos(ang) * rotSign);
        float beta = (1.0 / sqrt(max(rN / rIn, 1e-3))) * 0.3;
        float D = 1.0 / (1.0 - beta * dot(velDir, rd));
        col *= clamp(pow(D, 3.0 * uDoppler), 0.1, 6.0);

        // Keplerian differential rotation (omega ~ r^-1.5) + anisotropic FBM,
        // sharpened into wispy filaments.
        float ra = ang + uTime * uRotSpeed / pow(max(rN, 0.3), 1.5);
        float turb = fbm(vec3(rN * uTurbScale, cos(ra) / 0.75, sin(ra) / 0.75));
        turb = pow(clamp(turb, 0.0, 1.0), uTurbSharp);

        float edge = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.82, 1.0, t));
        a = clamp(turb * edge, 0.0, 1.0);
        return col * uBrightness; // HDR (>1) so the bloom pass can pick it up
    }

    void main() {
        // Ray in the hole's local (tilted) frame, in Schwarzschild-radius units.
        vec3 ro = uToLocal * (uCamPos - uCenter) / uRs;
        vec3 rd = normalize(uToLocal * (vWorldPos - uCamPos));
        float boundN = uBound / uRs;

        vec3 p = ro;
        vec3 dir = rd;

        vec3 accum = vec3(0.0);   // front-to-back accumulated disk light
        float transmit = 1.0;     // remaining transparency
        bool horizon = false;
        float minR = 1e9;

        for (int i = 0; i < MAX_STEPS; i++) {
            if (float(i) >= uSteps) break;

            float r = length(p);
            minR = min(minR, r);

            if (r < 1.0) { horizon = true; break; }               // event horizon
            if (r > boundN + 1.5 && dot(p, dir) > 0.0) break;      // escaped outward

            // Adaptive step: fine near the hole, coarse far away.
            float step = clamp(0.14 * r, 0.045, 0.5);

            // Schwarzschild null-geodesic bending (standard weak-field form):
            // photons curve toward the mass ~ -1.5 h^2 x / r^5.
            vec3 h = cross(p, dir);
            vec3 accel = -1.5 * uLensing * dot(h, h) * p / pow(dot(p, p), 2.5);

            vec3 pPrev = p;
            dir = normalize(dir + accel * step);
            p += dir * step;

            // Disk crossing: sign change of local y between steps.
            if (pPrev.y * p.y < 0.0 && transmit > 0.01) {
                float f = pPrev.y / (pPrev.y - p.y);
                vec3 hit = mix(pPrev, p, f);
                float rN = length(hit.xz);
                if (rN * uRs > uDiskInner && rN * uRs < uDiskOuter) {
                    float a;
                    vec3 c = diskColor(hit, rN, dir, a);
                    accum += transmit * a * c;      // additive-emissive, occluded by what's in front
                    transmit *= (1.0 - a);
                }
            }
        }

        vec3 col = accum;

        // Photon ring: rays that graze the photon sphere (~1.5 rs) pile up into a
        // bright rim around the shadow.
        if (!horizon) {
            float ring = smoothstep(1.9, 1.5, minR) * smoothstep(1.02, 1.35, minR);
            col += uRingColor * ring * transmit * 1.2;
        }

        // Opacity: the shadow is solid black; disk/ring contribute their coverage;
        // everywhere else stays transparent so the scene shows through.
        float alpha = horizon ? 1.0 : clamp((1.0 - transmit) + max(max(col.r, col.g), col.b), 0.0, 1.0);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
    }
`;

export class BlackHole {
    readonly group = new THREE.Group();
    readonly position = new THREE.Vector3();

    private readonly mat: THREE.ShaderMaterial;
    private time = 0;

    constructor(cfg: BlackHoleConfig) {
        this.position.fromArray(cfg.position);
        this.group.position.copy(this.position);

        // World -> disk-local rotation, so the disk face is tilted (its normal is
        // cfg.tiltNormal). Photon marching happens in this frame.
        const normal = new THREE.Vector3().fromArray(cfg.tiltNormal).normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
        const toLocal = new THREE.Matrix3()
            .setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q))
            .transpose(); // rotation inverse = transpose (world -> local)

        this.mat = new THREE.ShaderMaterial({
            uniforms: {
                uCamPos: { value: new THREE.Vector3() },
                uCenter: { value: this.position.clone() },
                uToLocal: { value: toLocal },
                uTime: { value: 0 },
                uRs: { value: cfg.radius },
                uDiskInner: { value: cfg.radius * cfg.diskInner },
                uDiskOuter: { value: cfg.radius * cfg.diskOuter },
                uBound: { value: cfg.radius * cfg.bounding },
                uLensing: { value: cfg.lensing },
                uDoppler: { value: cfg.dopplerStrength },
                uRotSpeed: { value: cfg.rotationSpeed },
                uSteps: { value: cfg.steps },
                uTempFalloff: { value: cfg.tempFalloff },
                uTurbScale: { value: cfg.turbScale },
                uTurbSharp: { value: cfg.turbSharpness },
                uBrightness: { value: cfg.diskBrightness },
                uRingColor: { value: new THREE.Color(0xffe4b0) },
            },
            vertexShader: VERT,
            fragmentShader: FRAG,
            transparent: true,
            depthWrite: false,
            side: THREE.BackSide, // draw the far shell so it works from outside AND inside
        });

        // Bounding volume the raymarch runs over: cheap when small on screen.
        const bound = new THREE.Mesh(
            new THREE.SphereGeometry(cfg.radius * cfg.bounding, 32, 16),
            this.mat
        );
        bound.frustumCulled = false;
        bound.renderOrder = 2; // resolve after the opaque scene
        this.group.add(bound);
    }

    /** Advance turbulence/rotation and feed the camera position to the shader. */
    update(dt: number, camera: THREE.Camera) {
        this.time += dt;
        this.mat.uniforms.uTime.value = this.time;
        this.mat.uniforms.uCamPos.value.copy(camera.position);
    }
}
