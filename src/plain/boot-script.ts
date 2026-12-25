// Runs in <head> before the first paint:
// - `data-js` tells CSS that scripting is on, which is what shows the motion switch;
// - a saved "always reduce" choice becomes `data-motion="reduce"` at once, so nothing flashes
//   (feature 01, data-model.md › Reduced-motion choice);
// - a provisional `data-view` (plain or universe), so the hero stage takes its height before
//   paint and nothing shifts (feature 02, research R4 step 1, D-062). The real device check runs
//   later; the mode store then owns `data-view`;
// - `data-touched` on the first scroll, press or key: someone is reading, so a shared link's page
//   keeps the screen (feature 004, contracts/routes.md › The page wins).
// Blocked storage throws; the device setting and "no choice" then apply, with no error.
import { VIEW_KEY } from '../state/view-choice.ts'

export const MOTION_KEY = 'sp:motion'

// universe only on the home page, with WebGL2, unless plain view is remembered; data saver or a
// 2G connection keeps it plain unless the universe was chosen before (D-059).
export const BOOT_SCRIPT = `(function(){var d=document.documentElement,v='plain',s=null;d.setAttribute('data-js','');try{if(localStorage.getItem('${MOTION_KEY}')==='reduce')d.setAttribute('data-motion','reduce');s=localStorage.getItem('${VIEW_KEY}')}catch(e){}if(s!=='plain'&&location.pathname==='/'&&'WebGL2RenderingContext' in window){var c=navigator.connection,w=c&&(c.saveData===true||c.effectiveType==='slow-2g'||c.effectiveType==='2g');if(!w||s==='universe')v='universe'}d.setAttribute('data-view',v);['scroll','pointerdown','keydown'].forEach(function(t){addEventListener(t,function(){d.setAttribute('data-touched','')},{once:true,passive:true,capture:true})})})()`
