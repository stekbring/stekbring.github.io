// Delat tillstånd mellan vyerna
export const state = {
  lists: [],          // mina listor (live)
  inbox: [],          // notiser (live)
  currentListId: null,
  listsReady: false,
};
export const hooks = {
  renderNav: () => {},
  addWish: () => {},
};
export const go = (h) => { if (location.hash === h) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = h; };
export const genitive = (name) => (/[sxz]$/i.test(name || '') ? name : (name || '') + 's');
