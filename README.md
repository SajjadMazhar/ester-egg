# creator-egg.js

A retro handheld-RPG style easter egg for any web app, shown on a little Java-phone style screen.

**What it does:**
- VEERA drives out of SAJJAD'S LAB garage while Sajjad walks up a tree-lined street.
- A "!" pops over his head, and a classic dialog box types out who made the app.
- Viewers can then **explore the street**: walk around and talk to Sajjad, VEERA, the cat and the sign.
- At the end Sajjad hops onto VEERA, they drive off, and a **credits card** rolls.

It has no dependencies and no image files. All the art and the chiptune music are generated in code.

## Triggers
- **Desktop:** type `sajjad`, then press **Space**. Typing inside inputs and text areas doesn't count.
- **Phone / tablet:** tap any element with the `data-creator-egg` attribute 7 times quickly, or long-press it.
  ```html
  <img src="logo.png" data-creator-egg alt="My App">
  ```
- **From code:** `window.showCreatorEgg()`

**Controls:**

| Action | Keys and buttons |
| --- | --- |
| Next / talk / choose | Space, Enter, A, click, or the NEXT / A buttons |
| Walk and move the choice cursor | Arrow keys or the on-screen D-pad |
| Close | Esc, EXIT, or ✕ |
| Sound and music on/off | M, or tap "SOUND" on the screen |

## What happens
1. A "CREATOR'S STREET" sign slides in, the garage opens, and VEERA drives out. Sajjad walks up, and a "!" pops over his head.
2. The opening lines play, then Sajjad asks **"Want to look around?"**:
   - **EXPLORE:** walk freely. Press A next to Sajjad, VEERA, the cat, the signpost, the cars, the trees or the lab to talk to them. Talk to Sajjad again to leave.
   - **MY WORK:** only shown if you set `link`. Opens that URL in a new tab.
   - **BYE:** Sajjad says goodbye and waves, hops onto VEERA, and they drive off. Then the credits card shows.
3. Birds fly over, a cat sits and blinks, and VEERA's LiDAR sends out scan pulses.
4. The scene follows the viewer's local time: day, evening tint, or night with lit windows and brighter headlights.

## Install

**Plain HTML / Electron**
```html
<script src="creator-egg.js"></script>
```

**React / Vue / any bundler**
```js
import './creator-egg.js';           // registers the triggers + window.showCreatorEgg
// or
const CreatorEgg = require('./creator-egg.js');
CreatorEgg.show();
```
TypeScript types come in `creator-egg.d.ts`.

## Options
```js
CreatorEgg.config({
  secret: 'sajjad',               // word to type before Space
  name: 'Sajjad',                 // dialog name tag, "<NAME>'S LAB" sign, credits
  location: "CREATOR'S STREET",   // location pop-up
  lines: [                        // opening lines: strings, or objects with effects
    'Oh! A wild user appeared!',
    { text: 'VEERA says hi. Well... she blinks.', lights: 'blink' }
  ],
  question: 'Want to look around?', // null/'' skips the choice + explore mode
  goodbye: { text: 'Thanks for using my app. Bye!', pose: 'wave' },
  link: 'https://your-site.example',   // optional: adds a "MY WORK" choice
  linkLabel: 'MY WORK',
  credits: {                      // credits card (empty fields are hidden)
    role: 'Creator & Developer',
    app: 'My Application',
    version: '1.0.0',
    website: 'your-site.example',
    email: ''
  },
  timeOfDay: 'auto',              // 'auto' | 'day' | 'evening' | 'night'
  sound: true,
  music: true,
  allowInInputs: false,           // true = secret word works while typing in a field
  listen: true,                   // false = turn off all triggers (API only)
  tapTarget: '[data-creator-egg]',// mobile trigger selector (null disables)
  taps: 7,
  longPress: true,
  longPressMs: 1200
});
```

Each line object can have:
- `text`
- `speaker`: the name tag. It defaults to `name`, and `''` hides the tag.
- `lights: 'blink'`
- `pose: 'wave'`

API: `show(opts?)`, `close()`, `config(opts)`, `listen(bool)`, `isOpen()`.

Dialog text uses a built-in pixel font (ASCII only), 35 characters per row and 2 rows per page. Longer lines go onto extra pages automatically.

## Tests
```sh
npm test        # runs test/test.html in headless Chrome (22 checks)
```
