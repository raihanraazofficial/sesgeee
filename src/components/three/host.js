/**
 * What the scene needs to know about the page. The scene usually runs in a worker, where there is no page:
 * there these values arrive as messages (see worker.jsx). Without a worker, World.jsx fills them in directly.
 * `alone` means nothing else shares the thread, so the start needs no pauses.
 */
export const host = { still: false, scrolledAt: -1000, visible: true, alone: false, cursor: () => {} };
