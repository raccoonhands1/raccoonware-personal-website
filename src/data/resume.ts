// Canonical resume data for Clayton Cruse.
// Single source of truth — extracted from the legacy Resume.vue (whose Projects
// tabs were mislabeled and never rendered Catchup). Everything the orbital
// resume shows on a planet or the sun comes from here.

export interface Project {
    title: string;
    points: string[];
}

export interface Contact {
    name: string;
    title: string;
    location: string;
    phone: string;
    email: string;
}

export interface Social {
    linkedin: string;
    github: string;
    instagram: string;
    twitter: string;
}

export interface Resume {
    contact: Contact;
    social: Social;
    education: string[];
    relevantCourses: string[];
    technicalSkills: string[];
    experience: Project[];
    leadership: string[];
    achievements: string[];
    interests: string[];
}

export const resume: Resume = {
    contact: {
        name: "Clayton Cruse",
        title: "Developer",
        location: "Santa Clara, CA 95050",
        phone: "(408) 335 8370",
        email: "cmcruse15@gmail.com",
    },
    social: {
        linkedin: "https://www.linkedin.com/in/clayton-cruse-2b02b823b/",
        github: "https://github.com/raccoonhands1",
        instagram: "https://www.instagram.com/xraccoonhands/",
        twitter: "https://x.com/clayton_cruse",
    },
    education: [
        "Santa Clara High School graduate (4.2 GPA)",
        "Student at De Anza College (3.76 GPA as of transfer date)",
        "Senior at UC Santa Cruz",
    ],
    relevantCourses: [
        "Data Structures and Algorithms",
        "C++ Full Series",
        "x86 Processor Assembly Language",
        "RISC-V Architecture",
        "Machine Learning Basics",
        "Discrete Mathematics",
    ],
    technicalSkills: [
        "C++",
        "Javascript / Typescript",
        "Python",
        "OpenCV",
        "Robotics and Design",
        "Docker",
        "ElectronJS",
        "React, Vue, Svelte",
        "Linux",
    ],
    experience: [
        {
            title: "VibeCut",
            points: [
                "VibeCut is a large-scale project developed with the help of 3 other individuals",
                "Highlighted as a section in De Anza and Foothill newspapers",
            ],
        },
        {
            title: "Neurofocus",
            points: [
                "A neurotech project I developed as a part of a team. I worked on the software part of a hardware-software EEG focus tracker which implemented several ground-breaking signal analysis AI papers. The project isn't packaged yet, but is fully functional. This project is ongoing taken over by students at De Anza College",
                "Highlighted as a section in De Anza and Foothill newspapers",
            ],
        },
        {
            title: "NeuralNurse",
            points: [
                "With a team of 4, I helped develop NeuralNurse, a realtime face and object recognition device that's intended to help patients with dementia recognize faces and give context to who the face is associated with. The hardware includes a head mounted webcam, and rPI with a power supply that slips into the user's pocket. Considering we designed a fully functioning hardware device and software backend in just 9 hours, the project was majorly successful among judges and won 2nd place.",
            ],
        },
        {
            title: "Catchup",
            points: [
                "A platform which allows enterprises to share their research with peers and filter new papers by whichever subjects interest them or affect their startups or companies. Catchup! uses multiple AI agents in its backend to help the user tailor their own experience. https://trycatchup.vercel.app/ Prod is still in development.",
                "Winner of the Groq and MultiOn awards at the Agents that Work 2.0 hackathon at CloudFlare.",
            ],
        },
    ],
    leadership: [
        "Shortform Studio — frontend lead",
        "A video editor for viral shortform content, built entirely in React with the capabilities of modern editors. I designed and built around 80% of the frontend with a team of 3 other individuals",
    ],
    achievements: [
        "Berkeley Skydeck Pad 13 batch 20 alumnus",
        "1st place award winner at Korea Investments & ESI hackathon (Pocket_dev) in SF",
        "2nd place award winner at Berkeley Hackathon (NeuralNurse)",
        "Hardware track hackathon award winner at SF Hacks 2024 (CleanMars)",
        "Hackathon award winner at CloudFlare Hacks (Catchup)",
        "Neurotech project highlight and sponsor at Foothill and De Anza College",
        "UCSC UC Launch pitch competition winner",
        "Professor's Personal Recommendation : Data Structures and Algorithms",
    ],
    interests: [
        "medical technology and consumer medical products",
        "mathematics",
        "art",
    ],
};
