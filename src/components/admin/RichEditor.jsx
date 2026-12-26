import React, { useMemo, useRef, useState } from 'react';
import ReactQuill, { Quill } from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { sanitize } from '../ArticleContent';
import Modal from '../Modal';

window.katex = katex; // Quill's formula button looks for this

const FONTS = ['serif', 'monospace', 'helvetica', 'arial', 'georgia', 'times-new-roman', 'courier-new'];
const SIZES = ['8px', '10px', '12px', '14px', '16px', '18px', '20px', '24px', '32px', '42px', '54px', '68px', '84px', '98px'];
const Font = Quill.import('formats/font');
Font.whitelist = FONTS;
Quill.register(Font, true);
const Size = Quill.import('attributors/style/size');
Size.whitelist = SIZES;
Quill.register(Size, true);

// Quill 1 drops any HTML it does not know. This block keeps tables, PDFs and video files intact.
const BlockEmbed = Quill.import('blots/block/embed');
class HtmlBlock extends BlockEmbed {
  static create(html) {
    const node = super.create();
    node.setAttribute('contenteditable', 'false');
    node.innerHTML = sanitize(html);
    return node;
  }
  static value(node) { return node.innerHTML; }
}
HtmlBlock.blotName = 'htmlBlock';
HtmlBlock.tagName = 'div';
HtmlBlock.className = 'html-block';
Quill.register(HtmlBlock, true);

const Delta = Quill.import('delta');
const keepHtml = (node) => new Delta().insert({ htmlBlock: node.outerHTML });

const FORMATS = ['header', 'font', 'size', 'bold', 'italic', 'underline', 'strike', 'color', 'background', 'script', 'list', 'bullet', 'indent', 'align', 'blockquote', 'code-block', 'link', 'image', 'video', 'formula', 'htmlBlock'];
const TOOLBAR = [
  [{ header: [1, 2, 3, 4, 5, 6, false] }], [{ font: [false, ...FONTS] }, { size: [false, ...SIZES] }],
  ['bold', 'italic', 'underline', 'strike'], [{ color: [] }, { background: [] }], [{ script: 'sub' }, { script: 'super' }],
  [{ list: 'ordered' }, { list: 'bullet' }], [{ indent: '-1' }, { indent: '+1' }], [{ align: [] }],
  ['blockquote', 'code-block'], ['link', 'image', 'video', 'formula'], ['table', 'pdf'], ['clean'],
];

const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tableHtml = (rows) => `<table><thead><tr>${rows[0].map((c) => `<th>${escape(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${escape(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const readTable = (table) => {
  const rows = [...table.rows].map((r) => [...r.cells].map((c) => c.textContent.trim()));
  const width = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => [...r, ...Array(width - r.length).fill('')]);
};
const blank = (rows, cols) => Array.from({ length: rows }, () => Array(cols).fill(''));

const LINKS = {
  image: { title: 'Insert image', label: 'Image link', extra: 'Description', hint: 'Upload the photo to a site such as ibb.co or postimages.org and paste its direct link.' },
  video: { title: 'Insert video', label: 'Video link', hint: 'YouTube, Vimeo or a direct .mp4 link.' },
  pdf: { title: 'Insert PDF', label: 'PDF link', extra: 'Title', hint: 'For Google Drive, set sharing to "Anyone with the link".' },
  formula: { title: 'Insert formula', label: 'LaTeX', hint: 'Example: V_{base} = \\frac{V_{line}}{\\sqrt{3}}' },
};

function TableDialog({ initial, onSave, onClose }) {
  const [rows, setRows] = useState(initial);
  const cols = rows[0].length;
  const edit = (r, c, v) => setRows(rows.map((row, i) => (i === r ? row.map((cell, j) => (j === c ? v : cell)) : row)));
  return (
    <Modal title="Table" onClose={onClose} nested>
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" disabled={rows.length >= 40} onClick={() => setRows([...rows, Array(cols).fill('')])}>Add row</button>
          <button type="button" className="btn-secondary" disabled={rows.length <= 2} onClick={() => setRows(rows.slice(0, -1))}>Remove last row</button>
          <button type="button" className="btn-secondary" disabled={cols >= 10} onClick={() => setRows(rows.map((r) => [...r, '']))}>Add column</button>
          <button type="button" className="btn-secondary" disabled={cols <= 1} onClick={() => setRows(rows.map((r) => r.slice(0, -1)))}>Remove last column</button>
        </div>
        <div className="overflow-x-auto"><table><tbody>
          {rows.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c} className="p-1"><input aria-label={`Row ${r + 1}, column ${c + 1}`} placeholder={r === 0 ? 'Heading' : ''} className={`field min-w-[130px] ${r === 0 ? 'bg-primary-50 font-semibold' : ''}`} value={cell} onChange={(e) => edit(r, c, e.target.value)} /></td>)}</tr>)}
        </tbody></table></div>
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button type="button" className="btn-primary" onClick={() => onSave(rows)}>Save table</button></div>
      </div>
    </Modal>
  );
}

function LinkDialog({ kind, onSave, onClose }) {
  const [value, setValue] = useState('');
  const [extra, setExtra] = useState('');
  const spec = LINKS[kind];
  const valid = kind === 'formula' ? value.trim() : /^https?:\/\/\S+$/i.test(value.trim());
  const save = () => valid && onSave(value.trim(), extra.trim());
  const onKeyDown = (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } };
  return (
    <Modal title={spec.title} onClose={onClose} nested small>
      <div className="space-y-4 p-5" onKeyDown={onKeyDown}>
        <label className="block"><span className="label">{spec.label}</span><input autoFocus className="field" value={value} onChange={(e) => setValue(e.target.value)} /><span className="mt-1.5 block text-sm text-gray-600">{spec.hint}</span></label>
        {spec.extra && <label className="block"><span className="label">{spec.extra}</span><input className="field" value={extra} onChange={(e) => setExtra(e.target.value)} /></label>}
        {kind === 'formula' && value && <div className="overflow-x-auto rounded-lg bg-primary-50 p-4" dangerouslySetInnerHTML={{ __html: katex.renderToString(value, { throwOnError: false }) }} />}
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button type="button" className="btn-primary" disabled={!valid} onClick={save}>Insert</button></div>
      </div>
    </Modal>
  );
}

export default function RichEditor({ value, onChange }) {
  const quillRef = useRef(null);
  const [dialog, setDialog] = useState(null); // { kind, index, rows?, replace? }

  const modules = useMemo(() => {
    const open = (kind) => function handler() {
      setDialog({ kind, index: (this.quill.getSelection(true) || { index: this.quill.getLength() }).index });
    };
    return {
      toolbar: { container: TOOLBAR, handlers: Object.fromEntries(['image', 'video', 'pdf', 'formula', 'table'].map((k) => [k, open(k)])) },
      clipboard: { matchVisual: false, matchers: [['table', keepHtml], ['video', keepHtml], ['iframe', (node, delta) => (node.classList.contains('ql-video') ? delta : keepHtml(node))]] },
    };
  }, []);

  const insert = (type, content) => {
    const quill = quillRef.current.getEditor();
    if (dialog.replace) quill.deleteText(dialog.index, 1, 'user');
    quill.insertEmbed(dialog.index, type, content, 'user');
    quill.setSelection(dialog.index + 1, 0, 'silent');
    setDialog(null);
  };
  const saveLink = (url, extra) => {
    const { kind } = dialog;
    if (kind === 'formula') return insert('formula', url);
    if (kind === 'image') return insert('htmlBlock', `<img src="${escape(url)}" alt="${escape(extra)}">`);
    if (kind === 'pdf') {
      const src = url.includes('drive.google.com') ? url.replace(/\/(view|edit).*$/, '/preview') : url;
      return insert('htmlBlock', `<iframe src="${escape(src)}" title="PDF" loading="lazy"></iframe><p><a href="${escape(url)}" target="_blank">${escape(extra || 'Open the PDF')}</a></p>`);
    }
    const youtube = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]+)/);
    const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)) return insert('htmlBlock', `<video controls preload="metadata" src="${escape(url)}"></video>`);
    return insert('video', youtube ? `https://www.youtube.com/embed/${youtube[1]}` : vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : url);
  };
  const editTable = (e) => {
    const block = e.target.closest?.('.html-block');
    const table = block?.querySelector('table');
    if (!table) return;
    const quill = quillRef.current.getEditor();
    setDialog({ kind: 'table', index: quill.getIndex(Quill.find(block)), rows: readTable(table), replace: true });
  };

  return (
    <div className="rich-editor">
      <div onDoubleClick={editTable}>
        <ReactQuill ref={quillRef} theme="snow" value={value} onChange={(html, _, source) => source === 'user' && onChange(html)} modules={modules} formats={FORMATS} />
      </div>
      <p className="mt-2 text-sm text-gray-600">Add photos with the image button and a link. Pasted photos are stored inside the article, which has a 1 MB limit. Double-click a table to edit it.</p>
      {dialog?.kind === 'table' && <TableDialog initial={dialog.rows || blank(4, 3)} onClose={() => setDialog(null)} onSave={(rows) => insert('htmlBlock', tableHtml(rows))} />}
      {dialog && dialog.kind !== 'table' && <LinkDialog kind={dialog.kind} onClose={() => setDialog(null)} onSave={saveLink} />}
    </div>
  );
}
