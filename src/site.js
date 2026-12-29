// Everything about Zaeem that appears on more than one page lives here.
export const site = {
  url: 'https://zaeemforge-chi.vercel.app',
  name: 'Zaeem Nadeem',
  email: 'zaeemnadeem2020@gmail.com',
  linkedin: 'https://www.linkedin.com/in/zaeem-nadeem/',
  github: 'https://github.com/Zaeem-Nadeem',
  // Employer name. While it is null the site only says "Chatley.ai".
  // Put the company name here and it appears on /about and in the structured data.
  employer: null,
  // Path to a CV in /public (a version without the phone number). While null, no download is offered.
  cv: null,
  updated: '2026-12-29',
};

// `scene` is what the wall shows, `word` is what it spells when you point at the project.
export const work = [
  {
    slug: 'fitviz', name: 'FitViz', scene: 'glasses', word: 'FITVIZ', paint: 'cobalt',
    title: 'FitViz: try on glasses with your webcam',
    line: 'Try on glasses with your webcam.',
    description: 'How FitViz places glasses on a live face: 468 points from MediaPipe FaceMesh, three that matter, and Three.js in the browser. A project by a team of three.',
  },
  {
    slug: 'chatley-ai', name: 'Chatley.ai', scene: 'voice', word: 'CALL', paint: 'vermilion',
    title: 'Chatley.ai: AI agents that answer the phone',
    line: 'AI agents that answer the phone.',
    description: 'What Zaeem Nadeem builds on Chatley.ai: phone agents that look up Jobber and Zendesk during a call, white-label tenants, call summaries and safe releases.',
  },
  {
    slug: 'handbook-generator', name: 'Handbook generator', scene: 'book', word: 'BOOK', paint: 'yellow',
    title: 'Handbook generator: PDFs in, a 20,000 word handbook out',
    line: 'Your PDFs go in. A long handbook comes out.',
    description: 'A RAG app that turns PDFs into a handbook of 14 to 20 chapters. How it keeps one thread across 20,000 words without sending the whole book to the model each time.',
  },
  {
    slug: 'azure-networks', name: 'Breaking networks', scene: 'net', word: 'AZURE', paint: 'green',
    title: 'Six broken Azure networks to fix (AZ-104 practice)',
    line: 'Six Azure networks, all broken. Find the fault.',
    description: 'AZ-104 practice: broken peering, NSGs, private endpoints, hub and spoke, route tables and IP forwarding. Read the symptom, guess the fault, open the answer.',
  },
];

export const pages = ['/', '/work', ...work.map((w) => `/work/${w.slug}`), '/ai-voice-agents', '/about'];

export const bio =
  'Zaeem Nadeem is an AI engineer and full stack developer from Khanewal, Pakistan. He builds AI voice agents and RAG systems with Node.js, TypeScript and React, and works on Chatley.ai, a platform for AI phone agents. He holds the Microsoft Azure Administrator (AZ-104) certification and a BS in Software Engineering from NFC IET Multan.';

const abs = (path) => new URL(path, site.url).href;
export const personId = abs('/#zaeem');

export const person = {
  '@type': 'Person',
  '@id': personId,
  name: site.name,
  url: abs('/'),
  image: abs('/zaeem-nadeem.jpg'),
  jobTitle: 'AI Engineer and Full Stack Developer',
  description: bio,
  email: `mailto:${site.email}`,
  sameAs: [site.linkedin, site.github],
  address: { '@type': 'PostalAddress', addressLocality: 'Khanewal', addressRegion: 'Punjab', addressCountry: 'PK' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'NFC Institute of Engineering and Technology, Multan' },
  ...(site.employer && { worksFor: { '@type': 'Organization', name: site.employer } }),
  hasCredential: [
    ['Microsoft Certified: Azure Administrator Associate (AZ-104)', 'Microsoft'],
    ['Microsoft Certified: Azure Fundamentals (AZ-900)', 'Microsoft'],
    ['Redis Associate Cloud Operator', 'Redis'],
  ].map(([name, by]) => ({ '@type': 'EducationalOccupationalCredential', name, credentialCategory: 'certification', recognizedBy: { '@type': 'Organization', name: by } })),
  knowsAbout: ['AI voice agents', 'Retrieval-augmented generation', 'LLM tool calling', 'Node.js', 'TypeScript', 'React', 'Next.js', 'MongoDB', 'PostgreSQL', 'Microsoft Azure', 'Azure networking'],
  knowsLanguage: ['en', 'ur'],
};

export const crumbs = (...list) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'], ...list].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
});
