// Some 3D helpers expect a page. This gives them the little they use of it, before they load.
self.window = self;
self.document = {
  createElement: (tag) => (tag === 'canvas' ? new OffscreenCanvas(1, 1) : { style: {}, setAttribute() {}, appendChild() {} }),
  createElementNS: () => ({ style: {} }),
  querySelector: () => null, querySelectorAll: () => [],
  addEventListener() {}, removeEventListener() {}, body: { style: {} }, head: { appendChild() {} }, documentElement: { style: {} },
};
// Only while developing: the tool that swaps changed code in place expects these on the page
if (import.meta.env.DEV) { self.$RefreshReg$ = () => {}; self.$RefreshSig$ = () => (type) => type; }
