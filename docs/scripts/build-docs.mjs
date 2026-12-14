import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DOCS_DIR = path.resolve(__dirname, "..");
const SRC_ROOT = path.join(DOCS_DIR, "src");
const ASSETS_DIR = path.join(DOCS_DIR, "src", "assets");
const BUILD_DIR = path.join(DOCS_DIR, "build");
const TEMPLATES_DIR = path.join(DOCS_DIR, "templates");
const I18N_DIR = path.join(TEMPLATES_DIR, "i18n");
const DEFAULT_LANG = "en";
// Folders under docs/src/ that are never languages or page sources.
const RESERVED_DIRS = new Set(["assets", "private"]);

function isIgnoredName(name) {
  return name.startsWith("_") || name.startsWith(".");
}

function stripFirstH1(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const idx = lines.findIndex((l) => /^#\s+/.test(l));
  if (idx === -1) return { title: null, body: markdown };

  const title = lines[idx].replace(/^#\s+/, "").trim() || null;
  const bodyLines = lines.slice(0, idx).concat(lines.slice(idx + 1));

  while (bodyLines.length && bodyLines[0].trim() === "") bodyLines.shift();
  return { title, body: bodyLines.join("\n") };
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function listMarkdownFiles(dir) {
  const out = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const ent of entries) {
    if (isIgnoredName(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      out.push(...(await listMarkdownFiles(p)));
    } else if (ent.isFile() && ent.name.toLowerCase().endsWith(".md")) {
      out.push(p);
    }
  }
  return out;
}

// Languages are the folders under docs/src/ that contain at least one page.
async function detectLanguages() {
  let entries = [];
  try {
    entries = await fs.readdir(SRC_ROOT, { withFileTypes: true });
  } catch (err) {
    if (err?.code !== "ENOENT") throw err;
    return [];
  }

  const langs = [];
  for (const ent of entries) {
    if (!ent.isDirectory()) continue;
    if (isIgnoredName(ent.name) || RESERVED_DIRS.has(ent.name)) continue;
    const files = await listMarkdownFiles(path.join(SRC_ROOT, ent.name));
    if (files.length > 0) langs.push(ent.name);
  }

  return langs.sort((a, b) => {
    if (a === DEFAULT_LANG) return -1;
    if (b === DEFAULT_LANG) return 1;
    return a.localeCompare(b, "en");
  });
}

async function copyDir(srcDir, destDir) {
  const entries = await fs.readdir(srcDir, { withFileTypes: true });
  await ensureDir(destDir);
  for (const ent of entries) {
    const src = path.join(srcDir, ent.name);
    const dest = path.join(destDir, ent.name);
    if (ent.isDirectory()) {
      await copyDir(src, dest);
    } else if (ent.isFile()) {
      await fs.copyFile(src, dest);
    }
  }
}

function sanitizeSegment(seg) {
  return seg
    .trim()
    .replaceAll(" ", "-")
    .replace(/[^\w.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

// Order prefix: "03-" for a page, "03.01-" for a sub-page of "03-…" (ADR 0003, 0008).
// Used for sorting and pairing only, never in URLs.
const ORDER_PREFIX = /^(\d+)(?:\.(\d+))?-/;
// Starts like an order prefix but is not one: "02.01.01-", "02.-".
const LOOKS_LIKE_PREFIX = /^\d[\d.]*-/;

function stripOrderPrefix(seg) {
  return seg.replace(ORDER_PREFIX, "");
}

// Order numbers of a page from its file name: [2] for "02-x.md", [2, 1] for "02.01-x.md",
// null without a prefix.
function orderOf(sourceRel) {
  const name = path.basename(sourceRel);
  const m = name.match(ORDER_PREFIX);
  if (!m) {
    if (LOOKS_LIKE_PREFIX.test(name)) {
      throw new Error(`Bad order prefix in "${sourceRel}": use NN- or NN.MM-`);
    }
    return null;
  }
  return m[2] === undefined ? [Number(m[1])] : [Number(m[1]), Number(m[2])];
}

// Numbers first, the shorter first when one is a prefix of the other ([2] < [2, 1] < [2, 10] < [3]);
// pages without prefix after all others; ties by source path.
function comparePages(a, b) {
  if (a.order && b.order) {
    const n = Math.min(a.order.length, b.order.length);
    for (let i = 0; i < n; i++) {
      if (a.order[i] !== b.order[i]) return a.order[i] - b.order[i];
    }
    if (a.order.length !== b.order.length) return a.order.length - b.order.length;
  } else if (a.order || b.order) {
    return a.order ? -1 : 1;
  }
  return a.sourceRel.localeCompare(b.sourceRel, "en", { numeric: true });
}

// Links each sub-page ([NN, MM]) to its parent: the page [NN] in the same folder. Pages must be
// sorted, so children come in order.
function linkParents(pages) {
  const topLevel = new Map();
  for (const p of pages) {
    if (p.order?.length === 1) topLevel.set(`${path.dirname(p.sourceRel)}:${p.order[0]}`, p);
  }
  for (const p of pages) {
    if (p.order?.length !== 2) continue;
    const parent = topLevel.get(`${path.dirname(p.sourceRel)}:${p.order[0]}`);
    if (!parent) {
      const nn = String(p.order[0]).padStart(2, "0");
      throw new Error(`Sub-page "${p.sourceRel}" has no parent page "${nn}-…"`);
    }
    p.parent = parent;
    parent.children.push(p);
  }
}

// Key that pairs a page with its translations: folder plus order prefix, so
// "01-what-the-toolbox-does.md" (en) pairs with "01-que-fait-la-boite-a-outils.md" (fr),
// and "02.01-…" with "02.01-…". Each language's Claude Doc has the same tabs in the same
// order (ADR 0004, 0007, 0008). A file without an order prefix pairs on its full relative path.
function pageKey(sourceRel) {
  const prefix = path.basename(sourceRel).match(ORDER_PREFIX);
  if (!prefix) return sourceRel;
  return path.join(path.dirname(sourceRel), prefix[0].slice(0, -1));
}

// Interface text (not page content) for one language: en.json, overridden key by key
// by <lang>.json when it exists. Values are trusted HTML written in this repo.
async function loadStrings(lang) {
  const read = async (name) => {
    const file = path.join(I18N_DIR, `${name}.json`);
    let raw;
    try {
      raw = await fs.readFile(file, "utf8");
    } catch (err) {
      if (err?.code === "ENOENT") return null;
      throw err;
    }
    try {
      return JSON.parse(raw);
    } catch (err) {
      throw new Error(`Invalid JSON in ${path.relative(process.cwd(), file)}: ${err.message}`);
    }
  };
  const base = await read(DEFAULT_LANG);
  if (!base) throw new Error(`Missing ${path.relative(process.cwd(), I18N_DIR)}/${DEFAULT_LANG}.json`);
  const own = lang === DEFAULT_LANG ? null : await read(lang);
  return { ...base, ...(own ?? {}) };
}

// Replaces every {{t:key}} with its interface string. An unknown key fails the build.
function fillStrings(html, strings) {
  return html.replace(/\{\{t:([\w-]+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(strings, key)) throw new Error(`Missing interface string "${key}"`);
    return strings[key];
  });
}

function toOutputRelPath(langSrcDir, inputPath) {
  const rel = path.relative(langSrcDir, inputPath);
  const dir = path.dirname(rel);
  const base = path.basename(rel, path.extname(rel));

  const outDir =
    dir && dir !== "."
      ? dir
          .split(path.sep)
          .map((seg) => sanitizeSegment(stripOrderPrefix(seg)))
          .join(path.sep)
      : "";

  const outFile = `${sanitizeSegment(stripOrderPrefix(base)) || "page"}.html`;
  return outDir ? path.join(outDir, outFile) : outFile;
}

function escapeHtml(s) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// Replaces every {{name}} in one pass, so text inserted for one placeholder (a page title,
// the content) is never scanned for another. An unknown name fails the build.
function fillPlaceholders(html, values) {
  return html.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!Object.hasOwn(values, name)) throw new Error(`Unknown template placeholder "{{${name}}}"`);
    return values[name];
  });
}

// Tables: wrapped in a box that scrolls sideways if needed; each body cell carries its
// column heading in data-l, shown above the cell when the table is stacked on phones.
marked.use({
  renderer: {
    table(token) {
      const labels = token.header.map((cell) =>
        escapeHtml(this.parser.parseInline(cell.tokens, this.parser.textRenderer)),
      );
      const cell = (c, tag, i) => {
        const align = c.align ? ` align="${c.align}"` : "";
        const label = tag === "td" ? ` data-l="${labels[i] ?? ""}"` : "";
        return `<${tag}${align}${label}>${this.parser.parseInline(c.tokens)}</${tag}>`;
      };
      const head = `<tr>${token.header.map((c, i) => cell(c, "th", i)).join("")}</tr>`;
      const rows = token.rows
        .map((row) => `<tr>${row.map((c, i) => cell(c, "td", i)).join("")}</tr>`)
        .join("\n");
      const body = rows ? `<tbody>\n${rows}\n</tbody>\n` : "";
      return `<div class="table-wrap"><table class="stack">\n<thead>${head}</thead>\n${body}</table></div>\n`;
    },
  },
});

// Captions (ADR 0009): a quote whose whole text is in italics, right under a paragraph that holds
// only an image, is that image's caption. renderMarkdown() turns the pair into one "figure" token.
marked.use({
  extensions: [
    {
      name: "figure",
      renderer(token) {
        const image = this.parser.parseInline(token.image.tokens);
        const caption = this.parser.parseInline(token.caption.tokens);
        return `<figure>${image}<figcaption>${caption}</figcaption></figure>\n`;
      },
    },
  ],
});

// The one token in a list, ignoring blank lines and whitespace; null if there are several.
function onlyToken(tokens = []) {
  const real = tokens.filter((t) => t.type !== "space" && !(t.type === "text" && !t.raw.trim()));
  return real.length === 1 ? real[0] : null;
}

function renderMarkdown(markdown) {
  const tokens = marked.lexer(markdown);
  for (let i = 0; i < tokens.length; i++) {
    const para = tokens[i];
    if (para.type !== "paragraph" || onlyToken(para.tokens)?.type !== "image") continue;
    let j = i + 1;
    while (tokens[j]?.type === "space") j++;
    const quote = tokens[j];
    if (quote?.type !== "blockquote") continue;
    const inner = onlyToken(quote.tokens);
    const em = inner?.type === "paragraph" ? onlyToken(inner.tokens) : null;
    if (em?.type !== "em") continue;
    tokens.splice(i, j - i + 1, { type: "figure", raw: para.raw + quote.raw, image: para, caption: em });
  }
  return marked.parser(tokens);
}

function toHref(fromRelPath, toRelPath) {
  const fromDir = path.dirname(fromRelPath);
  const rel = path.relative(fromDir === "." ? "" : fromDir, toRelPath);
  return rel.startsWith(".") ? rel : `./${rel}`;
}

// A page is an SNT step when its title starts with a number: "1. Data…" or "1) Data…".
const STEP_TITLE = /^(\d+)[.)]\s+/;

function stepNumber(page) {
  return page.title.match(STEP_TITLE)?.[1] ?? null;
}

// A page with sub-pages and its sub-pages belong to the steps too (ADR 0008).
function isStepPage(page) {
  return Boolean(stepNumber(page) || page.parent || page.children.length);
}

// Sidebar groups: pages before the first step ("start"), from the first to the last step
// ("steps"), after the last step ("help"). No step at all: one "start" group.
function navGroups(pages) {
  const stepIndexes = pages.flatMap((p, i) => (isStepPage(p) ? [i] : []));
  if (stepIndexes.length === 0) return [{ key: "start", pages }];
  const first = stepIndexes[0];
  const last = stepIndexes.at(-1);
  return [
    { key: "start", pages: pages.slice(0, first) },
    { key: "steps", pages: pages.slice(first, last + 1) },
    { key: "help", pages: pages.slice(last + 1) },
  ].filter((g) => g.pages.length > 0);
}

// Text of a page's hexagon badge.
function navBadge(page, groupKey, isHome) {
  const step = stepNumber(page);
  if (step) return step;
  if (isHome) return "•";
  if (groupKey === "start") return "i";
  if (groupKey === "help") return "?";
  return "•";
}

const NAV_GROUP_STRING = { start: "navStart", steps: "navSteps", help: "navHelp" };

function renderSidebar({ pages, currentPage, homeRelPath, strings }) {
  const navLink = (p, badge) => {
    const current = p === currentPage ? ` aria-current="page"` : "";
    const href = toHref(currentPage.outputRelPath, p.outputRelPath);
    // The badge shows the step number, so the link text drops it; the H1 keeps it.
    const text = p.title.replace(STEP_TITLE, "") || p.title;
    return (
      `<a href="${escapeHtml(href)}"${current}>` +
      `<span class="hx" aria-hidden="true">${escapeHtml(badge)}</span>` +
      `<span class="nav__text">${escapeHtml(text)}</span></a>`
    );
  };

  return navGroups(pages)
    .map(({ key, pages: groupPages }) => {
      const headingId = `nav-${key}`;
      const items = groupPages
        // Sub-pages are listed under their parent, always open.
        .filter((p) => !p.parent)
        .map((p) => {
          const link = navLink(p, navBadge(p, key, p.outputRelPath === homeRelPath));
          if (p.children.length === 0) return `<li>${link}</li>`;
          const sub = p.children
            .map((c) => `<li>${navLink(c, stepNumber(c) ?? "•")}</li>`)
            .join("\n");
          return `<li>${link}\n<ul class="nav__sub">\n${sub}\n</ul></li>`;
        })
        .join("\n");
      return (
        `<p class="nav__group" id="${headingId}">${strings[NAV_GROUP_STRING[key]]}</p>\n` +
        `<ul aria-labelledby="${headingId}">\n${items}\n</ul>`
      );
    })
    .join("\n");
}

// Header of a page other than the home page: a link to its parent for a sub-page, then its
// title, with the hexagon badge for steps.
function renderPageHeader(page) {
  const step = stepNumber(page);
  const parent = page.parent
    ? `<p class="page-parent"><a href="${escapeHtml(
        toHref(page.outputRelPath, page.parent.outputRelPath),
      )}">${escapeHtml(page.parent.title)}</a></p>`
    : "";
  const badge = step ? `<span class="hx hx--title" aria-hidden="true">${escapeHtml(step)}</span>` : "";
  return `<header class="page-head">${parent}${badge}<h1 class="page-title">${escapeHtml(page.title)}</h1></header>`;
}

// Links, not a <select>, so switching works without JavaScript.
function renderLanguageSwitch({ langs, currentLang, langToHref, label }) {
  // Only show the switcher when there is something to switch to.
  if (langs.length < 2) return "";

  const links = langs
    .map((lang) => {
      const href = langToHref[lang] ?? "./index.html";
      const current = lang === currentLang ? ` aria-current="true"` : "";
      const code = escapeHtml(lang);
      return `<a href="${escapeHtml(href)}" hreflang="${code}" lang="${code}"${current}>${escapeHtml(
        lang.toUpperCase(),
      )}</a>`;
    })
    .join("");

  return `<nav class="lang" aria-label="${escapeHtml(label)}">${links}</nav>`;
}

function redirectPage(url) {
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${url}">`;
}

async function main() {
  await fs.rm(BUILD_DIR, { recursive: true, force: true });
  await ensureDir(BUILD_DIR);

  const [pageTemplate, heroTemplate] = await Promise.all([
    fs.readFile(path.join(TEMPLATES_DIR, "page.html"), "utf8"),
    fs.readFile(path.join(TEMPLATES_DIR, "hero.html"), "utf8"),
  ]);

  await fs.copyFile(path.join(TEMPLATES_DIR, "styles.css"), path.join(BUILD_DIR, "styles.css"));
  await fs.copyFile(path.join(TEMPLATES_DIR, "site.js"), path.join(BUILD_DIR, "site.js"));

  // Copy static assets (e.g. images) into the build output.
  try {
    await copyDir(ASSETS_DIR, path.join(BUILD_DIR, "assets"));
  } catch (err) {
    if (err?.code !== "ENOENT") throw err;
  }

  const langs = await detectLanguages();
  const pagesByLang = new Map(); // lang -> pages[] (sorted, first = home)
  const pagesByLangAndKey = new Map(); // `${lang}:${pageKey}` -> page (pairs translations)

  for (const lang of langs) {
    const langSrcDir = path.join(SRC_ROOT, lang);
    const mdFiles = await listMarkdownFiles(langSrcDir);

    const pages = [];
    for (const file of mdFiles) {
      const raw = await fs.readFile(file, "utf8");
      const { title, body } = stripFirstH1(raw);
      const fallbackTitle = path.basename(file, path.extname(file));
      const sourceRel = path.relative(langSrcDir, file);

      pages.push({
        lang,
        inputPath: file,
        sourceRel,
        outputRelPath: toOutputRelPath(langSrcDir, file),
        title: title ?? fallbackTitle,
        markdownBody: body,
        order: orderOf(sourceRel),
        parent: null,
        children: [],
      });
    }

    // Order comes from the filename (numeric prefix), not from the title.
    pages.sort(comparePages);
    linkParents(pages);

    const outputs = new Set();
    for (const p of pages) {
      if (outputs.has(p.outputRelPath)) {
        throw new Error(
          `Two pages in "${lang}" map to the same output file: ${p.outputRelPath}`,
        );
      }
      outputs.add(p.outputRelPath);
    }

    pagesByLang.set(lang, pages);
    for (const p of pages) {
      const key = `${lang}:${pageKey(p.sourceRel)}`;
      const clash = pagesByLangAndKey.get(key);
      if (clash) {
        throw new Error(
          `Two pages in "${lang}" share an order prefix, so translations cannot be paired: ` +
            `${clash.sourceRel}, ${p.sourceRel}`,
        );
      }
      pagesByLangAndKey.set(key, p);
    }
  }

  // Build each language into docs/build/<lang>/
  for (const lang of langs) {
    const pages = pagesByLang.get(lang);
    const strings = await loadStrings(lang);
    const template = fillStrings(pageTemplate, strings);
    const hero = fillStrings(heroTemplate, strings);
    const langOutDir = path.join(BUILD_DIR, lang);
    await ensureDir(langOutDir);

    // The first page in sort order is the home page; the banner's "Start" button opens the second.
    const homeRelPath = pages[0].outputRelPath;
    const startRelPath = (pages[1] ?? pages[0]).outputRelPath;

    for (const page of pages) {
      const isHome = page.outputRelPath === homeRelPath;
      const sidebar = renderSidebar({ pages, currentPage: page, homeRelPath, strings });

      const langToHref = {};
      for (const otherLang of langs) {
        const other = pagesByLangAndKey.get(
          `${otherLang}:${pageKey(page.sourceRel)}`,
        );
        const otherHome = pagesByLang.get(otherLang)[0].outputRelPath;
        const targetRel = other?.outputRelPath ?? otherHome;

        const fromLangPage = path.join(lang, page.outputRelPath);
        const toLangPage = path.join(otherLang, targetRel);
        langToHref[otherLang] = toHref(fromLangPage, toLangPage);
      }

      const languageSwitch = renderLanguageSwitch({
        langs,
        currentLang: lang,
        langToHref,
        label: strings.language,
      });

      const contentHtml = renderMarkdown(page.markdownBody);

      const outFileAbs = path.join(langOutDir, page.outputRelPath);
      await ensureDir(path.dirname(outFileAbs));

      const fromPage = path.join(lang, page.outputRelPath);
      const href = (to) => escapeHtml(toHref(fromPage, to));

      // Browser tab: the site name on the home page, "<page> · <site>" elsewhere.
      const pageTitle = isHome ? strings.siteName : `${page.title} · ${strings.siteName}`;

      // Home: the banner. Other pages: their title as H1.
      const heroHtml = isHome
        ? fillPlaceholders(hero, {
            startHref: escapeHtml(toHref(page.outputRelPath, startRelPath)),
          })
        : renderPageHeader(page);

      const html = fillPlaceholders(template, {
        htmlLang: escapeHtml(lang),
        pageTitle: escapeHtml(pageTitle),
        sidebar,
        hero: heroHtml,
        content: contentHtml,
        homeHref: escapeHtml(toHref(page.outputRelPath, homeRelPath)),
        cssHref: href("styles.css"),
        jsHref: href("site.js"),
        logoHref: href(path.join("assets", "logo-white.svg")),
        faviconHref: href(path.join("assets", "logo-mark.svg")),
        languageSwitch,
      });

      await fs.writeFile(outFileAbs, html, "utf8");
    }

    // Language index.html redirects to the home page (avoids relative-path issues).
    const homeUrl = `./${encodeURI(homeRelPath.split(path.sep).join("/"))}`;
    await fs.writeFile(
      path.join(langOutDir, "index.html"),
      redirectPage(homeUrl),
      "utf8",
    );
  }

  // Root index.html redirects to the default language, or the first one that exists.
  const rootIndex =
    langs.length === 0
      ? `<!doctype html><meta charset="utf-8"><title>SNT Toolbox Documentation</title><p>No pages yet.</p>`
      : redirectPage(`./${langs.includes(DEFAULT_LANG) ? DEFAULT_LANG : langs[0]}/index.html`);
  await fs.writeFile(path.join(BUILD_DIR, "index.html"), rootIndex, "utf8");

  process.stdout.write(
    `Built docs into ${path.relative(process.cwd(), BUILD_DIR)} ` +
      `(languages: ${langs.join(", ") || "none"}; pages: ${Array.from(
        pagesByLang.values(),
      ).reduce((n, p) => n + p.length, 0)})\n`,
  );
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exitCode = 1;
});
