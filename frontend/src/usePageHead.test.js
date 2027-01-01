import { readFileSync } from "fs";
import { PUBLIC_PAGES } from "./usePageHead";

const file = (name) => readFileSync(`public/${name}`, "utf8");

test("link previews and search engines get the same words as the home page", () => {
  const page = new DOMParser().parseFromString(file("index.html"), "text/html");

  expect(page.title).toBe(PUBLIC_PAGES["/"].title);
  expect(page.querySelector('meta[name="description"]').content).toBe(PUBLIC_PAGES["/"].description);
});

test("the sitemap lists exactly the pages for search engines", () => {
  const addresses = [...file("sitemap.xml").matchAll(/<loc>(.*)<\/loc>/g)].map(([, address]) => new URL(address));

  expect(addresses.map(({ pathname }) => pathname)).toEqual(Object.keys(PUBLIC_PAGES));
});
