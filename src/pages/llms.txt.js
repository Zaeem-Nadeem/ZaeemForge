import { site, work, bio } from '../site.js';

export const GET = () =>
  new Response(`# ${site.name}

> ${bio}

Open to remote roles in AI and full stack engineering. Time zone UTC+5.

## Work

${work.map((w) => `- [${w.name}](${site.url}/work/${w.slug}): ${w.description}`).join('\n')}

## More

- [AI voice agents](${site.url}/ai-voice-agents): how he builds phone agents, and what he has built
- [About](${site.url}/about): work history, studies, certifications and tools

## Contact

- Email: ${site.email}
- [LinkedIn](${site.linkedin})
- [GitHub](${site.github})
`);
