// Tells Bing, Yandex, Naver, Seznam and Yep about every page. Run after a deploy: npm run indexnow
// The key is public by design; public/<key>.txt proves that the site sent the request.
const key = 'a48c2c1728186b656fd67d530f98b997';
const origin = (process.env.SITE_URL || 'https://sesgeee.vercel.app').replace(/\/$/, '');
const xml = await (await fetch(`${origin}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(origin).host, key, keyLocation: `${origin}/${key}.txt`, urlList }),
});
console.log(`IndexNow: ${urlList.length} pages, answer ${response.status} ${await response.text()}`);
if (!response.ok) process.exitCode = 1;
