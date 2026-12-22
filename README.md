# store-shots

Makes App Store and Google Play pictures from a web page: a headline on top, your page below. Needs Node and Chrome, Edge or Chromium. Nothing to install.

```
node shots.mjs example/shots.json
```

`shots.json`:

| Field | What it does |
|---|---|
| `shots` | list of `page`, `text`, and optionally `run`: JavaScript that puts the page in the right state first |
| `sizes` | `iphone` 1320 x 2868, `ipad` 2064 x 2752, `play` 1080 x 1920, `wide` 2400 x 1800 (Etsy) |
| `background`, `ink`, `font` | colours and a font file for the headline |
| `out` | folder for the pictures, normally `out` |

`run` is executed as code, so only use a `shots.json` you trust. Stores change their sizes now and then: check before you upload.

Test: `node test.mjs`

## License

[MIT](LICENSE): free to use, change and share.
