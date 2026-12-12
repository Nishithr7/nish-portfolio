# nish.design.space

Source for [nishdesign.space](https://nishdesign.space), Nish's portfolio: a three.js universe where each galaxy (Work, Play, About) holds projects as planets, with a case-study page for each.

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # production build into dist/
```

## Where things live

- `src/data/galaxies.ts` – galaxies and their projects (titles, blurbs, case studies)
- `src/data/td-projects.ts` – the TouchDesigner projects carried over from the previous site
- `src/pages/` – the case-study page
- `src/scene/` – the three.js universe
- `public/` – images, covers, demos and the `.htaccess` redirects for old links

## Deploy

`npm run build`, then upload the contents of `dist/` to `public_html` on Hostinger.
