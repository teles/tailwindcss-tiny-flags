import { compile } from "https://esm.sh/tailwindcss@4.3.5";
import flags from "https://esm.sh/tailwindcss-tiny-flags@0.1.0";

// Tailwind, in the browser. In your project, this is one line of CSS:
// @plugin "tailwindcss-tiny-flags";
const { build } = await compile('@tailwind utilities; @plugin "tiny-flags";', {
  loadModule: async () => ({ module: flags, base: "", path: "" }),
});

// Only the flags in the page become CSS.
const classes = [...document.querySelectorAll("i")].map((flag) => flag.className);
const style = document.createElement("style");
style.textContent = build(classes);
document.head.append(style);

// Spread the flags along each line.
for (const line of document.querySelectorAll(".line")) {
  [...line.children].forEach((flag, i, all) => flag.style.setProperty("--x", (i + 0.5) / all.length));
}

// Point at a flag to see its class, and click to open it in the playground.
const link = document.querySelector("header a");
const show = (flag) => {
  link.querySelector("b").textContent = flag.className;
  link.href = `https://teles.dev.br/tailwindcss-tiny-flags/?flag=${flag.className.match(/flag-(\w+)/)[1]}`;
};
for (const flag of document.querySelectorAll(".line > i")) {
  flag.addEventListener("pointerover", () => show(flag));
  flag.addEventListener("click", () => {
    show(flag);
    link.click();
  });
}
