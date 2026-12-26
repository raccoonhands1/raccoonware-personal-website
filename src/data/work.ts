// Selected projects. Every fact comes from resume.ts; nothing is invented.
export interface WorkProject {
  title: string
  line: string
  specs: [string, string][]
  stamp: [string, string]   // [big, small]
  status: string
  href?: string
  cat?: boolean             // the landing's box pile puts the cat in this one
}

export const WORK: WorkProject[] = [
  {
    title: 'NeuralNurse',
    line: 'Real-time face recognition you wear, so a patient with dementia knows who they are looking at.',
    specs: [['CREW', '4'], ['BUILT IN', '9 HRS'], ['HARDWARE', 'HEAD CAM + RASPBERRY PI']],
    stamp: ['2ND PLACE', 'BERKELEY HACKATHON'],
    status: 'DEMOED',
    cat: true,
  },
  {
    title: 'Catchup',
    line: 'A research feed for companies. AI agents filter new papers down to the ones that affect you.',
    specs: [['BACKEND', 'MULTI-AGENT'], ['PROD', 'IN DEVELOPMENT']],
    stamp: ['GROQ + MULTION', 'AGENTS THAT WORK 2.0'],
    status: 'IN TRANSIT',
    href: 'https://trycatchup.vercel.app/',
  },
  {
    title: 'Neurofocus',
    line: 'An EEG focus tracker. I built the software side, implementing signal-analysis research papers.',
    specs: [['TYPE', 'HARDWARE + SOFTWARE'], ['NOW', 'RUN BY DE ANZA STUDENTS']],
    stamp: ['IN THE PRESS', 'DE ANZA + FOOTHILL'],
    status: 'HANDED OFF',
  },
  {
    title: 'VibeCut',
    line: 'A large-scale build, made with three other engineers.',
    specs: [['CREW', '4']],
    stamp: ['IN THE PRESS', 'DE ANZA + FOOTHILL'],
    status: 'SHIPPED',
  },
]
