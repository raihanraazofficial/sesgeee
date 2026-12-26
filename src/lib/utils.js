import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Address shown everywhere on the site and used by the contact and application buttons. */
export const CONTACT_EMAIL = 'nazmul.huda@bracu.ac.bd';

export const cn = (...inputs) => twMerge(clsx(inputs));

const pad = (n) => String(n).padStart(2, '0');

/** ISO date -> value for <input type="datetime-local">, in the viewer's own timezone. */
export const toLocalInput = (iso) => {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const formatDate = (value, options = { year: 'numeric', month: 'short', day: 'numeric' }) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-US', options);
};

/** Calendar dates are stored as UTC midnight, so they must be read back in UTC. */
export const formatDay = (value, options) =>
  formatDate(value, { year: 'numeric', month: 'short', day: 'numeric', ...options, timeZone: 'UTC' });

export const NEWS_CATEGORIES = { news: 'News', events: 'Events', upcoming_events: 'Upcoming Events' };

/** Links carry the first 6 characters of the document id: /news/WCGig8 */
const short = (id) => id.slice(0, 6);
export const newsUrl = (item) => `/news/${short(item.id)}`;
export const noteUrl = (item) => `/notes/${short(item.id)}`;
export const projectUrl = (item) => `/projects/${short(item.id)}`;
export const achievementUrl = (item) => `/achievements/${short(item.id)}`;

/** Finds the item for a link. Older links (/events/some-long-title-{id}) keep working. */
export const findByLink = (items, link) => {
  const last = link.split('-').pop();
  return items.find((i) => i.id === link || i.id === last) || (link.length >= 6 && items.find((i) => i.id.startsWith(link))) || null;
};

/** Research areas are linked by name: /research/microgrids-distributed-energy-systems */
export const slugify = (text) => (text || '').toLowerCase().replace(/&|\band\b/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const areaUrl = (area) => `/research/${slugify(area.title) || area.id}`;
export const findArea = (areas, link) => areas.find((a) => slugify(a.title) === link) || areas.find((a) => a.id === link) || null;

/** BRACU ID as typed by anyone ("2030 1001", "20301001") -> the form used in the register. */
export const studentId = (value) => (value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// Certificates are stored as {BRACU ID}-1, {BRACU ID}-2 and so on. That lets the public page open
// one person's certificates directly, without permission to list everybody's.
export const MAX_CERTIFICATES = 12;
export const certificateSlots = (id) => Array.from({ length: MAX_CERTIFICATES }, (_, i) => `${id}-${i + 1}`);

/** The same course name and cohort belong together, whatever the capitals and spaces. */
export const courseKey = ({ course_title, cohort }) => [course_title, cohort].map((v) => (v || '').trim().toLowerCase().replace(/\s+/g, ' ')).join(' | ');

/** Picks the next free slot, or says why this certificate cannot be added. */
export const newCertificateId = ({ student_id, course_title, cohort }, items) => {
  const id = studentId(student_id);
  if (id.length < 5 || id.length > 20) throw new Error(`"${student_id}" is not a usable ID`);
  const own = items.filter((c) => c.student_id === id);
  if (own.some((c) => courseKey(c) === courseKey({ course_title, cohort }))) throw new Error(`BRACU ID ${id} already has a certificate for "${[course_title, cohort].filter(Boolean).join(', ')}". Edit that one, or change the ID, course or cohort.`);
  const taken = new Set(own.map((c) => c.id));
  const slot = certificateSlots(id).find((s) => !taken.has(s));
  if (!slot) throw new Error(`${id} already has ${MAX_CERTIFICATES} certificates`);
  return slot;
};

export const download = (name, content, type) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** Small CSV parser that understands quoted cells. */
export const parseCsv = (text) => {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((v) => v.trim())).filter((r) => r.some(Boolean));
};

const rank = (item) => (item.display_order === '' || item.display_order == null ? Infinity : Number(item.display_order));
/** Display order first, then oldest first, then by id. */
export const byOrder = (a, b) => {
  const x = rank(a), y = rank(b);
  if (x !== y) return x - y;
  return new Date(a.created_at || 0) - new Date(b.created_at || 0) || String(a.id).localeCompare(String(b.id), undefined, { numeric: true });
};

/** Shrinks a chosen photo so it can be stored in the database next to its text. */
export const shrinkImage = async (file, limit = 130_000) => {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error('This image type cannot be read. Use JPG, PNG or WebP.'); }
  for (let side = 1200; side >= 400; side -= 200) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.7, 0.58]) {
      const data = canvas.toDataURL('image/webp', quality);
      if (data.length <= limit) return data;
    }
  }
  throw new Error('This photo is too detailed to store. Use an image link instead.');
};

// Vercel shrinks photos from these sites on the way to the visitor. Keep the list the same as "images" in vercel.json.
const RESIZED_HOSTS = ['images.unsplash.com', 'images.pexels.com', 'i.postimg.cc', 'i.ibb.co.com', 'i.ibb.co', 'raw.githubusercontent.com', 'ced.bracu.ac.bd'];
const onVercel = () => import.meta.env.PROD && !['localhost', '127.0.0.1'].includes(window.location.hostname);
/** Address of a smaller copy (400, 800 or 1200 pixels wide), or the original address where that is not available. */
export const resized = (src, width) => {
  // Smaller copies kept with the site. A missing one is no problem: Img then takes the original.
  if (width <= 800 && /^\/(areas|banners|events-photos|photos)\/[\w-]+\.webp$/.test(src || '')) return src.replace(/^\/([\w-]+)\//, '/$1/small/');
  if (!width || !/^https:/.test(src || '') || !onVercel()) return src;
  try { return RESIZED_HOSTS.includes(new URL(src).hostname) ? `/_vercel/image?url=${encodeURIComponent(src)}&w=${width}&q=75` : src; } catch { return src; }
};
