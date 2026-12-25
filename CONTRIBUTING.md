# Contributing

Bug fixes and small improvements are welcome. For a new component, open an issue with a sketch or a clip first, so nobody builds something we can't take.

## Add a component

1. Create `src/components/juice/<name>.tsx`. Start it with `'use client';`.
2. Import only from `react`, `react-dom` and the three shared helpers in `src/lib` and `src/hooks`.
3. Use theme variables with fallbacks, such as `var(--primary, #1f5fe0)`.
4. Use `useOnscreenFrame` for anything that moves. It pauses off screen and handles reduced motion.
5. Add an entry to one of the lists in `src/site`, with a demo.
6. Run `node scripts/share.mjs` on a Mac with Chrome. It takes the picture that shared links show. The build stops without it.
7. Run `npm run check`. It fails if a component imports something it can't ship or has no entry.

Send only work you made yourself. Don't port components from other libraries.

## Releases

`npm run registry` puts new components at the front of `src/site/releases.json` as one batch. Commit that file with them. The first batch gets the New label. If you ran it several times for one release, join the batches by hand.
