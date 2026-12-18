// Site settings. `launched` is the one launch setting (FR-025): while it is false, every page asks
// search engines not to list it. Feature 12 turns it on.
export const site = {
  // A local address until the production address is set (T081).
  url: 'http://localhost:4173',
  launched: false,
} as const
