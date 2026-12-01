# ContrastCraft

ContrastCraft is a client-side accessibility and design token workbench. It validates light and dark UI color palettes against WCAG 2.2 and APCA contrast, repairs failing pairs in OKLCH space, simulates color vision deficiencies, builds fluid CSS `clamp()` type scales, and exports CSS custom properties, Tailwind CSS v4 themes, or W3C-style JSON tokens.

## Features

- Semantic 17-token palette editor supporting Hex, RGB, HSL, and OKLCH inputs with opaque color validation.
- 16-pair Contrast Matrix checking WCAG 2.2 AA and AAA ratios plus signed APCA perceptual Lc scores across both light and dark modes.
- OKLCH Smart Fix solver that searches darker and lighter shades along the original hue to find the minimal lightness adjustment.
- Live shadcn-style component preview with Deuteranopia, Protanopia, Tritanopia, and Grayscale simulation plus viewport width controls.
- Modular fluid typography scale builder with `clamp()` generation and 45 to 75ch prose measure checks.
- Shareable `#s=` URL hash state and one-click CSS, Tailwind v4, and JSON export.

## Architecture

- `src/engine/`: Pure TypeScript modules for color conversion (`color.ts`), WCAG 2.2 and APCA contrast (`contrast.ts`), OKLCH Smart Fix (`solver.ts`), CVD matrices (`cvd.ts`), fluid typography (`typography.ts`), token exporters (`export.ts`), and validated URL serialization (`urlState.ts`).
- `src/data/`: Token metadata, audited contrast pairs, and verified built-in presets (`presets.ts`).
- `src/state/`: Immutable workspace reducer with Smart Fix undo history (`workspace.ts`).
- `src/components/`: Accessible UI primitives and workbench panels.

## Local Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm run typecheck
npm test
npm run build
```

## GitHub Pages Deployment

Set `BASE_PATH` to your repository subpath when building for GitHub Pages:

```bash
BASE_PATH=/contrastcraft/ npm run build
```
