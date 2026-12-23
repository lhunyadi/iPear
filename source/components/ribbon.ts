import gsap from "gsap";
import { CustomEase as Ease } from "gsap/CustomEase";

const name = "i-ribbon";

const motion = {
  ease: "M0,0 C0.42,0 0.58,1 1,1",
  drop: {
    duration: 0.75,
  },
  fade: {
    delay: 1.75,
    duration: 1.0,
    background: "var(--i-primary)",
    text: "var(--i-foreground)",
  },
};

const theme = {
  light: "i-light",
  dark: "i-dark",
};

const surface = {
  background: "bg-i-background",
  secondary: "bg-i-secondary",
  translucent: "bg-i-translucent",
};

const toggle = {
  on: true,
  off: false,
};

const root = [
  "block",
  "overflow-hidden",
];

const bar = [
  "py-[15.0px]",
  "text-center",
];

const text = [
  "mx-auto",
  "w-10/12",
  "font-i",
  "text-i-caption",
  "text-i-text",
];

const link = [
  "font-i",
  "text-i-caption",
  "whitespace-normal",
  "text-i-accent",
  "no-underline",
  "hover:underline",
  "focus-visible:outline-2",
  "focus-visible:outline-offset-1",
  "focus-visible:outline-i-primary",
];

gsap.registerPlugin(Ease);
Ease.create(name, motion.ease);

function pick<Value>(
  value: string | null,
  options: Record<string, Value>,
  fallback: Value,
) {
  if (value === null || !Object.hasOwn(options, value)) return fallback;
  return options[value] ?? fallback;
}

function anchors(paragraph: HTMLElement) {
  return [...paragraph.querySelectorAll("a")];
}

function compose(content: Node[]) {
  const paragraph = document.createElement("p");
  paragraph.classList.add(...text);
  paragraph.append(...content);
  for (const anchor of anchors(paragraph)) anchor.classList.add(...link);
  return paragraph;
}

function strip(anchor: HTMLAnchorElement) {
  anchor.classList.remove(...link);
  if (anchor.classList.length === 0) anchor.removeAttribute("class");
}

interface Hue {
  part: HTMLElement;
  property: "background-color" | "color";
  start: string;
  end: string;
}

function hues(aside: HTMLElement, paragraph: HTMLElement): Hue[] {
  const texts = [paragraph, ...anchors(paragraph)];

  return [
    {
      part: aside,
      property: "background-color",
      start: motion.fade.background,
      end: getComputedStyle(aside).backgroundColor,
    },
    ...texts.map((part): Hue => ({
      part,
      property: "color",
      start: motion.fade.text,
      end: getComputedStyle(part).color,
    })),
  ];
}

function paint(hue: Hue, value: string) {
  hue.part.style.setProperty(hue.property, value);
}

function tidy(element: HTMLElement) {
  if (element.style.length === 0 && element.hasAttribute("style")) element.removeAttribute("style");
}

function clear(hue: Hue) {
  hue.part.style.removeProperty(hue.property);
  tidy(hue.part);
}

function drop(timeline: gsap.core.Timeline, aside: HTMLElement) {
  timeline.from(
    aside,
    {
      yPercent: -100,
      duration: motion.drop.duration,
      clearProps: "transform",
      onComplete: () => {
        tidy(aside);
      },
    },
    0.0,
  );
}

function fade(timeline: gsap.core.Timeline, hue: Hue) {
  const mix = { share: 100.0 };
  const update = () => {
    paint(hue, `color-mix(in srgb, ${hue.start} ${String(mix.share)}%, ${hue.end})`);
  };

  update();
  timeline.to(
    mix,
    {
      share: 0.0,
      duration: motion.fade.duration,
      onUpdate: update,
      onComplete: () => {
        clear(hue);
      },
    },
    motion.fade.delay,
  );
}

class Ribbon extends HTMLElement {
  #context?: gsap.Context;
  #classes: string[] = [];
  #paragraph = document.createElement("p");

  connectedCallback() {
    const aside = this.#render();
    const dropping = pick(this.getAttribute("drop"), toggle, toggle.on);
    const fading = pick(this.getAttribute("fade"), toggle, toggle.on)
      ? hues(aside, this.#paragraph)
      : [];

    this.#context = gsap.context(() => {
      const timeline = gsap.timeline({ defaults: { ease: name } });

      if (dropping) drop(timeline, aside);
      for (const hue of fading) fade(timeline, hue);

      return () => {
        fading.forEach(clear);
      };
    }, this);
  }

  disconnectedCallback() {
    this.#context?.revert();
    this.#restore();
  }

  #render() {
    const aside = document.createElement("aside");
    const label = this.getAttribute("label");

    this.#classes = [...root, pick(this.getAttribute("theme"), theme, theme.light)];
    this.#paragraph = compose([...this.childNodes]);
    this.classList.add(...this.#classes);
    aside.classList.add(...bar, pick(this.getAttribute("surface"), surface, surface.secondary));
    if (label !== null) aside.setAttribute("aria-label", label);
    aside.append(this.#paragraph);
    this.append(aside);
    return aside;
  }

  #restore() {
    for (const anchor of anchors(this.#paragraph)) strip(anchor);
    this.replaceChildren(...this.#paragraph.childNodes);
    this.classList.remove(...this.#classes);
  }
}

if (!customElements.get(name)) customElements.define(name, Ribbon);
