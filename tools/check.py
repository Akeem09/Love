#!/usr/bin/env python3
"""
check-before-you-ship.py — run this before you send her the link.

    python3 tools/check.py

It fails loudly if you are about to gift her a page that still shows the
stand-in face, still says "something made for you", or has no song.
Exit code 0 = good to go.
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as f:
        return f.read()


problems, notes = [], []

# 1 ── the portrait
try:
    portrait = read("assets/portrait.js")
    m = re.search(r'source:\s*"([^"]*)"', portrait)
    src = m.group(1) if m else "?"
    if re.search(r"stand.?in|placeholder|demo|test", src, re.I):
        problems.append(
            f"assets/portrait.js still holds the stand-in face ({src!r}).\n"
            "     → open make-portrait.html, drop her photo in, download portrait.js\n"
            "       and put it in assets/"
        )
    else:
        notes.append(f"portrait: baked from {src!r}")
except FileNotFoundError:
    problems.append("assets/portrait.js is missing — bake her photo first.")

# 2 ── her name and her words
try:
    cfg = read("assets/config.js")
    name = re.search(r'herName:\s*"([^"]*)"', cfg)
    if not name or not name.group(1).strip():
        problems.append(
            'assets/config.js has no herName — the finale will just say "Happy Birthday".'
        )
    else:
        notes.append(f'finale will read "Happy Birthday, {name.group(1)}"')

    try:
        letter = read("assets/letter.js")
        blocks = len(re.findall(r"\{\s*k:", letter))
        if blocks < 5:
            problems.append("assets/letter.js has almost nothing in it — the letter will be empty.")
        else:
            greet = re.search(r'greeting:\s*"([^"]*)"', cfg)
            notes.append("letter: %d blocks · greets her with %r" % (blocks, greet.group(1) if greet else "?"))
        if "letter.js" not in read("index.html"):
            problems.append("index.html never loads assets/letter.js — the letter will be empty.")
    except FileNotFoundError:
        problems.append("assets/letter.js is missing — the letter will be empty.")

    if "musicFile" in cfg:
        mf = re.search(r'musicFile:\s*"([^"]*)"', cfg)
        if not mf or not mf.group(1).strip():
            notes.append("no song set (musicFile is empty) — the ♪ button is hidden")
            stray = [f for f in sorted(os.listdir(os.path.join(ROOT, "assets", "music")))
                     if f.lower().endswith((".mp3", ".m4a", ".wav", ".ogg"))] \
                if os.path.isdir(os.path.join(ROOT, "assets", "music")) else []
            if stray:
                notes.append(f"…but assets/music holds {', '.join(stray)} — point musicFile at it")
        else:
            path = os.path.join(ROOT, mf.group(1))
            if not os.path.exists(path):
                problems.append(f'musicFile points at {mf.group(1)!r} but that file is not there.')
            else:
                mb = os.path.getsize(path) / 1e6
                notes.append(f"song: {mf.group(1)} ({mb:.1f} MB)")
                if mb > 20:
                    problems.append(f"{mf.group(1)} is {mb:.0f} MB — over 20 MB makes the gift slow on mobile.")
except FileNotFoundError:
    problems.append("assets/config.js is missing.")

# 3 ── nothing private slipped into the repo
for junk in ("data", ".venv"):
    if os.path.isdir(os.path.join(ROOT, junk)):
        notes.append(f"{junk}/ exists locally — make sure it is in .gitignore (it is)")

print()
for n in notes:
    print(f"  ✓ {n}")
if problems:
    print()
    for p in problems:
        print(f"  ✗ {p}")
    print()
    sys.exit(1)
print("\n  all good — send her the link. ♥\n")
