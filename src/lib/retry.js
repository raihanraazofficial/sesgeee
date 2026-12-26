// The database can refuse for a while: a weak connection, or the free daily limit has been used up.
const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });
const visible = () => (document.hidden ? new Promise((done) => { document.addEventListener('visibilitychange', done, { once: true }); }) : null);

/** A few quick tries. For what somebody is waiting for and that has no saved copy. */
export async function persistently(ask, { wanted = () => true, pauses = [1000, 2000, 4000] } = {}) {
  for (const wait of [...pauses, null]) {
    try { return await ask(); } catch (error) {
      if (wait === null || !wanted() || error.code === 'permission-denied') throw error;
      await pause(wait);
      if (!wanted()) throw error;
    }
  }
  return undefined;
}

/** Goes on asking in the background, less and less often and only while the page is looked at. Undefined when nobody wants it any more. */
export async function keepTrying(ask, wanted = () => true) {
  for (let n = 0; n < 60; n += 1) {
    await pause(Math.min(60000, 5000 * 2 ** n));
    await visible();
    if (!wanted()) return undefined;
    try { return await ask(); } catch { /* not yet */ }
  }
  return undefined;
}
