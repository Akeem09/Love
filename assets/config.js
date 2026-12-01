/* ═══════════════════════════════════════════════════════════════
   ✎  EDIT THIS FILE. Nothing else needs to change.
   ═══════════════════════════════════════════════════════════════ */

window.LOVE_CONFIG = {

  /* her name — the finale reads "HAPPY BIRTHDAY, ANU" */
  herName: "Anu",

  /* the line that opens the letter */
  greeting: "Anu,",

  /* scene 4 — the birthday card */
  finaleTitle: "Happy Birthday",
  finaleSub: "Happy Birthday, my favourite person.",

  /* scene 5 — the letter. One string per paragraph.
     A paragraph that is exactly "I love you." is set in spaced small caps. */
  letter: [
    "I wanted to give you something different this time.",
    "So I took thousands of tiny characters, words from different languages and little symbols of love, and brought them together to create something that reminds me of you.",
    "Every little character here carries a message.",
    "And every message says the same thing.",
    "I love you.",
    "Happy Birthday, my favourite person. ❤️",
  ],

  /* optional: a signature line under the letter, "" to hide it */
  signoff: "",

  /* the last thing on the page */
  forever: "Forever my favourite person.",

  /* music: drop an mp3 in assets/ and write its path here,
     e.g. "assets/song.mp3"  ·  leave "" for silence */
  musicFile: "",

  /* "mono" (white on black) | "frost" (the faintest cool tint) */
  palette: "mono",

  /* how the portrait is built:
     "ascii"  — the classic terminal ramp, white on black
     "type"   — a heavier typographic ramp (@ # % 8 B M W $ & O X …)
     "hearts" — hearts and blossoms form her face
     "words"  — the face is drawn out of letters from "I love you" */
  texture: "ascii",
};
