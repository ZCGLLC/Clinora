import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Browser } from "./mocks";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PageModule = { default: (props: any) => Promise<ReactElement> };

export async function renderPage(browser: Browser, load: Promise<PageModule>, query: Record<string, string> = {}, params: Record<string, string> = {}) {
  return browser.run(async () => {
    const { default: Page } = await load;
    const element = await Page({ searchParams: Promise.resolve(query), params: Promise.resolve(params) });
    const html = renderToStaticMarkup(element);
    return html.match(/<main[^>]*>([\s\S]*)<\/main>/)?.[1] ?? html;
  });
}

export function ids(html: string, attribute = "data-engagement-id"): string[] {
  return [...html.matchAll(new RegExp(`${attribute}="([^"]+)"`, "g"))].map((match) => match[1]);
}

export function card(html: string, label: string, attribute = "data-card") {
  const match = html.match(new RegExp(`<[^>]*${attribute}="${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*>([\\s\\S]*?)</(?:a|div)>`));
  if (!match) throw new Error(`No ${attribute} ${label}`);
  const tag = match[0].slice(0, match[0].indexOf(">") + 1);
  const href = tag.match(/href="([^"]+)"/)?.[1]?.replaceAll("&amp;", "&");
  const paragraphs = [...match[1].matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((item) => item[1]);
  return { href, value: paragraphs[1] };
}

export function amount(html: string, name: string) {
  return html.match(new RegExp(`data-amount="${name}"><dt[^>]*>[^<]*</dt><dd>([^<]*)</dd>`))?.[1];
}
