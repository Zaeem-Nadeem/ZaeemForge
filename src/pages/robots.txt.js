import { site } from '../site.js';

// Search engines and AI assistants may read everything. The names are listed so nobody has to guess.
const welcome = ['*', 'Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'Claude-SearchBot', 'Claude-User', 'ClaudeBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'LinkedInBot'];

export const GET = () => new Response(`${welcome.map((b) => `User-agent: ${b}`).join('\n')}\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
