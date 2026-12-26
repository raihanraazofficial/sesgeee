import React from 'react';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/common';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { toast } from 'react-toastify';

export const sanitize = (html) => DOMPurify.sanitize(html || '', {
  ADD_TAGS: ['iframe'],
  ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'scrolling', 'target'],
});

const renderMath = (doc) => {
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => {
    if (!/\\\(|\\\[/.test(node.data) || node.parentElement.closest('pre, code, .katex, .ql-formula')) return;
    const holder = doc.createElement('span');
    let last = 0;
    for (const match of node.data.matchAll(/\\\((.+?)\\\)|\\\[(.+?)\\\]/gs)) {
      holder.append(node.data.slice(last, match.index));
      const span = doc.createElement('span');
      span.innerHTML = katex.renderToString(match[1] ?? match[2], { throwOnError: false, displayMode: match[2] != null });
      holder.append(span);
      last = match.index + match[0].length;
    }
    if (last) { holder.append(node.data.slice(last)); node.replaceWith(holder); }
  });
};

const hasOnlyPhotos = (el) => el.tagName === 'IMG' || (el.matches('p, div, figure') && !!el.querySelector('img') && !el.textContent.trim() && !el.querySelector('iframe, video, table'));
const isBlank = (el) => !el.textContent.trim() && !el.querySelector('img, iframe, video, table, .ql-formula, .html-block') && !el.matches('img, iframe, video, hr');

/** All photos of the article. Two or more in a row leave the text, because the moving strip below it shows them. */
const collectPhotos = (doc) => {
  const caption = (img) => {
    const next = (img.closest('p, div, figure') || img).nextElementSibling;
    return img.alt || (next?.matches('p') && next.children.length === 1 && next.firstElementChild.tagName === 'EM' && next.textContent.length < 160 ? next.textContent.trim() : '');
  };
  const photos = [...doc.querySelectorAll('img')].map((img) => ({ src: img.getAttribute('src'), alt: caption(img) })).filter((p) => p.src);
  let row = [];
  const settle = () => {
    if (row.reduce((n, el) => n + (el.tagName === 'IMG' ? 1 : el.querySelectorAll('img').length), 0) > 1) row.forEach((el) => el.remove());
    row = [];
  };
  [...doc.body.children].forEach((el) => { if (hasOnlyPhotos(el)) row.push(el); else if (!isBlank(el)) settle(); });
  settle();
  return photos;
};

/** Cleans the stored HTML, adds highlighting and maths, and collects headings (and, with `strip`, the photos). */
export const prepare = (html, { strip } = {}) => {
  const doc = new DOMParser().parseFromString(sanitize(html), 'text/html');
  // A photo pasted while a heading was being written lands inside it and would stand beside the text. It goes below.
  doc.querySelectorAll(':is(h1, h2, h3, h4, h5, h6) img').forEach((img) => {
    const heading = img.closest('h1, h2, h3, h4, h5, h6'), line = doc.createElement('p');
    let last = heading;
    while (last.nextElementSibling?.dataset.moved) last = last.nextElementSibling;
    line.dataset.moved = 'yes'; line.append(img); last.after(line);
  });
  doc.querySelectorAll(':is(h1, h2, h3, h4, h5, h6)').forEach((el) => { if (isBlank(el)) el.remove(); });
  doc.querySelectorAll('[data-moved]').forEach((el) => el.removeAttribute('data-moved'));
  const photos = strip ? collectPhotos(doc) : [];
  doc.querySelectorAll('.ql-formula[data-value]').forEach((el) => {
    el.innerHTML = katex.renderToString(el.dataset.value, { throwOnError: false });
  });
  renderMath(doc);
  doc.querySelectorAll('pre').forEach((pre) => {
    const code = pre.textContent;
    const box = doc.createElement('div');
    box.className = 'code-block';
    box.innerHTML = `<pre>${hljs.highlightAuto(code).value}</pre><button type="button" class="copy-code no-print">Copy</button>`;
    pre.replaceWith(box);
  });
  doc.querySelectorAll('table').forEach((table) => {
    const box = doc.createElement('div');
    box.className = 'table-scroll';
    table.replaceWith(box);
    box.append(table);
  });
  doc.querySelectorAll('img').forEach((img) => { img.loading = 'lazy'; if (!img.hasAttribute('alt')) img.alt = ''; });
  doc.querySelectorAll('a[href^="http"]').forEach((a) => { a.target = '_blank'; a.rel = 'noopener noreferrer'; });
  const blank = (el) => el && !el.textContent.trim() && !el.querySelector('img, iframe, video, table, .ql-formula, .html-block');
  while (blank(doc.body.firstElementChild)) doc.body.firstElementChild.remove();
  while (blank(doc.body.lastElementChild)) doc.body.lastElementChild.remove();
  // Writers often use a bold line as a small heading. Treat it as one.
  doc.querySelectorAll('p').forEach((p) => {
    const only = p.children.length === 1 && p.firstElementChild;
    if (only && ['STRONG', 'B'].includes(only.tagName) && !p.querySelector('img') && only.textContent.trim() === p.textContent.trim() && p.textContent.trim().length > 0 && p.textContent.length < 90) p.classList.add('subhead');
  });
  const headings = [];
  doc.querySelectorAll('h1, h2, h3').forEach((el) => {
    const text = el.textContent.trim();
    if (!text) return;
    el.id = `section-${headings.length + 1}`;
    headings.push({ id: el.id, text });
  });
  return { html: doc.body.innerHTML, headings, photos };
};

/** Text written in the admin editor, already passed through prepare(). */
export default function ArticleContent({ html }) {
  const onClick = async (e) => {
    const button = e.target.closest('.copy-code');
    if (!button) return;
    try {
      await navigator.clipboard.writeText(button.previousElementSibling.textContent);
      toast.success('Code copied');
    } catch { toast.error('Copying was blocked by the browser'); }
  };
  return <div className="article" onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
}

export const toPlainText = (html) => {
  const doc = new DOMParser().parseFromString(sanitize(html), 'text/html');
  doc.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, tr, pre, blockquote, br').forEach((el) => el.after('\n'));
  return doc.body.textContent.replace(/\n{3,}/g, '\n\n').trim();
};
