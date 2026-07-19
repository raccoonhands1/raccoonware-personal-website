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
    size: 1000,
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
// webgpu-black-hole into a WebGL shader; see entities/BlackHole.ts). It lives
// ABOVE the ecliptic and inside the boundary spring (55000), so you can fly your
// ship out to it and circle it in one seamless view. Purely visual — no gravity,
// so the tuned orbital physics are untouched.
export const blackHole: BlackHoleConfig = {
    position: [0, 6000, 9000],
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

// Colossal worlds. Rule: mass ≈ 200 * size, soi ≈ 2.5 * size (a well big enough
// to orbit in but small enough that orbits stay separated at this scale). The
// orbit-capture assist makes settling into orbit nearly automatic once you
// coast inside a SOI. Orbit speeds are low so planets drift slowly.
export const planets: PlanetConfig[] = [
    {
        id: "education",
        name: "Education",
        color: 0x6ec6ff,
        size: 300,
        mass: 6000000,
        soi: 1500,
        orbitRadius: 6000,
        orbitSpeed: 0.0005,
        orbitPhase: 0.3,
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
        size: 340,
        mass: 6800000,
        soi: 1700,
        orbitRadius: 11200,
        orbitSpeed: 0.000268,
        orbitPhase: 2.1,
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
        size: 380,
        mass: 7600000,
        soi: 1900,
        orbitRadius: 16400,
        orbitSpeed: 0.000183,
        orbitPhase: 4.0,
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
        size: 420,
        mass: 8400000,
        soi: 2100,
        orbitRadius: 22000,
        orbitSpeed: 0.000136,
        orbitPhase: 1.2,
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
        size: 420,
        mass: 8400000,
        soi: 2100,
        orbitRadius: 28000,
        orbitSpeed: 0.000107,
        orbitPhase: 5.4,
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
        size: 460,
        mass: 9200000,
        soi: 2300,
        orbitRadius: 34000,
        orbitSpeed: 0.0000882,
        orbitPhase: 3.1,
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
        size: 380,
        mass: 7600000,
        soi: 1900,
        orbitRadius: 40000,
        orbitSpeed: 0.000075,
        orbitPhase: 0.9,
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
        size: 520,
        mass: 10400000,
        soi: 2600,
        orbitRadius: 46000,
        orbitSpeed: 0.0000652,
        orbitPhase: 4.7,
        payload: {
            kicker: "HONORS",
            heading: "Achievements",
            sections: [{ style: "bullets", items: resume.achievements }],
        },
    },
];
