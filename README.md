# creator-egg.js

A retro handheld-RPG style easter egg for any web app, shown on a little Java-phone style screen.

**What it does:**
- VEERA drives out of SAJJAD'S LAB garage while Sajjad walks up a tree-lined street.
- A "!" pops over his head, and a classic dialog box types out who made the app.
- Viewers can then **explore the street**: walk around and talk to Sajjad, VEERA, the cat and the sign.
- They can also **walk into SAJJAD'S LAB** to find his GitHub, LinkedIn, portfolio and email.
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
   - **EXPLORE:** walk freely. Press A next to Sajjad, VEERA, the cat, the signpost, the cars, the trees or the lab to talk to them.
     - **Talking to VEERA** gets robot-speak ("Vee-ra! Vee-RAAA!", "Beep? Beep beep!") with her own beepy voice, blinking headlights and a little wiggle. Her lines rotate, and some come with a narrator's guess at what she means.
     - **Talking to Sajjad** opens a chat menu: ABOUT YOU, TECH STACK, TELL A JOKE, FUN FACT, KEEP EXPLORING and BYE. Each topic has several answers that rotate, his greeting changes every visit, and he remembers if you've been inside the lab.
     - Walk up into the open garage to **enter the lab**, and step on the door mat to go back outside.
   - **MY WORK:** only shown if you set `link`. Opens that URL in a new tab.
   - **BYE:** Sajjad says goodbye and waves, hops onto VEERA, and they drive off. Then the credits card shows.
3. **Inside the lab**, each item opens a link (OPEN / BACK):

   | Item | Opens |
   | --- | --- |
   | Desk PC | GitHub |
   | Wall TV | Portfolio website |
   | Cork board | LinkedIn |
   | Mail tray | Email (one choice per address) |

   Everything else has a line when you press A: the bookshelf of coding books, the wall clock (it shows the real time), the coffee machine, the kanban board, a second desk with a laptop running tests and a rubber duck, the home server, a bug scurrying across the floor, VEERA's dock, the arcade cabinet, the beanbag with a laptop, and the plants. A neon `</>` sign glows on the wall. Items with no link set show a fallback line instead.
4. Birds fly over, a cat sits and blinks, and VEERA's LiDAR sends out scan pulses.
5. The scene follows the viewer's local time: day, evening tint, or night with lit windows and brighter headlights.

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
  veera: [                        // VEERA's robot-speak; each entry: a string or array of lines
    ['Vee-ra! Vee-RAAA!'],
    ['Bip... bip...', { text: '(She is scanning you.)', speaker: '' }]   // speaker '' = narration
  ],
  chat: {                         // Sajjad's chat topics; each list you pass replaces that list (entry: string or array of lines)
    greetings: ['Hey again! What can I do for you?'],
    about: [["I'm Sajjad, a software developer.", 'I like turning ideas into apps.']],
    stack: [['Mostly JavaScript and TypeScript.']],
    jokes: [['Why do programmers prefer dark mode?', 'Because light attracts bugs!']],
    facts: ['This whole game is one JavaScript file.']
  },
  profiles: {                     // links found inside the lab
    github: 'https://github.com/SajjadMazhar',
    linkedin: 'https://www.linkedin.com/in/sajjadmazhar',
    website: 'https://sajjadmazhar.github.io/portfolio_v2.0/',
    email: ['sajjadmazharjr@gmail.com', 'mazharsajjad686@gmail.com']  // string or array
  },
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
npm test        # runs test/test.html in headless Chrome (41 checks)
```
