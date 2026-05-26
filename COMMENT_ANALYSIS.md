# Comment Analysis: dpaluy/Gist #74258794f7930401cc27262e0ea794dd

**Gist**: "Download view only protected PDF from Google Drive"  
**Stats**: 61 stars, 21 forks, 28 comments (as of 2026-05-26)

## Summary of Issues Raised in Comments

### 1. TrustedTypes / TrustedScriptURL Errors
- **Comments**: #3 (HowardHans), #4 (DurimSh)
- **Problem**: Google Drive enforces Trusted Types CSP. Setting `script.src` to a CDN URL throws:  
  `Failed to set the 'src' property on 'HTMLScriptElement': This document requires 'TrustedScriptURL' assignment.`
- **Solution offered**: Create a Trusted Types policy via `trustedTypes.createPolicy()` before assigning the script URL.
- **Extension fix**: Content scripts injected via `manifest.json` are exempt from page CSP. We bundle jsPDF locally, completely bypassing this issue.

### 2. Blurry / Low-Resolution Output
- **Comments**: #1 (LaMpiR), #6 (jasonp69), #8 (cirippo), #18 (deirvlon)
- **Problem**: Default script captures at display resolution, which is often low.
- **Solutions offered**:
  - Zoom in before running script (cirippo)
  - Use fixed canvas dimensions like 1600×2263 (cirippo)
  - Download individual PNG images at full resolution (deirvlon)
  - Use `naturalWidth`/`naturalHeight` instead of display dimensions
- **Extension fix**: Use `naturalWidth`/`naturalHeight`, offer PNG lossless format, provide zoom instructions in UI.

### 3. Cropped / Zoomed Pages
- **Comments**: #2 (LaMpiR)
- **Problem**: PDF zooms content so only one side is visible.
- **Root cause**: Fixed A4 page size doesn't match actual image dimensions.
- **Extension fix**: "Natural size" layout mode uses actual image dimensions as PDF page size.

### 4. Landscape / Non-A4 / Mixed Orientation
- **Comments**: #5 (nedyawadih), #10 (DP9Hb), #15 (DP9Hb), #24 (positiveque)
- **Problem**: Default `new jsPDF()` creates A4 portrait pages. Landscape pages get cropped.
- **Solutions offered**:
  - Detect orientation per page (positiveque)
  - Use dynamic page sizes matching image dimensions (positiveque)
  - Manual Photoshop workaround (DP9Hb)
- **Extension fix**: Per-page orientation detection, three layout modes (natural, fit-A4-auto, force-A4-portrait).

### 5. Lazy-Loaded Pages / Only First Few Pages
- **Comments**: #7 (muftifachrudin), #8 (cirippo), #14 (kartymail), #27 (karimelmasry42), #28 (blackcat1323)
- **Problem**: Google Drive lazy-loads pages. Only scrolled-to pages have rendered `<img>` elements.
- **Solutions offered**:
  - Scroll to bottom manually before running (cirippo)
  - Check Network tab for loaded image count (cirippo)
  - Use extensions with auto-scroll (kartymail, blackcat1323)
- **Extension fix**: Built-in auto-scroll feature that scrolls to bottom and back to trigger rendering.

### 6. Huge Documents (1000+ pages) — Memory Limit
- **Comments**: #12 (kartymail), #13 (kmiharu09), #16 (kmiharu09)
- **Problem**: jsPDF builds PDF as a string in memory. For 1000+ pages with images, this exceeds JavaScript's max string length:  
  `Error in function Array.join: Invalid string length`
- **Solutions offered**:
  - Use a different extension with page-by-page capture (kartymail)
  - Use Firefox + different script + clear cookies (kmiharu09)
- **Extension fix**: Batch mode — documents over 200 pages are split into multiple PDFs of 50 pages each. Also offer image download as a fallback that has no memory limit.

### 7. Lost Links / OCR / Text / Table / Form Semantics
- **Comments**: #20 (demon19851027), #27 (karimelmasry42)
- **Problem**: The script captures rendered images, not the original PDF data. All text layer, hyperlinks, bookmarks, form fields, and table structures are lost.
- **Mitigation**: Clear warnings in the UI and documentation. No technical fix possible with image-based approach.

### 8. Alternative Scripts and Extensions Shared
- **cirippo** (Comment #8): https://gist.github.com/cirippo/86edfbddc3125eb64ee4b2d8faa52caa — improved resolution
- **deirvlon** (Comment #18): Individual PNG download script
- **positiveque** (Comment #24): Modern jsPDF 2.5.1 with orientation support
- **kartymail** (Comment #14): Chrome extension "Document Preview Exporter"
- **kmiharu09** (Comment #16): https://github.com/mhsohan/How-to-download-protected-view-only-files-from-google-drive-
- **karimelmasry42** (Comment #27): https://github.com/karimelmasry42/google-drive-view-only-pdf-downloader
- **blackcat1323** (Comment #28): https://github.com/blackcat1323/SnapPDF — Chrome extension with auto-scroll
- **wefluidmedia-prog** (Comment #22): https://gist.github.com/wefluidmedia-prog/c517564f7225953e68b139ef70a7ad2e

## Feature Matrix Built From Comments

| Issue | Source | Extension Feature |
|---|---|---|
| TrustedTypes CSP | Comments #3, #4 | Bundled jsPDF (no CDN, no CSP issue) |
| Blurry output | Comments #1, #6, #8, #18 | naturalWidth + PNG option + zoom tips |
| Cropped pages | Comment #2 | "Natural size" layout mode |
| Landscape pages | Comments #5, #10, #24 | Per-page orientation detection |
| Lazy loading | Comments #7, #8, #28 | Auto-scroll before capture |
| Huge docs (memory) | Comments #12, #13 | Batch PDF + image download fallback |
| Lost text/links | Comments #20, #27 | Prominent warnings in UI and output |
| No console paste | All | Chrome extension with popup UI |
