# Google Drive Visible PDF Exporter

A Chrome extension (MV3) for exporting **visible/rendered pages** from Google Drive document previews as PDF or individual images.

> ⚠️ **Use this only for documents you are authorized to access.** This tool exports what you can already see on screen — it does not bypass access controls.

## Features

- **No console paste required** — works as a browser extension with a popup UI
- **Auto-scroll** to load all lazy-rendered pages before export
- **Per-page orientation detection** — landscape pages render landscape, portrait render portrait
- **Multiple layout modes**: Natural size, Fit to A4 (auto orient), Force A4 portrait
- **PNG lossless option** for maximum quality
- **Quality settings** (JPEG 100%, 92%, 75%)
- **Image download fallback** — download individual PNGs instead of PDF (for huge documents)
- **Batch PDF export** for documents with 200+ pages (avoids jsPDF memory limits)
- **Bundled jsPDF** — no CDN loading, no Trusted Types errors, MV3 CSP compatible
- **Warnings** about lost text layer, links, OCR, and form semantics

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select this folder: `google-drive-visible-pdf-exporter`

## Usage

1. Open a **Google Drive document preview** (the viewer page, not the editor)
2. **Zoom in** (Ctrl + or Cmd +) for higher resolution captures
3. Click the extension icon in your toolbar
4. Choose your export options (quality, format, layout)
5. Ensure "Auto-scroll" is checked if the document is long
6. Click **Export PDF** or **Download Images**

### Tips for Best Quality

- **Zoom in 2× before exporting** — the extension captures at the resolution displayed on screen
- **Scroll through the entire document first** if auto-scroll misses some pages
- **Use PNG format** for text-heavy documents (lossless, larger files)
- **Use "Natural size" layout** to preserve exact page dimensions

## Limitations

- **Output is image-based** — text is not selectable, links are not clickable, forms are not fillable
- OCR may work in some PDF viewers but will not be perfect
- Very large documents (1000+ pages) are exported in batches of 50 pages per PDF file
- Pages must be rendered/visible on screen to be captured
- Auto-scroll may not work perfectly with all Google Drive viewer layouts

## How It Works

1. The content script runs on `drive.google.com/*`
2. When triggered, it collects all `<img>` elements with `blob:` or `data:` sources
3. Images are sorted by vertical position to maintain page order
4. Each image is drawn to a canvas and exported as JPEG or PNG
5. jsPDF (bundled locally) assembles images into a PDF with per-page orientation
6. For large documents, pages are split into batches to avoid memory limits

## Credits

Based on my script from [dpaluy/Gist](https://gist.github.com/dpaluy/74258794f7930401cc27262e0ea794dd), incorporating fixes and improvements from:
- @DurimSh — Trusted Types fix
- @cirippo — improved resolution script
- @deirvlon — individual image download script
- @positiveque — orientation support and modern jsPDF
- @karimelmasry42 — documented orientation-aware script
- @blackcat1323 — auto-scroll extension concept

## File Structure

```
google-drive-visible-pdf-exporter/
├── manifest.json          # Chrome MV3 manifest
├── popup/
│   ├── popup.html         # Extension popup UI
│   ├── popup.css          # Styles
│   └── popup.js           # Popup logic → sends messages to content script
├── content/
│   └── content.js         # Main content script (auto-scroll, PDF gen, image download)
├── lib/
│   └── jspdf.umd.min.js   # Bundled jsPDF 2.5.2 (no CDN needed)
├── icons/                 # Extension icons (placeholder SVGs)
├── COMMENT_ANALYSIS.md    # Analysis of original Gist comments
└── README.md              # This file
```

## License

MIT — provided for educational and authorized personal use.
