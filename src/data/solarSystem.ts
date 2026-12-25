// The world map. This is the single source of truth for the solar system:
// every celestial body, its physics parameters, and the resume payload the HUD
// reveals when you orbit it. Adding an experience = adding one object to
// `planets`. Nothing in the engine needs to change.

import { resume } from "./resume";

export type SectionStyle = "bullets" | "chips" | "paragraphs";

export interface PayloadSection {
    label?: string;
    style: SectionStyle;
    items: string[];
}

export interface Payload {
    kicker: string; // small overline label, e.g. "PROJECT"
    heading: string; // big title
    sections: PayloadSection[];
    link?: { label: string; url: string };
}

export interface StarConfig {
    id: string;
    name: string;
    color: number;
    size: number; // sphere radius (visual + collision)
    mass: number; // dominant gravity source
    payload: Payload;
}

export interface PlanetConfig {
    id: string;
    name: string;
    color: number;
    size: number; // sphere radius
    mass: number; // gravity strength inside its SOI
    soi: number; // sphere-of-influence radius (gravity handoff + orbit trigger)
    orbitRadius: number; // distance from the sun
    orbitSpeed: number; // rad/s the planet travels around the sun
    orbitPhase: number; // initial angle (rad) so planets don't line up
    payload: Payload;
}

// ---- The Sun: Clayton's identity / the hub of the system --------------------

export const star: StarConfig = {
    id: "sun",
    name: `${resume.contact.name} — ${resume.contact.title}`,
    color: 0xffcc44,
    size: 400,
    mass: 20000,
    payload: {
        kicker: "MISSION CONTROL",
        heading: `${resume.contact.name}`,
        sections: [
            { style: "paragraphs", items: [`${resume.contact.title} · ${resume.contact.location}`] },
            {
                label: "CONTACT",
                style: "bullets",
                items: [resume.contact.email, resume.contact.phone],
            },
        ],
        link: { label: "GitHub", url: resume.social.github },
    },
};

// ---- The black hole: a visitable, fly-around landmark -----------------------

export interface BlackHoleConfig {
    position: [number, number, number]; // world position (reachable, inside the boundary)
    radius: number; // event-horizon (Schwarzschild) radius, world units
    diskInner: number; // accretion disk inner radius, as a multiple of `radius`
    diskOuter: number; // accretion disk outer radius, as a multiple of `radius`
    bounding: number; // raymarch volume radius, as a multiple of `radius`
    tiltNormal: [number, number, number]; // disk spin-axis (its face tilt)
    lensing: number; // light-bending strength (feel dial)
    dopplerStrength: number; // relativistic beaming asymmetry (0..~1.5)
    rotationSpeed: number; // disk swirl / Keplerian rotation speed
    steps: number; // raymarch steps per pixel — quality vs. performance
    tempFalloff: number; // temperature profile exponent (higher = thinner hot inner rim)
    turbScale: number; // turbulence frequency
    turbSharpness: number; // filament sharpness (higher = wispier)
    diskBrightness: number; // HDR disk brightness (feeds the bloom pass)
}

// A raymarched Schwarzschild black hole (technique ported from dgreenheck/
// webgpu-black-hole into a WebGL shader; see entities/BlackHole.ts). It's the
// FINALE of the scroll journey — sits at the far end of the cluster; the ship
// spirals into an orbit around it at the end. Purely visual — no gravity.
export const blackHole: BlackHoleConfig = {
    position: [0, 1800, -10500],
    radius: 900,
    diskInner: 2.6,
    diskOuter: 6.0,
    bounding: 8.0,
    tiltNormal: [0.28, 1.0, 0.16],
    lensing: 1.0,
    dopplerStrength: 1.0,
    rotationSpeed: 0.6,
    steps: 80,
    tempFalloff: 2.2,
    turbScale: 1.8,
    turbSharpness: 3.5,
    diskBrightness: 2.6,
};

// ---- Planets: ordered inner -> outer by orbitRadius -------------------------

// Positions for the scroll-driven CINEMATIC (see engine/Cinematic.ts). Not a
// playable system anymore — orbitSpeed 0, mass/soi unused. Education is a big
// "origin" world near the ship's start; the rest are clustered along the path
// out toward the black-hole finale. orbitRadius/orbitPhase just encode each
// body's fixed XZ position: x = R·cos(phase), z = R·sin(phase).
export const planets: PlanetConfig[] = [
    {
        id: "education",
        name: "Education",
        color: 0x6ec6ff,
        size: 900,
        mass: 3000000,
        soi: 320,
        orbitRadius: 2800,
        orbitSpeed: 0,
        orbitPhase: -1.5708,
        payload: {
            kicker: "ORIGIN",
            heading: "Education",
            sections: [
                { style: "bullets", items: resume.education },
                { label: "RELEVANT COURSES", style: "chips", items: resume.relevantCourses },
            ],
        },
    },
    {
        id: "skills",
        name: "Technical Skills",
        color: 0x9d7bff,
        size: 200,
        mass: 4000000,
        soi: 420,
        orbitRadius: 4741,
        orbitSpeed: 0,
        orbitPhase: -2.052,
        payload: {
            kicker: "TOOLKIT",
            heading: "Technical Skills",
            sections: [{ style: "chips", items: resume.technicalSkills }],
        },
    },
    {
        id: "vibecut",
        name: "VibeCut",
        color: 0xff7b7b,
        size: 200,
        mass: 4000000,
        soi: 420,
        orbitRadius: 5016,
        orbitSpeed: 0,
        orbitPhase: -1.163,
        payload: {
            kicker: "PROJECT",
            heading: resume.experience[0].title,
            sections: [{ style: "paragraphs", items: resume.experience[0].points }],
        },
    },
    {
        id: "neurofocus",
        name: "Neurofocus",
        color: 0x67e8b0,
        size: 210,
        mass: 4200000,
        soi: 440,
        orbitRadius: 6185,
        orbitSpeed: 0,
        orbitPhase: -1.816,
        payload: {
            kicker: "PROJECT · NEUROTECH",
            heading: resume.experience[1].title,
            sections: [{ style: "paragraphs", items: resume.experience[1].points }],
        },
    },
    {
        id: "neuralnurse",
        name: "NeuralNurse",
        color: 0xffd166,
        size: 210,
        mass: 4200000,
        soi: 440,
        orbitRadius: 6648,
        orbitSpeed: 0,
        orbitPhase: -1.297,
        payload: {
            kicker: "PROJECT · HARDWARE",
            heading: resume.experience[2].title,
            sections: [{ style: "paragraphs", items: resume.experience[2].points }],
        },
    },
    {
        id: "catchup",
        name: "Catchup",
        color: 0x4fc3f7,
        size: 220,
        mass: 4400000,
        soi: 460,
        orbitRadius: 7642,
        orbitSpeed: 0,
        orbitPhase: -1.676,
        payload: {
            kicker: "PROJECT · AI",
            heading: resume.experience[3].title,
            sections: [{ style: "paragraphs", items: resume.experience[3].points }],
            link: { label: "trycatchup.vercel.app", url: "https://trycatchup.vercel.app/" },
        },
    },
    {
        id: "leadership",
        name: "Leadership",
        color: 0xff9e57,
        size: 200,
        mass: 4000000,
        soi: 420,
        orbitRadius: 7991,
        orbitSpeed: 0,
        orbitPhase: -1.420,
        payload: {
            kicker: "LEADERSHIP",
            heading: "Shortform Studio",
            sections: [{ style: "paragraphs", items: resume.leadership }],
        },
    },
    {
        id: "achievements",
        name: "Achievements",
        color: 0xf5f0c8,
        size: 240,
        mass: 4800000,
        soi: 500,
        orbitRadius: 8600,
        orbitSpeed: 0,
        orbitPhase: -1.5708,
        payload: {
            kicker: "HONORS",
            heading: "Achievements",
            sections: [{ style: "bullets", items: resume.achievements }],
        },
    },
];
