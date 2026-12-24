# Portfolio

Nathan Jimenez's personal site. Built with [Astro](https://astro.build) as a static site.

## Run it

Needs Node 22.23.4 or newer.

```bash
npm install
npm run dev          # local preview
npm run build        # writes the site to dist/
npm run check-links  # checks every link and file in dist/
```

## Where things are

- `src/pages/index.astro` is the home page.
- `src/pages/projects/` has one file per project.
- `src/layouts/Page.astro` holds the shared page setup and fonts.
- `public/assets/` has shared models, images and videos. Each project's own files are in `public/projects/`.
- `resume/robotics-ml.html` is the source of `public/resume.pdf`, and `resume/software.html` of `public/resume-software.pdf`. Print them to PDF from Chrome.

All links are relative, so the site works at any address.

## Credits

- UR7e model: see `public/assets/ur7e-LICENSE.txt`.
- three.js: see `public/assets/three/LICENSE`.
- Brain surface: the fsaverage average cortex from FreeSurfer.

`public/projects/00` to `04` send old CS 180 links to https://nathanjim17.github.io/cs180/.

## Publish

Build, run the link check, then push the contents of `dist/` plus an empty `.nojekyll` file to the `gh-pages` branch.
