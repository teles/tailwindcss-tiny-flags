<h1 align="center">Tiny Flags</h1>

<p align="center"><strong>The flags of the world for Tailwind CSS v4, drawn only with CSS.</strong><br>No images, no emoji, no fonts.</p>

<p align="center">
  <a href="https://teles.dev.br/tailwindcss-tiny-flags/">Open the playground</a> ·
  <a href="https://codepen.io/teles/pen/mywbRxr">See it on CodePen</a> ·
  <a href="#install">Install</a> ·
  <a href="#how-close-are-they">How close are they?</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/teles/tailwindcss-tiny-flags/main/docs/images/flags-dark.png">
    <img src="https://raw.githubusercontent.com/teles/tailwindcss-tiny-flags/main/docs/images/flags-light.png" alt="All 248 flags, 20 pixels tall" width="100%">
  </picture>
</p>

```html
<i class="flag-br"></i> Brazil
```

- **248 flags**, by their official ISO 3166-1 alpha-2 code.
- **One empty element** for each flag, with no request to the network.
- **As big as your text**, or as any `h-*` you give it.
- **You only ship what you use.** Tailwind writes the CSS of the flags it finds in your code, and nothing else. Three flags (`br`, `pt` and `ps`) add 3 kB, or 0.9 kB with gzip.
- **The same on every system.** Flag emoji show up as two letters on Windows.

## Install

```bash
npm install -D tailwindcss-tiny-flags
```

Then add it to your CSS, after Tailwind:

```css
@import "tailwindcss";
@plugin "tailwindcss-tiny-flags";
```

## Use

The class is `flag-` and the code of the country, in lowercase: `flag-br`, `flag-ps`, `flag-jp`. Find yours in the [playground](https://teles.dev.br/tailwindcss-tiny-flags/).

### Size

The class of the flag never changes. Without a height, it is as tall as the text around it. To fix it, add any height of Tailwind, and the width follows, in a proportion of 3:2:

```html
<p class="text-sm"><i class="flag-br"></i> as small as this text</p>
<h1 class="text-4xl"><i class="flag-br"></i> as big as this heading</h1>

<i class="flag-br h-4"></i> <!-- 16px -->
<i class="flag-br h-6"></i> <!-- 24px -->
<i class="flag-br h-8"></i> <!-- 32px -->
```

Any other class also wins over the defaults:

```html
<i class="flag-jp rounded-xs ring-1 ring-black/10"></i>
<i class="hidden md:inline-block flag-pt"></i>
```

White flags vanish into a white page, and a `ring-1` solves it. Flags use `::before` and `::after`, so `before:` and `after:` are taken.

**Tailwind only sees complete class names.** `flag-${code}` generates nothing by itself. If the code comes from your data, list the ones you need:

```css
@source inline("flag-{br,pt,ao,mz}");
```

All of them together are 218 kB, or 41 kB with gzip. For that case, SVG files may suit you better.

### Accessibility

Next to the name of the country, the flag is decoration: use `aria-hidden="true"`. Alone, it needs a name: `role="img" aria-label="Brazil"`. The colors are kept in high contrast mode and on paper.

### The list of codes

```js
import { codes } from 'tailwindcss-tiny-flags/codes'; // ['ad', 'ae', 'af', …]

const names = new Intl.DisplayNames('en', { type: 'region' });
names.of('BR'); // 'Brazil', in any language, without another library
```

## How close are they?

They are made for small sizes, **up to about 32 pixels tall**. Coats of arms become a few shapes in the right place and color, and writing becomes strokes. Above that size, the simplification shows, and SVG is the better choice.

<img src="https://raw.githubusercontent.com/teles/tailwindcss-tiny-flags/main/docs/images/side-by-side.png" alt="Twelve of the hardest flags in CSS and in SVG, at 16, 24 and 40 pixels" width="100%">

To measure it, every flag is compared at 24 x 16 pixels, on a 2x screen, with the SVGs of [flag-icons](https://github.com/lipis/flag-icons). The question: is it closer to the SVG of its own country than to that of any other?

| | Closest to its own country | Median difference |
|---|---|---|
| Tiny Flags | **237 of 248** | **3.1%** |
| [country-flag-icons](https://gitlab.com/catamphetamine/country-flag-icons), which are SVGs | 210 of 248 | 9.1% |

Part of that gap is not about quality: the second set has its own palette, and local flags for some French territories. The colors here follow flag-icons, which also favors this plugin. Against country-flag-icons, Tiny Flags gets 202. The full result, with the flags that fail, is in [`docs/comparison.json`](https://github.com/teles/tailwindcss-tiny-flags/blob/main/docs/comparison.json). Run it again with `pnpm compare`.

Chad and Romania, or Indonesia and Monaco, are nearly the same in any format. Do not rely on the flag alone.

## Which flags

All 249 codes of ISO 3166-1, except `il`, which generates no CSS. Codes outside the standard, such as `eu` and `xk`, are not included either.

Territories without an official flag of their own use the one of their country: `bl`, `gf`, `gp`, `mf`, `pm`, `re`, `wf` and `yt` (France), `bq` (Netherlands), `bv` and `sj` (Norway), `hm` (Australia), `sh` (United Kingdom) and `um` (United States).

A flag changed, or one could be better? [Open an issue](https://github.com/teles/tailwindcss-tiny-flags/issues).

## How it works

The background is made of gradients, for bands and quarters. `::before` and `::after` are cut with `clip-path: polygon()`, and each one can hold any number of shapes. This is Palestine:

```css
.flag-ps {
  background: linear-gradient(#000 33.3%, #fff 0 66.7%, #009639 0);
  &::before {
    background: #ed2e38;
    clip-path: polygon(0% 0%, 33.3% 50%, 0% 100%, 0% 0%);
  }
}
```

Nobody writes these percentages by hand. [`src/flags.ts`](https://github.com/teles/tailwindcss-tiny-flags/blob/main/src/flags.ts) draws on a grid of 30 x 20, with bands, stars, crescents and crosses:

```ts
ps: flag(h('#000', '#fff', '#009639'), cut('#ed2e38', hoist(10))),
```

## Alternatives

- [flag-icons](https://github.com/lipis/flag-icons): detailed SVGs, for any size. The best choice for most sites.
- [country-flag-icons](https://gitlab.com/catamphetamine/country-flag-icons): simpler SVGs, also as React components.
- [css-flags](https://github.com/pixelastic/css-flags): one `div` for each flag, in CSS and a font of symbols. An experiment from 2019, not a package.
- [pure-css-flags](https://github.com/TitaN655/pure-css-flags): about 125 flags in CSS, under the GPL.

## Development

```bash
pnpm install
pnpm test
pnpm playground
pnpm compare    # measures every flag, with Chrome
pnpm pictures   # makes the images of this page again
```

## Credits

The colors come from [flag-icons](https://github.com/lipis/flag-icons), by Panayiotis Lipiridis, under the MIT license. Born as [idea #322](https://awesome-ideas.dev/ideas/tiny-flags/) on Awesome Ideas, next to [Colorful Stripes](https://github.com/teles/tailwindcss-colorful-stripes).

## License

[MIT](https://github.com/teles/tailwindcss-tiny-flags/blob/main/LICENSE)
