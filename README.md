# h0tp0cket.github.io

Personal site and working notes.

## Local workflow

```bash
npm install
npm run build
npm run dev   # serves dist/ at http://localhost:4173
```

## Adding a new note

1. Add a Markdown file under `posts/YYYY-MM-DD-your-slug.md` with YAML frontmatter (`title`, `subtitle`, `summary`, `date`, `updated`, `og_image`, `thumb`, `canary`).
2. Run `npm run build` and verify locally.
3. Commit and push to `main`. `.github/workflows/deploy.yml` builds and publishes `dist/` to GitHub Pages automatically.
