import { spawn, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright-core';
import { navItems } from '../src/content/nav.ts';
import { noticeStorageKey } from '../src/content/notice.ts';
import { allPageSeo } from '../src/content/seo.ts';
import { INTRO_STORAGE_KEY } from '../src/lib/intro.ts';
import { documentTitle } from '../src/lib/seo.ts';
import staticAssets from '../src/lib/static-assets.json' with { type: 'json' };

/**
 * Release gate for the production build: runs `next start` (with full next.config.ts
 * headers, redirects, and src/proxy.ts Markdown negotiation) and checks every page for
 * horizontal overflow, reflow and text resize (WCAG 1.4.10 / 1.4.4), target size, heading
 * structure, console and CSP errors, axe-core violations, no-JS rendering, keyboard flows
 * (mobile menu, welcome notice, reviews carousel), and SEO / GEO / Agent Readiness.
 *
 *   npm run build && npm run verify            (starts `next start` on VERIFY_PORT, default 4877)
 *   BASE=http://localhost:3000 npm run verify  (an already running server)
 */

const PORT = Number(process.env.VERIFY_PORT ?? 4877);
const BASE = process.env.BASE ?? `http://localhost:${PORT}`;
const AXE_SOURCE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

const PAGES = allPageSeo.map((page) => page.path);
const NOT_FOUND_PAGE = '/nincs-ilyen-oldal/';

type Config = {
  label: string;
  width: number;
  height: number;
  textScale?: number;
};

const CONFIGS: Config[] = [
  { label: '320', width: 320, height: 900 },
  { label: '360', width: 360, height: 900 },
  { label: '375', width: 375, height: 812 },
  { label: '390', width: 390, height: 900 },
  { label: '768', width: 768, height: 900 },
  { label: '1024', width: 1024, height: 900 },
  { label: '1440', width: 1440, height: 900 },
  { label: '320x256', width: 320, height: 256 },
  { label: '200%', width: 1280, height: 1024, textScale: 2 },
];

type Problem = { page: string; config: string; issue: string };
const problems: Problem[] = [];

async function reachable(): Promise<boolean> {
  try {
    await fetch(BASE, { signal: AbortSignal.timeout(2000) });
    return true;
  } catch {
    return false;
  }
}

async function startNextServer(): Promise<ChildProcess> {
  const nextBin = resolve('node_modules/next/dist/bin/next');
  const child = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const logs: string[] = [];
  child.stderr?.on('data', (chunk) => logs.push(String(chunk)));
  child.stdout?.on('data', (chunk) => logs.push(String(chunk)));

  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`next start kilepett (${child.exitCode}): ${logs.join('').slice(0, 300)}`);
    }
    if (await reachable()) return child;
    await new Promise((r) => setTimeout(r, 250));
  }

  child.kill();
  throw new Error(`next start nem indult el ${BASE} cimen 20s alatt`);
}

function watchConsole(page: Page): string[] {
  const messages: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      const { url } = message.location();
      messages.push(`${message.type()}: ${message.text().slice(0, 160)}${url ? ` (${url})` : ''}`);
    }
  });
  page.on('pageerror', (error) => messages.push(`pageerror: ${error.message.slice(0, 160)}`));
  return messages;
}

async function newContext(browser: Browser, options: Parameters<Browser['newContext']>[0] = {}) {
  const context = await browser.newContext({ locale: 'hu-HU', ...options });
  await context.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      console.error(`CSP: ${event.violatedDirective} blocked ${event.blockedURI}`);
    });
  });
  await context.route('**/_vercel/**', (route) => {
    const url = route.request().url();
    return route.fulfill({
      status: url.endsWith('.js') ? 200 : 204,
      contentType: 'text/javascript; charset=utf-8',
      body: '',
    });
  });
  return context;
}

async function quietVisit(context: BrowserContext) {
  await context.addInitScript(
    ([noticeKey, introKey]: string[]) => {
      try {
        window.sessionStorage.setItem(noticeKey, 'dismissed');
        window.sessionStorage.setItem(introKey, '1');
      } catch {}
    },
    [noticeStorageKey, INTRO_STORAGE_KEY],
  );
}

async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.8;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 900));
  });
}

async function guarded<T>(page: string, config: string, run: () => Promise<T>): Promise<T | null> {
  try {
    return await run();
  } catch (error) {
    const [message] = (error instanceof Error ? error.message : String(error)).split(/\r?\n/);
    problems.push({ page, config, issue: `ellenorzes megszakadt: ${message}` });
    return null;
  }
}

function hasNullOrEmpty(value: unknown): boolean {
  if (value === null || value === '') return true;
  if (Array.isArray(value)) return value.length === 0 || value.some(hasNullOrEmpty);
  if (typeof value === 'object' && value !== null) {
    const entries = Object.values(value as Record<string, unknown>);
    return entries.length === 0 || entries.some(hasNullOrEmpty);
  }
  return false;
}

async function auditPage(page: Page, messages: string[], path: string, config: Config) {
  messages.length = 0;
  await page.setViewportSize({ width: config.width, height: config.height });
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 30_000 });

  if (config.textScale) {
    await page.addStyleTag({ content: `:root { font-size: ${config.textScale * 100}% }` });
  }

  await scrollThrough(page);

  const result = await page.evaluate(() => {
    const limit = document.documentElement.clientWidth;

    const overflowing = [...document.querySelectorAll('body *')]
      .filter((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0) return false;
        const style = getComputedStyle(el);
        if (style.overflowX === 'auto' || style.overflowX === 'scroll') return false;
        if (rect.right <= limit + 1 && rect.left >= -1) return false;

        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          if (getComputedStyle(p).overflowX !== 'visible') return false;
        }
        return true;
      })
      .slice(0, 4)
      .map((el) => {
        const r = el.getBoundingClientRect();
        const first = (el.className || '').toString().split(' ')[0];
        return `${el.tagName}${first ? `.${first}` : ''} ${Math.round(r.left)}..${Math.round(r.right)}`;
      });

    const small = [...document.querySelectorAll('a[href], button')]
      .filter((el) => !el.closest('dialog:not([open])'))
      .filter((el) => !el.className.toString().includes('sr-only'))
      .filter((el) => getComputedStyle(el).display !== 'inline')
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 44);
      })
      .slice(0, 4)
      .map((el) => {
        const r = el.getBoundingClientRect();
        return `${el.tagName}"${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 22)}" ${Math.round(r.width)}x${Math.round(r.height)}`;
      });

    const levels = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
      .filter((h) => !h.closest('dialog'))
      .map((h) => Number(h.tagName[1]));
    const skippedHeadings = levels
      .map((level, i) => (i > 0 && level > levels[i - 1] + 1 ? `h${levels[i - 1]}->h${level}` : ''))
      .filter(Boolean);

    const jsonLdScripts = [...document.querySelectorAll('script[type="application/ld+json"]')].map(
      (s) => s.textContent ?? '',
    );

    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      h1: document.querySelectorAll('h1').length,
      reveals: document.querySelectorAll('[data-reveal]').length,
      revealed: document.querySelectorAll('[data-revealed]').length,
      overflowing,
      small,
      skippedHeadings,
      imagesWithoutAlt: document.querySelectorAll('img:not([alt])').length,
      highPriorityImages: document.querySelectorAll('img[fetchpriority="high"]').length,
      jsonLdScripts,
      mainTextLength: (document.querySelector('main')?.textContent ?? '').trim().length,
    };
  });

  const at = (issue: string) => problems.push({ page: path, config: config.label, issue });

  if (result.scrollWidth > result.innerWidth) {
    at(`vizszintes gorgetes: scrollWidth ${result.scrollWidth} > ${result.innerWidth}`);
  }
  if (result.overflowing.length > 0) {
    at(`vizszintes tulcsordulas: ${result.overflowing.join(', ')} (limit ${config.width})`);
  }
  if (result.reveals > 0 && result.revealed < result.reveals) {
    at(`rejtve maradt tartalom: ${result.revealed}/${result.reveals} reveal futott le`);
  }
  if (result.h1 !== 1) at(`h1 darabszam: ${result.h1} (1 kell)`);
  if (result.skippedHeadings.length > 0) {
    at(`kihagyott cimsorszint: ${result.skippedHeadings.join(', ')}`);
  }
  if (result.imagesWithoutAlt > 0) at(`${result.imagesWithoutAlt} kep alt attributum nelkul`);
  if (result.highPriorityImages > 1) {
    at(`${result.highPriorityImages} kep fetchpriority=high (legfeljebb 1, az LCP kep)`);
  }
  if (result.small.length > 0) at(`tul kicsi kattinthato elem: ${result.small.join(' | ')}`);

  if (config.label === '390' && path !== NOT_FOUND_PAGE) {
    if (result.jsonLdScripts.length === 0) {
      at('hianyzik a JSON-LD script');
    } else {
      for (const raw of result.jsonLdScripts) {
        try {
          const parsed = JSON.parse(raw);
          if (hasNullOrEmpty(parsed)) at('JSON-LD null vagy ures mezot tartalmaz');
        } catch {
          at('ervenytelen JSON-LD szintaxis');
        }
      }
    }
    if (
      (path === '/bemutatkozas/' || path === '/kapcsolat/' || path === '/adatkezeles/') &&
      result.mainTextLength < 500
    ) {
      at(`trust anchor oldal tul rovid: ${result.mainTextLength} karakter (< 500)`);
    }
  }

  const expected404 = path === NOT_FOUND_PAGE ? `404 (Not Found) (${BASE}${path})` : null;
  for (const message of new Set(messages)) {
    if (expected404 && message.endsWith(expected404)) continue;
    at(`konzol ${message}`);
  }

  return result;
}

async function auditAxe(browser: Browser, path: string, width: number) {
  const context = await newContext(browser, { viewport: { width, height: 900 }, bypassCSP: true });
  await quietVisit(context);
  const page = await context.newPage();
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 30_000 });
  await scrollThrough(page);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.addScriptTag({ content: AXE_SOURCE });

  const violations = await page.evaluate(async (tags: string[]) => {
    const axe = (window as unknown as { axe: { run: (...args: unknown[]) => Promise<AxeResult> } }).axe;
    type AxeResult = {
      violations: { id: string; impact: string; nodes: { target: string[] }[] }[];
    };
    const { violations } = await axe.run(document, { runOnly: { type: 'tag', values: tags } });
    return violations.map((v) => `${v.impact} ${v.id} x${v.nodes.length}: ${v.nodes[0]?.target.join(' ')}`);
  }, AXE_TAGS);

  await context.close();
  for (const violation of violations) {
    problems.push({ page: path, config: `axe ${width}`, issue: violation });
  }
  return violations.length;
}

async function auditWithoutScript(browser: Browser, path: string) {
  const context = await browser.newContext({ locale: 'hu-HU', javaScriptEnabled: false });
  const page = await context.newPage();
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 30_000 });

  const result = await page.evaluate((hrefs: string[]) => {
    const all = [...document.querySelectorAll('[data-reveal]')];
    const hidden = all.filter((el) => getComputedStyle(el).opacity !== '1');
    const unreachable = hrefs.filter((h) => !document.querySelector(`a[href="${h}"]`));
    return { total: all.length, hidden: hidden.length, unreachable };
  }, navItems.map((item) => item.href));

  await context.close();

  if (result.hidden > 0) {
    problems.push({
      page: path,
      config: 'no-JS',
      issue: `JS nelkul rejtve: ${result.hidden}/${result.total} reveal elem opacity < 1`,
    });
  }
  if (result.unreachable.length > 0) {
    problems.push({
      page: path,
      config: 'no-JS',
      issue: `JS nelkul elerhetetlen nav cel: ${result.unreachable.join(', ')}`,
    });
  }
  return result;
}

const MENU_TOGGLE = 'button[aria-controls="mobile-menu"]';

async function auditMobileDrawer(page: Page, config: Config) {
  await page.setViewportSize({ width: config.width, height: config.height });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 30_000 });

  const at = (issue: string) => problems.push({ page: '/ (menu)', config: config.label, issue });

  const toggle = page.locator(MENU_TOGGLE);
  if ((await toggle.count()) === 0) {
    at('nincs hamburger gomb a fejlecben');
    return null;
  }

  await toggle.focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);

  const result = await page.evaluate((toggleSelector: string) => {
    const drawer = document.querySelector<HTMLDialogElement>('#mobile-menu');
    if (!drawer?.open) return null;

    const box = drawer.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const style = getComputedStyle(drawer);

    return {
      modal: drawer.matches(':modal'),
      focusInside: drawer.contains(document.activeElement),
      expanded: document.querySelector(toggleSelector)?.getAttribute('aria-expanded'),
      box: {
        top: Math.round(box.top),
        right: Math.round(box.right),
        width: Math.round(box.width),
        height: Math.round(box.height),
      },
      viewport: { w: vw, h: vh },
      clipped:
        drawer.scrollHeight > drawer.clientHeight + 1 &&
        style.overflowY !== 'auto' &&
        style.overflowY !== 'scroll',
      drawerLinks: [...drawer.querySelectorAll('nav a[href]')].map(
        (a) => new URL((a as HTMLAnchorElement).href).pathname,
      ),
      desktopLinks: [...document.querySelectorAll('header nav[aria-label="Főmenü"] a[href]')].map(
        (a) => new URL((a as HTMLAnchorElement).href).pathname,
      ),
      small: [...drawer.querySelectorAll('a[href], button')]
        .filter((el) => getComputedStyle(el).display !== 'inline')
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 44);
        })
        .slice(0, 4)
        .map((el) => {
          const r = el.getBoundingClientRect();
          const name = (el.textContent || el.getAttribute('aria-label') || '').trim();
          return `${el.tagName}"${name.slice(0, 18)}" ${Math.round(r.width)}x${Math.round(r.height)}`;
        }),
      overflowing: [...drawer.querySelectorAll('*')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > vw + 1 || r.left < -1);
        })
        .slice(0, 3)
        .map((el) => {
          const r = el.getBoundingClientRect();
          return `${el.tagName} ${Math.round(r.left)}..${Math.round(r.right)}`;
        }),
    };
  }, MENU_TOGGLE);

  if (!result) {
    at('a hamburgerre (Enter) nem nyilt meg a fiok (#mobile-menu[open] hianyzik)');
    return null;
  }

  if (!result.modal) at('a fiok nem modalis dialogus (showModal kell)');
  if (!result.focusInside) at('nyitaskor a fokusz nem kerult a fiokba');
  if (result.expanded !== 'true') {
    at(`aria-expanded="${result.expanded}" nyitott fiok mellett (true kell)`);
  }
  if (Math.abs(result.box.height - result.viewport.h) > 1 || Math.abs(result.box.top) > 1) {
    at(
      `a fiok nem tolti ki a viewport magassagat: ${result.box.width}x${result.box.height} @ top ${result.box.top} ` +
        `(vart ${result.box.width}x${result.viewport.h} @ top 0)`,
    );
  }
  if (Math.abs(result.box.right - result.viewport.w) > 1) {
    at(`a fiok nem fekszik fel a jobb szelre: jobb szel ${result.box.right} (vart ${result.viewport.w})`);
  }
  if (result.overflowing.length > 0) {
    at(`nyitott fiok vizszintes tulcsordulas: ${result.overflowing.join(', ')}`);
  }
  if (result.small.length > 0) at(`tul kicsi kattinthato elem a fiokban: ${result.small.join(' | ')}`);
  if (result.clipped) at('a fiok tartalma magasabb a panelnel, de a panel nem gorgetheto');
  if (result.drawerLinks.length === 0) at('a fiok nem tartalmaz nav linket');
  if (result.desktopLinks.length === 0) {
    at('nem talalhato az asztali nav (header nav[aria-label=Fomenu])');
  }
  const missing = result.desktopLinks.filter((href) => !result.drawerLinks.includes(href));
  if (missing.length > 0) at(`az asztali navbol hianyzo link a fiokban: ${missing.join(', ')}`);

  await page.keyboard.press('Escape');
  await page.waitForTimeout(700);
  const after = await page.evaluate((toggleSelector: string) => ({
    open: document.querySelector<HTMLDialogElement>('#mobile-menu')?.open ?? false,
    focusOnToggle: document.activeElement === document.querySelector(toggleSelector),
    expanded: document.querySelector(toggleSelector)?.getAttribute('aria-expanded'),
  }), MENU_TOGGLE);
  if (after.open) at('Escape utan is nyitva maradt a fiok');
  if (!after.focusOnToggle) at('bezaras utan a fokusz nem tert vissza a hamburger gombra');
  if (after.expanded !== 'false') at(`bezart fiok mellett aria-expanded="${after.expanded}"`);

  return result.box;
}

async function auditDrawerNavigation(page: Page) {
  const target = '/hazirend/';
  const at = (issue: string) => problems.push({ page: '/ (menu)', config: 'nav', issue });

  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 30_000 });

  await page.locator(MENU_TOGGLE).click();
  await page.waitForTimeout(700);
  if (!(await page.locator('#mobile-menu[open]').count())) {
    at('a hamburgerre kattintva nem nyilt meg a fiok');
    return;
  }

  const link = page.locator(`#mobile-menu nav a[href="${target}"]`);
  if ((await link.count()) === 0) {
    at(`nincs ${target} link a fiokban`);
    return;
  }

  await link.first().click();
  await page.waitForTimeout(900);

  const after = await page.evaluate(() => ({
    path: location.pathname,
    open: document.querySelector<HTMLDialogElement>('#mobile-menu')?.open ?? false,
  }));
  if (after.path !== target) at(`a fiok nav linkje nem navigalt: ${after.path} (vart ${target})`);
  if (after.open) at('a fiok nyitva maradt a navigacio utan');
}

async function auditNotice(browser: Browser) {
  const at = (issue: string) => problems.push({ page: '/ (kozlemeny)', config: '390', issue });
  const context = await newContext(browser, { viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 30_000 });

  const dialog = page.locator('dialog[aria-labelledby]:not(#mobile-menu)');
  try {
    await dialog.first().waitFor({ state: 'visible', timeout: 6_000 });
  } catch {
    at('az elso latogataskor nem jelent meg a kozlemeny dialogus');
    await context.close();
    return;
  }

  const opened = await dialog.first().evaluate((el) => {
    const labelId = el.getAttribute('aria-labelledby');
    return {
      modal: el.matches(':modal'),
      name: labelId ? (document.getElementById(labelId)?.textContent ?? '').trim() : '',
      focusInside: el.contains(document.activeElement),
    };
  });
  if (!opened.modal) at('a kozlemeny nem modalis dialogus');
  if (!opened.name) at('a kozlemeny dialogusnak nincs akadalymentes neve');
  if (!opened.focusInside) at('megnyitaskor a fokusz nem kerult a kozlemenybe');

  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  if (await dialog.first().isVisible()) at('Escape utan is nyitva maradt a kozlemeny');

  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(3_500);
  if (await dialog.first().isVisible()) at('elutasitas utan ujratoltve ismet megjelent a kozlemeny');

  await context.close();
}

async function auditCarousel(browser: Browser) {
  const at = (issue: string) => problems.push({ page: '/ (velemenyek)', config: '1440', issue });
  const context = await newContext(browser, { viewport: { width: 1440, height: 900 } });
  await quietVisit(context);
  const page = await context.newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle', timeout: 30_000 });

  const region = page.getByRole('region', { name: 'Vélemények' });
  await region.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);

  if ((await page.locator('button[aria-label*="Automatikus lapozás"]').count()) > 0) {
    at('megmaradt az automatikus lapozas gombja');
  }
  const next = region.getByRole('button', { name: 'Következő vélemény' });
  const previous = region.getByRole('button', { name: 'Előző vélemény' });
  if ((await next.count()) === 0 || (await previous.count()) === 0) {
    at('hianyzik az elozo / kovetkezo velemeny gomb');
    await context.close();
    return;
  }

  const activeAuthor = async () =>
    ((await region.locator('li[data-active] footer p').first().textContent()) ?? '').trim();
  const total = await region.locator('li:not([inert])').count();

  const start = await activeAuthor();
  await page.waitForTimeout(5_000);
  if ((await activeAuthor()) !== start) at('a velemenyek maguktol lapoznak');

  const seen = new Set([start]);
  for (let i = 0; i < total; i += 1) {
    await next.click();
    await page.waitForTimeout(900);
    seen.add(await activeAuthor());
  }
  if (seen.size !== total) at(`korbelapozva ${seen.size} velemeny latszott a(z) ${total} helyett`);
  if ((await activeAuthor()) !== start) at('egy teljes kor utan nem az elso velemeny aktiv');

  await previous.focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
  if ((await activeAuthor()) === start) at('az elozo gomb billentyuvel nem lapozott vissza');

  const hang = await region.evaluate((el) => {
    const track = el.querySelector('ul')!.getBoundingClientRect();
    const [left, right] = [...el.querySelectorAll('button[aria-label$="vélemény"]')].map((b) =>
      b.getBoundingClientRect(),
    );
    return left.left < track.left && left.right > track.left && right.left < track.right && right.right > track.right;
  });
  if (!hang) at('a nyilak nem a kartyak ket szelere lognak');
  await context.close();
}

async function auditSeoAndAgentReadiness() {
  const at = (path: string, issue: string) => problems.push({ page: path, config: 'seo/geo', issue });

  // 1. Metadata title/description length budgets
  for (const page of allPageSeo) {
    const title = documentTitle(page);
    if (title.length < 20 || title.length > 65) {
      at(page.path, `title hossz nem optimalis (${title.length} kar): "${title}"`);
    }
    if (page.description.length < 100 || page.description.length > 165) {
      at(page.path, `description hossz nem optimalis (${page.description.length} kar)`);
    }
  }

  // 2. HTML homepage headers: Vary: Accept + RFC 8288 Link
  const htmlHome = await fetch(`${BASE}/`, { headers: { Accept: 'text/html' } });
  if (htmlHome.status !== 200) at('/', `HTML status ${htmlHome.status}`);
  if (!(htmlHome.headers.get('content-type') ?? '').includes('text/html')) {
    at('/', `HTML content-type hiba: ${htmlHome.headers.get('content-type')}`);
  }
  if (!(htmlHome.headers.get('vary') ?? '').toLowerCase().includes('accept')) {
    at('/', `HTML Vary header nem tartalmazza az Accept erteket: ${htmlHome.headers.get('vary')}`);
  }
  if (!(htmlHome.headers.get('link') ?? '').includes('/llms.txt')) {
    at('/', `hianyzik az RFC 8288 Link header (/llms.txt)`);
  }

  // 3. Markdown refusal (q=0) still gets HTML
  const refusedMd = await fetch(`${BASE}/`, {
    headers: { Accept: 'text/markdown;q=0, text/html;q=1' },
  });
  if (!(refusedMd.headers.get('content-type') ?? '').includes('text/html')) {
    at('/', `q=0 markdown elutasitasra nem HTML erkezett: ${refusedMd.headers.get('content-type')}`);
  }

  // 4. All pages support Accept: text/markdown with Vary: Accept
  for (const path of PAGES) {
    const res = await fetch(`${BASE}${path}`, { headers: { Accept: 'text/markdown' } });
    const body = await res.text();
    if (res.status !== 200) at(path, `Markdown status ${res.status}`);
    if (!(res.headers.get('content-type') ?? '').includes('text/markdown')) {
      at(path, `Markdown content-type hiba: ${res.headers.get('content-type')}`);
    }
    if (!(res.headers.get('vary') ?? '').toLowerCase().includes('accept')) {
      at(path, `Markdown Vary: Accept hianyzik`);
    }
    if (body.trim().length < 100) at(path, `Markdown torzs tul rovid (${body.length} kar)`);
  }

  // 5. Agent-friendly 404 (Markdown body + true 404 status)
  for (const probe of [NOT_FOUND_PAGE, '/__probe-missing-404']) {
    const res = await fetch(`${BASE}${probe}`, {
      headers: { Accept: 'text/markdown' },
      redirect: 'follow',
    });
    const body = await res.text();
    if (res.status !== 404) at(probe, `Markdown 404 helyett status ${res.status}`);
    if (!(res.headers.get('content-type') ?? '').includes('text/markdown')) {
      at(probe, `Markdown 404 content-type hiba: ${res.headers.get('content-type')}`);
    }
    if (!body.includes('llms.txt') || !body.includes('sitemap.xml') || body.length < 40) {
      at(probe, 'Markdown 404 torzsbol hianyzik az llms.txt / sitemap.xml hivatkozas');
    }
  }

  // 6. Trust-anchor redirects (/about, /contact, /privacy)
  const redirectCases: [string, string][] = [
    ['/about/', '/bemutatkozas/'],
    ['/contact/', '/kapcsolat/'],
    ['/privacy/', '/adatkezeles/'],
  ];
  for (const [from, to] of redirectCases) {
    const res = await fetch(`${BASE}${from}`, {
      headers: { Accept: 'text/html' },
      redirect: 'manual',
    });
    const location = res.headers.get('location') ?? '';
    if (res.status !== 308 || !location.endsWith(to)) {
      at(from, `vart 308 -> ${to}, kapott ${res.status} -> ${location}`);
    }
  }

  // 7. robots.txt Content-Signal + AI crawlers + Sitemap
  const robots = await (await fetch(`${BASE}/robots.txt`)).text();
  for (const token of ['Content-Signal: search=yes, ai-input=yes, ai-train=yes', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Sitemap:']) {
    if (!robots.includes(token)) at('/robots.txt', `hianyzik: ${token}`);
  }

  // 8. llms.txt & llms-full.txt
  for (const path of ['/llms.txt', '/llms-full.txt']) {
    const res = await fetch(`${BASE}${path}`);
    const body = await res.text();
    if (res.status !== 200) at(path, `status ${res.status}`);
    if (!(res.headers.get('x-robots-tag') ?? '').includes('noindex')) {
      at(path, 'hianyzik az X-Robots-Tag: noindex');
    }
    if (!body.includes('When to use') || !body.includes('/adatkezeles/')) {
      at(path, 'hianyzik a When to use szekcio vagy a /adatkezeles/ link');
    }
  }

  // 9. /.well-known/agent-skills/index.json digest matches SKILL.md
  const indexRes = await fetch(`${BASE}/.well-known/agent-skills/index.json`);
  const skillRes = await fetch(`${BASE}/.well-known/agent-skills/salon-info/SKILL.md`);
  if (indexRes.status !== 200 || skillRes.status !== 200) {
    at('/.well-known/agent-skills/', `status index=${indexRes.status}, skill=${skillRes.status}`);
  } else {
    const indexJson = (await indexRes.json()) as { skills?: { digest?: string }[] };
    const skillBody = await skillRes.text();
    const expected = `sha256:${createHash('sha256').update(skillBody).digest('hex')}`;
    if (indexJson.skills?.[0]?.digest !== expected) {
      at('/.well-known/agent-skills/index.json', 'a SKILL.md sha256 digest nem egyezik');
    }
  }

  // 10. OG image Cross-Origin-Resource-Policy
  const ogRes = await fetch(`${BASE}${staticAssets.ogImage.path}`, { method: 'HEAD' });
  if (ogRes.headers.get('cross-origin-resource-policy') !== 'cross-origin') {
    at(staticAssets.ogImage.path, 'hianyzik a Cross-Origin-Resource-Policy: cross-origin');
  }
}

let serverProcess: ChildProcess | undefined;

if (!(await reachable())) {
  if (process.env.BASE) {
    console.error(`A megadott BASE nem valaszol: ${BASE}`);
    process.exit(1);
  }
  if (!existsSync(resolve('.next/BUILD_ID'))) {
    console.error('Nincs epitett kimenet. Elobb: npm run build');
    process.exit(1);
  }
  serverProcess = await startNextServer();
}

try {
  console.log(`Kiszolgalo: ${BASE}${serverProcess ? ' (next start)' : ' (mar futott)'}`);
  console.log('Konfiguraciok: 320 / 360 / 375 / 390 / 768 / 1024 / 1440 px szelesseg,');
  console.log('  320x256 = WCAG 1.4.10 reflow (1280 px @ 400% page zoom),');
  console.log('  200%    = WCAG 1.4.4 szovegnagyitas 1280x1024-en.');
  console.log('');

  await guarded('seo/geo', 'http', auditSeoAndAgentReadiness);
  console.log('SEO / GEO / Agent Readiness HTTP ellenorzes lefutott.');
  console.log('');

  const browser = await chromium.launch({ channel: 'chromium', headless: true });
  const context = await newContext(browser);
  await quietVisit(context);
  const page = await context.newPage();
  const messages = watchConsole(page);

  for (const path of [...PAGES, NOT_FOUND_PAGE]) {
    const marks: string[] = [];
    for (const config of CONFIGS) {
      const r = await guarded(path, config.label, () => auditPage(page, messages, path, config));
      marks.push(`${config.label}:${r ? `${r.revealed}/${r.reveals}` : 'HIBA'}`);
    }
    console.log(`${path.padEnd(24)} reveals  ${marks.join('  ')}`);
  }

  await context.close();

  console.log('');
  console.log('axe-core (WCAG 2.2 AA + best practice):');
  for (const path of [...PAGES, NOT_FOUND_PAGE]) {
    const counts = [];
    for (const width of [375, 1440]) {
      const found = await guarded(path, `axe ${width}`, () => auditAxe(browser, path, width));
      counts.push(`${width}:${found ?? 'HIBA'}`);
    }
    console.log(`${path.padEnd(24)} szabalysertes  ${counts.join('  ')}`);
  }

  console.log('');
  console.log('Mobil menu (nyitott fiok):');
  const menuContext = await newContext(browser);
  await quietVisit(menuContext);
  const menuPage = await menuContext.newPage();
  const menuMarks: string[] = [];
  for (const config of CONFIGS.filter((c) => c.width < 1024)) {
    const box = await guarded('/ (menu)', config.label, () => auditMobileDrawer(menuPage, config));
    menuMarks.push(`${config.label}:${box ? `${box.width}x${box.height}` : 'HIBA'}`);
  }
  console.log(`${'/ (menu)'.padEnd(24)} fiok     ${menuMarks.join('  ')}`);
  await guarded('/ (menu)', 'nav', () => auditDrawerNavigation(menuPage));
  await menuContext.close();

  console.log('');
  console.log('Kozlemeny dialogus es velemeny-korhinta:');
  await guarded('/ (kozlemeny)', '390', () => auditNotice(browser));
  await guarded('/ (velemenyek)', '1440', () => auditCarousel(browser));

  console.log('');
  console.log('JavaScript nelkul:');
  for (const path of PAGES) {
    const r = await guarded(path, 'no-JS', () => auditWithoutScript(browser, path));
    console.log(`${path.padEnd(24)} ${r ? `${r.total - r.hidden}/${r.total}` : 'HIBA'} reveal elem lathato`);
  }

  await browser.close();
} finally {
  serverProcess?.kill();
}

console.log('');
if (problems.length === 0) {
  console.log('Minden ellenorzes rendben.');
} else {
  console.log(`${problems.length} problema:`);
  for (const p of problems) {
    console.log(`  [${p.config}] ${p.page}  ${p.issue}`);
  }
  process.exitCode = 1;
}
