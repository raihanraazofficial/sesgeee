// Tells Bing, Yandex, Naver and Seznam about every page. Run after a deploy: npm run indexnow
// The key is public by design; public/<key>.txt proves that the site sent the request.
const key = 'a48c2c1728186b656fd67d530f98b997';
const origin = (process.env.SITE_URL || 'https://sesgeee.vercel.app').replace(/\/$/, '');
const xml = await (await fetch(`${origin}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
const body = JSON.stringify({ host: new URL(origin).host, key, keyLocation: `${origin}/${key}.txt`, urlList });
// Asked one by one: the shared address api.indexnow.org is cut off on some networks.
await Promise.all(['www.bing.com', 'yandex.com', 'searchadvisor.naver.com', 'search.seznam.cz'].map(async (host) => {
  try {
    const r = await fetch(`https://${host}/indexnow`, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body, signal: AbortSignal.timeout(25000) });
    console.log(`${host}: ${r.ok ? `${urlList.length} pages accepted` : `refused, ${r.status}`}`);
    if (!r.ok) process.exitCode = 1;
  } catch (error) { console.log(`${host}: ${error.cause?.code || error.message}`); process.exitCode = 1; }
}));
