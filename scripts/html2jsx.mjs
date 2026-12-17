#!/usr/bin/env node
// Converts each Stitch-exported code.html page into a React component.
// Strategy: parse the <body>, strip the Tailwind CDN / font-loader
// boilerplate (that moves to index.html / index.css once, globally),
// keep every bit of markup as-is (just class->className etc.), and
// move each page's bespoke inline <script> into a useEffect so its
// original vanilla-DOM logic (querySelector, classList, etc.) keeps
// working unchanged against the React-rendered DOM.
import { Parser } from "htmlparser2";
import { DomHandler } from "domhandler";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const VOID_ELEMENTS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr",
]);

const ATTR_RENAME = {
  class: "className",
  for: "htmlFor",
  tabindex: "tabIndex",
  readonly: "readOnly",
  maxlength: "maxLength",
  autofocus: "autoFocus",
  autocomplete: "autoComplete",
  crossorigin: "crossOrigin",
  contenteditable: "contentEditable",
  spellcheck: "spellCheck",
};

function escText(s) {
  // JSX text: curly braces, and bare '>' / '<' (htmlparser2 decoded
  // entities like "&gt;" back into literal characters, which the JSX
  // parser then rejects as bare text) all need escaping.
  return s.replace(/[{}<>]/g, (c) => `{'${c}'}`);
}

function attrsToJsx(attribs) {
  const parts = [];
  for (const [rawKey, rawVal] of Object.entries(attribs)) {
    let key = rawKey;
    if (key.startsWith("data-") || key.startsWith("aria-")) {
      // keep as-is
    } else if (ATTR_RENAME[key]) {
      key = ATTR_RENAME[key];
    } else if (key === "style") {
      // Stitch output never uses inline style="" in practice; if present,
      // leave as a string style is invalid JSX, so skip it defensively.
      continue;
    }
    const val = rawVal.replace(/"/g, "&quot;");
    parts.push(`${key}="${val}"`);
  }
  return parts.length ? " " + parts.join(" ") : "";
}

function serialize(nodes, depth = 0) {
  let out = "";
  for (const node of nodes) {
    if (node.type === "text") {
      const text = node.data;
      if (!text.trim()) continue;
      out += escText(text);
    } else if (node.type === "comment") {
      out += `{/*${node.data.replace(/\*\//g, "")}*/}`;
    } else if (node.type === "tag" || node.type === "script" || node.type === "style") {
      const tag = node.name;
      if (tag === "script") continue; // handled separately by caller
      const attrs = attrsToJsx(node.attribs || {});
      if (VOID_ELEMENTS.has(tag)) {
        out += `<${tag}${attrs} />`;
        continue;
      }
      const inner = serialize(node.children || [], depth + 1);
      out += `<${tag}${attrs}>${inner}</${tag}>`;
    }
  }
  return out;
}

function parseHtml(html) {
  return new Promise((resolve, reject) => {
    const handler = new DomHandler((err, dom) => {
      if (err) reject(err);
      else resolve(dom);
    });
    const parser = new Parser(handler, { decodeEntities: true });
    parser.end(html);
  });
}

function findAll(nodes, pred, out = []) {
  for (const n of nodes) {
    if (pred(n)) out.push(n);
    if (n.children) findAll(n.children, pred, out);
  }
  return out;
}

function findOne(nodes, pred) {
  const r = findAll(nodes, pred);
  return r[0];
}

export async function convertPage(srcPath, componentName) {
  const html = readFileSync(srcPath, "utf8");
  const dom = await parseHtml(html);

  const body = findOne(dom, (n) => n.type === "tag" && n.name === "body");
  if (!body) throw new Error(`no <body> in ${srcPath}`);

  // title, for completeness / document.title side-effect
  const titleNode = findOne(dom, (n) => n.type === "tag" && n.name === "title");
  const titleText = titleNode ? (titleNode.children[0]?.data || "") : "";

  // Collect every <script> that is NOT the tailwind config loader.
  const scripts = findAll(body.children, (n) => n.type === "script" || n.name === "script")
    .map((n) => (n.children && n.children[0] && n.children[0].data) || "")
    .filter(Boolean)
    .join("\n\n");

  const bodyChildrenNoScript = body.children.filter((n) => n.name !== "script");
  const jsxBody = serialize(bodyChildrenNoScript);

  const hasEffect = scripts.trim().length > 0;

  const file = `import { useEffect } from "react";
import { useMotionLayer } from "../motion/useMotionLayer.js";

export default function ${componentName}() {
  useMotionLayer();

  useEffect(() => {
    document.title = ${JSON.stringify(titleText || componentName)};
  }, []);
${hasEffect ? `
  useEffect(() => {
${scripts
  .split("\n")
  .map((l) => "    " + l)
  .join("\n")}
  }, []);
` : ""}
  return (
    <>
${jsxBody}
    </>
  );
}
`;

  return file;
}

async function main() {
  const [srcPath, outPath, componentName] = process.argv.slice(2);
  const jsx = await convertPage(srcPath, componentName);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, jsx, "utf8");
  console.log("wrote", outPath);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
