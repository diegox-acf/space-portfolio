// Runs in <head> before the first paint (data-model.md › Reduced-motion choice):
// - `data-js` tells CSS that scripting is on, which is what shows the motion switch;
// - a saved "always reduce" choice becomes `data-motion="reduce"` at once, so nothing flashes.
// Blocked storage throws; the device setting then applies, with no error.
export const MOTION_KEY = 'sp:motion'

export const BOOT_SCRIPT = `(function(){var d=document.documentElement;d.setAttribute('data-js','');try{if(localStorage.getItem('${MOTION_KEY}')==='reduce')d.setAttribute('data-motion','reduce')}catch(e){}})()`
