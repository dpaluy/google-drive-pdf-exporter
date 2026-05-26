/**
 * Content script for Google Drive Visible PDF Exporter.
 *
 * Runs on drive.google.com pages. Listens for messages from the popup
 * to either export a PDF or download individual page images.
 *
 * Key features derived from community feedback on the original Gist:
 *  - Bundled jsPDF (no CDN → no TrustedTypes / MV3 CSP issues)
 *  - Auto-scroll to trigger lazy-loaded page rendering
 *  - Per-page orientation detection (portrait vs landscape)
 *  - Multiple layout modes: natural, fit-A4-auto, fit-A4-portrait
 *  - PNG lossless option for maximum quality
 *  - Large-document batch mode to avoid jsPDF string-length limits
 *  - Image download fallback for huge documents
 *  - Warnings about lost text/links/OCR
 */

/* global jspdf */

// ─── Constants ────────────────────────────────────────────────
const HUGE_DOC_THRESHOLD = 200;  // pages — warn above this
const BATCH_SIZE         = 50;   // pages per jsPDF instance for huge docs

// ─── Helpers ──────────────────────────────────────────────────

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

/**
 * Collect all <img> elements with blob: or data: sources,
 * sorted by vertical position in the document.
 */
function getPageImages() {
  return Array.from(document.querySelectorAll('img'))
    .filter(img => /^blob:|^data:/.test(img.src))
    .sort((a, b) => {
      const rA = a.getBoundingClientRect();
      const rB = b.getBoundingClientRect();
      return rA.top - rB.top || rA.left - rB.left;
    });
}

/**
 * Wait for an image to be fully loaded.
 */
function awaitImageLoad(img) {
  if (img.complete && img.naturalWidth > 0) return Promise.resolve();
  return new Promise(resolve => {
    img.addEventListener('load', resolve, { once: true });
    // Timeout fallback — don't block forever
    setTimeout(resolve, 5000);
  });
}

/**
 * Render an <img> to a canvas and return data URL.
 */
function imageToDataUrl(img, format, quality) {
  const w = img.naturalWidth  || img.width;
  const h = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width  = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  return { dataUrl: canvas.toDataURL(mimeType, quality), w, h };
}

/**
 * Auto-scroll the page to force Google Drive to render all pages.
 * Returns when we've reached the bottom.
 */
async function autoScrollToLoadAll(onProgress) {
  const container = document.querySelector('.drive-viewer-paginated-scrollable')
    || document.querySelector('[role="document"]')
    || document.scrollingElement
    || document.documentElement;

  let lastHeight = container.scrollHeight;
  let stagnantCount = 0;

  while (stagnantCount < 5) {
    container.scrollTop = container.scrollHeight;
    if (onProgress) onProgress('Scrolling to load pages…');
    await sleep(800);

    const newHeight = container.scrollHeight;
    if (newHeight === lastHeight) {
      stagnantCount++;
    } else {
      stagnantCount = 0;
    }
    lastHeight = newHeight;
  }

  // Scroll back to top so page images are ordered correctly
  container.scrollTop = 0;
  await sleep(500);
}

// ─── PDF Export ───────────────────────────────────────────────

/**
 * Export pages as a single PDF (or batched PDFs for huge documents).
 */
async function exportPdf(options) {
  const { jsPDF } = window.jspdf;

  // Phase 1: auto-scroll if requested
  if (options.autoScroll) {
    await autoScrollToLoadAll();
  }

  // Phase 2: collect images
  const imgs = getPageImages();

  if (imgs.length === 0) {
    return { error: 'No rendered page images found. Make sure the document is open and pages are loaded.' };
  }

  // Phase 3: warn about huge docs
  if (imgs.length > HUGE_DOC_THRESHOLD) {
    console.warn(`[PDF Exporter] Large document detected: ${imgs.length} pages. Exporting in batches to avoid memory issues.`);
  }

  // Phase 4: process images
  const pages = [];
  for (let i = 0; i < imgs.length; i++) {
    await awaitImageLoad(imgs[i]);
    const { dataUrl, w, h } = imageToDataUrl(imgs[i], options.format, options.quality);
    pages.push({ dataUrl, w, h });
  }

  // Phase 5: generate PDF(s)
  const isHuge = pages.length > HUGE_DOC_THRESHOLD;
  const warnings = [];

  if (isHuge) {
    // Batch mode: split into multiple PDFs
    const batches = [];
    for (let i = 0; i < pages.length; i += BATCH_SIZE) {
      batches.push(pages.slice(i, i + BATCH_SIZE));
    }
    for (let b = 0; b < batches.length; b++) {
      const pdf = createPdfForPages(batches[b], options.layout);
      pdf.save(`download_part${b + 1}.pdf`);
    }
    warnings.push(`Exported ${pages.length} pages in ${batches.length} PDF files due to size. Text, links, and OCR are NOT preserved.`);
  } else {
    const pdf = createPdfForPages(pages, options.layout);
    pdf.save('download.pdf');
    warnings.push(`Exported ${pages.length} pages. Text, links, and OCR are NOT preserved.`);
  }

  return {
    success: true,
    message: warnings[0],
  };
}

/**
 * Create a jsPDF instance and add all pages to it.
 */
function createPdfForPages(pages, layout) {
  const { jsPDF } = window.jspdf;

  // Determine the first page orientation for initial PDF setup
  const firstPage = pages[0];
  const firstOrientation = firstPage.w > firstPage.h ? 'landscape' : 'portrait';

  let pdf;

  if (layout === 'natural') {
    // Use first page's dimensions as starting point
    // jsPDF will resize per-page as needed
    pdf = new jsPDF({
      orientation: firstOrientation,
      unit: 'px',
      format: [firstPage.w, firstPage.h],
      compress: true,
    });
  } else {
    // A4 layouts
    const a4w = 595.28;  // A4 width in pt
    const a4h = 841.89;  // A4 height in pt
    const orient = layout === 'fit-a4-portrait' ? 'portrait' : firstOrientation;
    pdf = new jsPDF({ orientation: orient, unit: 'pt', format: 'a4', compress: true });
  }

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    if (i > 0) {
      if (layout === 'natural') {
        const orient = page.w > page.h ? 'landscape' : 'portrait';
        pdf.addPage([page.w, page.h], orient);
      } else {
        // Determine page orientation for A4 auto mode
        if (layout === 'fit-a4') {
          const orient = page.w > page.h ? 'landscape' : 'portrait';
          pdf.addPage('a4', orient);
        } else {
          pdf.addPage('a4', 'portrait');
        }
      }
    }

    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();

    if (layout === 'natural') {
      pdf.addImage(page.dataUrl, 0, 0, pageW, pageH);
    } else {
      // Fit to A4 with proportional scaling
      const ratio = Math.min(pageW / page.w, pageH / page.h);
      const drawW = page.w * ratio;
      const drawH = page.h * ratio;
      const x = (pageW - drawW) / 2;
      const y = (pageH - drawH) / 2;
      pdf.addImage(page.dataUrl, x, y, drawW, drawH);
    }
  }

  return pdf;
}

// ─── Image Download ───────────────────────────────────────────

/**
 * Download individual page images as PNG/JPEG files.
 */
async function exportImages(options) {
  if (options.autoScroll) {
    await autoScrollToLoadAll();
  }

  const imgs = getPageImages();

  if (imgs.length === 0) {
    return { error: 'No rendered page images found.' };
  }

  const ext = options.format === 'png' ? 'png' : 'jpg';

  for (let i = 0; i < imgs.length; i++) {
    await awaitImageLoad(imgs[i]);
    const { dataUrl } = imageToDataUrl(imgs[i], options.format, options.quality);

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `page_${String(i + 1).padStart(4, '0')}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Small delay to avoid browser blocking rapid downloads
    if (i < imgs.length - 1) await sleep(300);
  }

  return {
    success: true,
    message: `Downloaded ${imgs.length} page images. Text, links, and OCR are NOT preserved.`,
  };
}

// ─── Message Listener ─────────────────────────────────────────

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || !msg.action) return;

  const handler = msg.action === 'exportPdf'    ? exportPdf
               : msg.action === 'exportImages'  ? exportImages
               : null;

  if (!handler) return;

  // Return true to indicate async sendResponse
  handler(msg.options || {})
    .then(result => sendResponse(result))
    .catch(err => sendResponse({ error: err.message }));

  return true;
});
