# zaeem nadeem, portfolio

The source of my portfolio site: one white wall of square 3D pins that turns into my face, a phone call, a book, a network and any word you type.

- **The wall** is raw WebGL2 in `src/shaders.js` and `src/wall.js`. There's no 3D library and no model file. Three passes work out how far each pin stands out, how the light falls, and the pins themselves.
- **The scenes** (what the wall shows and from where) are in `src/scenes.js`.
- **The pages** are static [Astro](https://astro.build), so every word is in the HTML before any script runs.
- **Facts** used on more than one page are in `src/site.js`.

## Run it

```bash
npm install
npm run dev
```

Set in [Host Grotesk](https://fonts.google.com/specimen/Host+Grotesk) (OFL).
