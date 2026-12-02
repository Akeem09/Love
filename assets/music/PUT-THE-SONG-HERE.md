Drop the song in this folder, name it `song.mp3`, then set this line in
`assets/config.js`:

    musicFile: "assets/music/song.mp3",

That is the whole job. The ♪ button appears on its own once the path is set,
music still never autoplays before she clicks, and if the file is ever missing
the page carries on without it.

Naming rules, because a broken path is a silent failure:

- lower case, no spaces — `song.mp3`, not `Anu Song (1).MP3`
- `.mp3` is safest. `.m4a` works on iPhone and desktop Chrome. `.ogg` will not
  play on Safari, so avoid it unless you are certain.
- keep it under 25 MB for the GitHub web uploader; under 8 MB is kinder to her
  phone over mobile data. A three-minute track at 128 kbps is about 3 MB.
