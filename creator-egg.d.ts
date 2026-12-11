// Type definitions for creator-egg.js

declare namespace CreatorEgg {
  interface Line {
    text: string;
    /** Name tag shown above the dialog box. Defaults to `name`; '' hides the tag. */
    speaker?: string;
    /** Make VEERA's headlights blink during this line. */
    lights?: 'blink';
    /** Make Sajjad wave during this line. */
    pose?: 'wave';
  }

  interface Credits {
    role?: string;
    app?: string;
    version?: string;
    website?: string;
    email?: string;
  }

  interface Options {
    /** Word to type before pressing Space (desktop trigger). Default 'sajjad'. */
    secret?: string;
    /** Creator name: dialog name tag, lab sign and credits. */
    name?: string;
    /** Location pop-up text shown at the start. */
    location?: string;
    /** Opening dialog lines. */
    lines?: Array<string | Line>;
    /** Question asked after the opening lines (EXPLORE / BYE). null or '' skips it. */
    question?: string | null;
    /** Final line before the ending scene. */
    goodbye?: string | Line;
    /** Optional URL; adds a choice that opens it in a new tab. */
    link?: string;
    /** Label for the link choice. Default 'MY WORK'. */
    linkLabel?: string;
    /** Credits card fields (merged with the current values). */
    credits?: Credits;
    /** Scene lighting. 'auto' uses the viewer's local time. */
    timeOfDay?: 'auto' | 'day' | 'evening' | 'night';
    sound?: boolean;
    music?: boolean;
    /** Allow the secret word to work while typing in inputs. Default false. */
    allowInInputs?: boolean;
    /** Enable/disable all triggers (keyboard, taps, long-press). */
    listen?: boolean;
    /** CSS selector for the mobile tap / long-press trigger. null disables it. */
    tapTarget?: string | null;
    /** Number of quick taps needed. Default 7. */
    taps?: number;
    longPress?: boolean;
    longPressMs?: number;
  }

  interface API {
    show(options?: Options): void;
    close(): void;
    config(options?: Options): Options;
    listen(on: boolean): void;
    isOpen(): boolean;
  }
}

declare const CreatorEgg: CreatorEgg.API;
export = CreatorEgg;
export as namespace CreatorEgg;

declare global {
  interface Window {
    CreatorEgg: CreatorEgg.API;
    showCreatorEgg(options?: CreatorEgg.Options): void;
  }
}
