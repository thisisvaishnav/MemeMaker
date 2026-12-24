import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MemeMaker from "../src/components/MemeMaker";
import { fetchTemplates, type DbTemplate } from "../src/lib/templatesDb";

vi.mock("../src/lib/templatesDb", () => ({
  fetchTemplates: vi.fn(),
  saveTemplate: vi.fn(),
}));
vi.mock("../src/lib/adminAuth", () => ({
  getAdminSession: vi.fn(async () => null),
}));

const drawImage = vi.fn();
class DeferredImage {
  width = 600;
  height = 400;
  src = "";
  crossOrigin: string | null = null;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor() { images.push(this); }
}
let images: DeferredImage[];
let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let resolveTemplates: (templates: DbTemplate[]) => void;
const template = (id: number, image_url: string, name: string): DbTemplate => ({
  id, slug: `template-${id}`, name, image_url, boxes: [],
  is_active: true, display_order: id,
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  images = [];
  drawImage.mockClear();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("Image", DeferredImage);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage, clearRect: vi.fn() } as unknown as CanvasRenderingContext2D);
  vi.mocked(fetchTemplates).mockImplementation(() => new Promise(resolve => { resolveTemplates = resolve; }));
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function mount(query: string) {
  window.history.replaceState({}, "", `/edit${query}`);
  await act(async () => root.render(React.createElement(MemeMaker)));
}

describe("editor template selection", () => {
  it("does not request a non-existent bundled image for an unknown numeric link", async () => {
    await mount("?template=99999");
    await act(async () => resolveTemplates([]));
    expect(images.some(i => i.src.endsWith("/99999.webp"))).toBe(false);
    expect(container.querySelector("h1")?.textContent).toContain("Confused Nick Young");
  });

  it("persists the actual database image rather than a fabricated CDN path", async () => {
    const url = "https://example.test/templates/21.webp";
    await mount("?template=21");
    await act(async () => resolveTemplates([template(21, url, "Custom database template")]));
    expect(images.at(-1)?.src).toBe(url);
    expect(localStorage.getItem("pending-template-url")).toBe(url);
    expect(localStorage.getItem("pending-meme-image")).toBe(url);
  });

  it("restores a database-backed template and its title after reloading /edit", async () => {
    const url = "data:image/png;base64,dbtemplate";
    localStorage.setItem("pending-template-url", url);
    localStorage.setItem("pending-meme-image", url);
    await mount("");
    await act(async () => resolveTemplates([template(21, url, "Restored database template")]));
    expect(container.querySelector("h1")?.textContent).toContain("Restored database template");
    expect(images.at(-1)?.src).toBe(url);
  });

  it("does not let a delayed catalog response overwrite a user's new choice", async () => {
    await mount("?template=2");
    await act(async () => container.querySelector<HTMLButtonElement>('button.template[title="Epic Handshake"]')?.click());
    await act(async () => resolveTemplates([template(2, "https://example.test/2.webp", "Old template")]));
    expect(container.querySelector("h1")?.textContent).toContain("Epic Handshake");
    expect(images.at(-1)?.src).toBe("/templates/cdn/4.webp");
  });

  it("cannot generate a PNG while the selected template is still loading", async () => {
    await mount("?template=2");
    const generate = container.querySelector<HTMLButtonElement>(".generate-btn")!;
    expect(generate.disabled).toBe(true);
    await act(async () => images.at(-1)?.onload?.());
    expect(generate.disabled).toBe(false);
    await act(async () => container.querySelector<HTMLButtonElement>('button.template[title="Epic Handshake"]')?.click());
    expect(generate.disabled).toBe(true);
  });

  it("re-enables export when returning to a still-cached decoded image", async () => {
    await mount("?template=2");
    await act(async () => images.at(-1)?.onload?.());
    await act(async () => container.querySelector<HTMLButtonElement>('button.template[title="Epic Handshake"]')?.click());
    await act(async () => container.querySelector<HTMLButtonElement>('button.template[title="Left Exit 12 - Car Swerving"]')?.click());
    expect(container.querySelector<HTMLButtonElement>(".generate-btn")?.disabled).toBe(false);
  });

  it("generates from the loaded image immediately and clears old output on a new choice", async () => {
    await mount("?template=2");
    await act(async () => images.at(-1)?.onload?.());
    await act(async () => container.querySelector<HTMLButtonElement>(".generate-btn")?.click());
    expect(container.querySelector<HTMLButtonElement>(".download-btn")?.disabled).toBe(false);
    await act(async () => container.querySelector<HTMLButtonElement>('button.template[title="Epic Handshake"]')?.click());
    expect(container.querySelector<HTMLButtonElement>(".download-btn")?.disabled).toBe(true);
  });

  it("explains a failed image load and keeps export disabled", async () => {
    await mount("?template=2");
    await act(async () => images.at(-1)?.onerror?.());
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("couldn’t load");
    expect(container.querySelector<HTMLButtonElement>(".generate-btn")?.disabled).toBe(true);
  });

  it("ignores an earlier image decoding after the new selection renders", async () => {
    await mount("?template=2");
    const old = images.find(i => i.src === "/templates/cdn/2.webp")!;
    await act(async () => container.querySelector<HTMLButtonElement>('button.template[title="Epic Handshake"]')?.click());
    const current = images.at(-1)!;
    await act(async () => { current.onload?.(); old.onload?.(); });
    expect(drawImage.mock.calls.at(-1)?.[0]).toBe(current);
  });
});


describe("editor control tabs", () => {
  it("starts on Text, preserves added text layers across tabs, and keeps export controls visible", async () => {
    await mount("?template=2");
    const tab = (name: string) => Array.from(container.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find(button => button.textContent === name)!;
    const panel = (name: string) => container.querySelector<HTMLElement>(`#editor-panel-${name.toLowerCase()}`)!;
    expect(tab("Text").getAttribute("aria-selected")).toBe("true");
    expect(panel("Text").hidden).toBe(false);
    expect(panel("Media").hidden).toBe(true);
    await act(async () => container.querySelector<HTMLButtonElement>(".add-text-btn")?.click());
    expect(container.querySelectorAll(".extra-layer")).toHaveLength(1);
    await act(async () => tab("Style").click());
    expect(panel("Text").hidden).toBe(true);
    expect(panel("Style").hidden).toBe(false);
    expect(container.querySelector<HTMLButtonElement>(".download-btn")?.disabled).toBe(true);
    await act(async () => tab("Media").click());
    expect(panel("Media").hidden).toBe(false);
    await act(async () => tab("Text").click());
    expect(panel("Text").hidden).toBe(false);
    expect(container.querySelectorAll(".extra-layer")).toHaveLength(1);
  });

  it("switches tabs with arrow keys and moves keyboard focus", async () => {
    await mount("?template=2");
    const first = container.querySelector<HTMLButtonElement>("#editor-tab-text")!;
    await act(async () => first.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
    const second = container.querySelector<HTMLButtonElement>("#editor-tab-style")!;
    expect(second.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(second);
  });
});
