# Aether Sling: Rift Sanctuary

An anime-chibi portrait slingshot action RPG: pull back, bounce, and unleash explosive ally bump-combos across 5 elemental realms, multi-phase dragon bosses, the Soulbound Spire, and your Sanctuary fishing pier.

## Play

**https://nuerem.github.io/Aether-sling/**

The site is rebuilt and deployed to GitHub Pages by [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) on every push to `main`.

## Development

```bash
pnpm install
pnpm dev        # local dev server on http://localhost:3000
pnpm run lint   # TypeScript type-check
pnpm test       # unit tests (rules, cards, RNG odds, animation timelines)
pnpm run build  # production build into dist/
```

The production build uses a relative Vite `base` (`./`) and resolves runtime
asset URLs through `assetUrl()` in `src/assets/manifest.ts`, so `dist/` works
from any sub-path (like `/Aether-sling/` on GitHub Pages) as well as from the
domain root.
