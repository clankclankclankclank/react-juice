<p align="center"><a href="https://reactjuice.dev"><img src="public/og.jpg" alt="React components in motion, over a ribbon of light" width="100%"></a></p>

# React Juice

114 animated React components that take on your theme, and a portfolio template to start from. Copy the code or install it with one command. It's yours after that.

[Browse the components](https://reactjuice.dev/components) or [read the install guide](https://reactjuice.dev/installation).

## Install one

You need React 19 and a project set up with [shadcn](https://ui.shadcn.com/docs/installation).

```sh
npx shadcn@latest add https://reactjuice.dev/r/spectral-fold.json
```

Straight from this repository works too:

```sh
npx shadcn@latest add clankclankclankclank/react-juice/spectral-fold
```

```tsx
import SpectralFold from '@/components/juice/spectral-fold';

<SpectralFold style={{ height: 480 }}>
  <h1>Your headline</h1>
</SpectralFold>
```

Colors and corners come from your shadcn variables (`--primary`, `--card`, `--radius` and so on). Every component has fallbacks, so nothing breaks without them.

## Good to know

- No animation library. Components use React, CSS, canvas or WebGL, plus up to three small helpers that install with them.
- Anything that moves stops when it leaves the screen, and settles when someone asks for reduced motion.
- Most components are a few kilobytes. The size is on each component's page.

## Playhead, the free template

A portfolio that plays like a film on an editing timeline. [Try it](https://reactjuice.dev/templates/playhead), then add it:

```sh
npx shadcn@latest add https://reactjuice.dev/r/playhead.json
```

Render `<Playhead />` as a page and put your own work in `components/playhead/data.ts`.

## Run the site

```sh
npm install
npm run dev     # http://127.0.0.1:5191
npm run check   # registry, demos and filters
```

[CONTRIBUTING.md](CONTRIBUTING.md) explains how to add a component.

## License

[MIT](LICENSE). Use it in anything, including paid and client work.

React Juice is independent and not affiliated with React or Meta. More templates are in [React Juice Pro](https://pro.reactjuice.dev).
