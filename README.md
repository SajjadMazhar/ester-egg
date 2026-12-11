# creator-egg.js

A retro handheld-RPG style easter egg for any web app, shown on a little Java-phone style screen. VEERA drives out of SAJJAD'S LAB garage, Sajjad walks up the tree-lined street, a "!" pops over his head, and a classic dialog box types out who made the app. It needs no dependencies and no image files: all the art is drawn in code.

## Trigger
- Type `sajjad`, then press **Space**. Typing inside inputs and text areas doesn't count.
- From code: `window.showCreatorEgg()`

Controls: **Space / Enter / A / click / NEXT or OK key** go to the next line, **Esc / EXIT / ✕** closes it, **M** turns sound on or off.

## Install

**Plain HTML / Electron**
```html
<script src="creator-egg.js"></script>
```

**React / Vue / any bundler**
```js
import './creator-egg.js';           // registers the trigger + window.showCreatorEgg
// or
const CreatorEgg = require('./creator-egg.js');
CreatorEgg.show();
```

## Options
```js
CreatorEgg.config({
  secret: 'sajjad',            // word to type before Space
  name: 'Sajjad',              // dialog name tag + "<NAME>'S LAB" sign
  location: "CREATOR'S STREET", // location pop-up shown at the start
  lines: [                     // strings, or objects with optional effects
    "Hi, it's Sajjad!",
    { text: 'VEERA says hi. Well... she blinks.', lights: 'blink' },
    { text: 'Bye!', pose: 'wave' }
  ],
  sound: true,
  allowInInputs: false,        // true = trigger works even while typing in a field
  listen: true                 // false = turn off the keyboard trigger (API only)
});
```

API: `show(opts?)`, `close()`, `config(opts)`, `listen(bool)`, `isOpen()`.

Dialog text uses a built-in pixel font (ASCII only), 35 characters per row and 2 rows per page. Longer lines go onto extra pages automatically.
