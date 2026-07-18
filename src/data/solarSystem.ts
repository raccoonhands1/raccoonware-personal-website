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
    size: 100,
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

// ---- Planets: ordered inner -> outer by orbitRadius -------------------------

// Sizing rule for huge worlds with heavy, dominant gravity wells: mass ≈ 200 *
// size and soi ≈ 6 * size (big capture zones). The orbit-capture assist makes
// settling into orbit nearly automatic once you coast inside a SOI. Orbit
// speeds are kept low so planets drift slowly and stay easy to catch.
export const planets: PlanetConfig[] = [
    {
        id: "education",
        name: "Education",
        color: 0x6ec6ff,
        size: 30,
        mass: 6000,
        soi: 180,
        orbitRadius: 600,
        orbitSpeed: 0.0009,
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
        size: 34,
        mass: 6800,
        soi: 204,
        orbitRadius: 1150,
        orbitSpeed: 0.0006,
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
        size: 38,
        mass: 7600,
        soi: 228,
        orbitRadius: 1750,
        orbitSpeed: 0.00045,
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
        size: 42,
        mass: 8400,
        soi: 252,
        orbitRadius: 2450,
        orbitSpeed: 0.00032,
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
        size: 42,
        mass: 8400,
        soi: 252,
        orbitRadius: 3200,
        orbitSpeed: 0.00025,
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
        size: 46,
        mass: 9200,
        soi: 276,
        orbitRadius: 4050,
        orbitSpeed: 0.0002,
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
        size: 38,
        mass: 7600,
        soi: 228,
        orbitRadius: 4950,
        orbitSpeed: 0.00016,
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
        size: 52,
        mass: 10400,
        soi: 312,
        orbitRadius: 5900,
        orbitSpeed: 0.00013,
        orbitPhase: 4.7,
        payload: {
            kicker: "HONORS",
            heading: "Achievements",
            sections: [{ style: "bullets", items: resume.achievements }],
        },
    },
];
