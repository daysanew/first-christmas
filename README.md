# The first Christmas

An animated picture book of the Christmas story for children, from the angel's visit to Mary through to the family's return to Nazareth, ending with a manger scene to fill. Tap things in each picture, go back and forward, or have it read aloud.

Read it: https://daysanew.github.io/first-christmas/

The story is a simple retelling. Each page names its Bible passage and links to it in the New Living Translation on Bible Gateway.

The button with four colored tiles on the first and last pages goes back to the page with all the games, https://daysanew.github.io/.

Everything is in `index.html`: open it in a browser, no build needed.

## The reading voice

"Read to me" plays `audio/<page>.mp3`, recorded with "Heart", a voice from the open [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) model (Apache 2.0). If a page's story changes, its recording and its word times (`WT` in `index.html`) need making again. In a folder outside this one, with the three files from `tools` copied in:

1. `npm install kokoro-js@1.2.1`, then `node book.mjs path/to/index.html` makes the recordings and `times.json` (add page names, such as `merry`, to record only those)
2. `python level.py` evens out the volume
3. `mp3.ps1 -In <folder>\even -Out <repo>\audio` (full paths, Windows only) makes the mp3 files
