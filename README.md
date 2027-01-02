<div align="center">
  <br />
  <a href="https://reactjuice.dev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/readme/logo-dark.webp">
      <img src=".github/readme/logo-light.webp" alt="React Juice" width="380">
    </picture>
  </a>
  <h3>React components in motion</h3>
  <p>159 free animated components that take on your theme.<br />Copy the code, install it with one command, or let your agent do it.</p>
  <p>
    <a href="LICENSE"><img src=".github/readme/badge-license.svg" alt="License: MIT"></a>
    &nbsp;
    <img src=".github/readme/badge-react.svg" alt="React 19">
    &nbsp;
    <img src=".github/readme/badge-types.svg" alt="Written in TypeScript">
  </p>
  <p>
    <a href="https://reactjuice.dev/components"><strong>Components</strong></a>
    &nbsp;&nbsp;&nbsp;
    <a href="https://reactjuice.dev/installation"><strong>Installation</strong></a>
    &nbsp;&nbsp;&nbsp;
    <a href="https://reactjuice.dev/templates"><strong>Templates</strong></a>
    &nbsp;&nbsp;&nbsp;
    <a href="https://pro.reactjuice.dev"><strong>Pro</strong></a>
  </p>
  <br />
</div>

<a href="https://reactjuice.dev/components">
  <picture>
    <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset=".github/readme/wall-still-dark.webp">
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/wall-still-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/wall-dark.webp">
    <img src=".github/readme/wall-light.webp" alt="Nine React Juice components running at once: Backstage Pass, Juice Pour, Event Horizon, Pulp Type, Prism Reel, Cover Arc, Photon Loop, Sundial and Glass Caustics" width="100%">
  </picture>
</a>

## What's inside

Every component has a live demo with controls, its props and its full source. All of them are TypeScript, with the styles in the same file.

| Category | Count | What you'll find |
| --- | ---: | --- |
| [Components](https://reactjuice.dev/components?category=components) | 67 | Forms, tables, charts, carts and booking, plus galleries, menus and cards you can drag and throw |
| [Text](https://reactjuice.dev/components?category=text) | 30 | Headlines that fill, swell, flip, stretch and cast shadows |
| [Backgrounds](https://reactjuice.dev/components?category=backgrounds) | 28 | Liquid, light, weather and a black hole, for whole sections |
| [Micro](https://reactjuice.dev/components?category=micro) | 34 | Buttons, filters, sliders, tabs and confirmations that answer your hand |

## Installation

You need React 19 and a project set up with [shadcn](https://ui.shadcn.com/docs/installation). Then add any component by its address:

```sh
npx shadcn@latest add https://reactjuice.dev/r/spectral-fold.json
```

And use it:

```tsx
import SpectralFold from '@/components/juice/spectral-fold';

<SpectralFold style={{ height: 480 }}>
  <h1>Your headline</h1>
</SpectralFold>
```

Prefer to copy by hand? Open a component, choose Code, and paste each file at the path shown above it. The [installation guide](https://reactjuice.dev/installation) covers both.

### Use it with your agent

Add React Juice to the `registries` in your `components.json`:

```json
{
  "registries": {
    "@react-juice": "https://reactjuice.dev/r/{name}.json"
  }
}
```

Now `npx shadcn@latest add @react-juice/juice-pour` works, and so does the shadcn MCP server. Connect it to your agent, then ask for what you need, such as "add a liquid background from @react-juice to the hero":

```sh
npx shadcn@latest mcp init --client claude
```

Swap `claude` for `cursor`, `vscode`, `codex` or `opencode`.

## Made to live in real sites

- **Your colors, your corners.** Components read your shadcn variables, such as `--primary`, `--card` and `--radius`. Each has fallbacks, so nothing breaks without them.
- **Small.** Every component is under 8 KB compressed, helpers included. There's no animation library: it's all React, CSS, canvas and WebGL.
- **Quiet when nobody's looking.** Anything that moves stops when it leaves the screen, and settles when someone asks for reduced motion.
- **Yours to change.** The files land in your project. There's no package to keep updated.

## React Juice Pro

The free library stays free. Pro adds 27 bigger pieces, from a real fluid simulation to a price chart you can measure with your finger. Every one runs on the site, so you can play with them before you pay.

<a href="https://pro.reactjuice.dev/components">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/pro-dark.webp">
    <img src=".github/readme/pro-light.webp" alt="Five Pro components: Live Ink, Live Capsule, Market Line, Liquid Lens and Reeded Glass" width="100%">
  </picture>
</a>

Pay once or by the year, for unlimited personal and client projects. You keep the code either way.

<p>
  <a href="https://pro.reactjuice.dev/pricing"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/button-plans-dark.webp"><img src=".github/readme/button-plans-light.webp" alt="See Pro plans" height="46"></picture></a>
  &nbsp;
  <a href="https://pro.reactjuice.dev/components"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/button-try-dark.webp"><img src=".github/readme/button-try-light.webp" alt="Try the Pro pieces" height="46"></picture></a>
</p>

## Templates

Whole sites, each built around one idea.

<a href="https://reactjuice.dev/templates">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/templates-dark.webp">
    <img src=".github/readme/templates-light.webp" alt="Three templates: Playhead, a free portfolio that plays like a film, Smallhours for AI products, and Weir for finance apps" width="100%">
  </picture>
</a>

**[Playhead](https://reactjuice.dev/templates/playhead)** is free and part of this repository. Add it, render `<Playhead />` as a page, and put your own work in `components/playhead/data.ts`:

```sh
npx shadcn@latest add https://reactjuice.dev/r/playhead.json
```

**[Smallhours](https://pro.reactjuice.dev/templates/smallhours)** and **[Weir](https://pro.reactjuice.dev/templates/weir)** are paid. You can open and scroll both in full first.

## Contributing

Ideas and fixes are welcome. [Open an issue](https://github.com/harumasa/react-juice/issues) to suggest something, and read the [contribution guide](CONTRIBUTING.md) before you send a component.

```sh
npm install
npm run dev     # http://127.0.0.1:5191
npm run check   # registry, demos, filters and the counts above
```

## License

[MIT](LICENSE). Use it in anything, including paid and client work.

React Juice is independent and not affiliated with React or Meta.
