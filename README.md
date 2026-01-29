This project is an attempt to make an easy way for people to create children's books using AI. 

The initial problem we'll solve is just creating a vector based pdf given images and text, that can be sent to a printer. 

We'll use nuxt for the the hole project and use node base pdf generation libraries to create the pdf files.

Here's a rough outline of what we should do

Editor (Nuxt)

Build a page composer that renders pages as SVG with positioned text boxes and images.

Define a document JSON schema: size (trim/bleed), fonts, pages[], elements[] (text/svg/image with x/y/width).

Implement asset upload (images, fonts) → backend /upload; store URLs.

Add live preview using the same SVG/text the backend will render.

Enforce guards: safe margins, bleed guides, DPI check (warn if <300 DPI at placed size).

Render API (Node)

Create Express service with POST /render that accepts the JSON.

Use PDFKit + svg-to-pdfkit:

Page size = trim + 0.125" bleed each side (in points).

Register and embed fonts; draw SVG backgrounds/elements; draw text as text; place images.

Stream back the PDF; also persist (disk/S3) with a version hash of inputs.

Add a lightweight preflight: verify fonts present, image DPI, page bounds within bleed/safe areas.

Delivery & Ops

Nuxt buttons: Preview PDF (direct /render) and Download print-ready.

Optional post-process endpoint: convert to PDF/X (Ghostscript) and CMYK if a printer requires it.

Keep a render log (inputs + validation results) for support; enable re-render by version.

Add templates (starter layouts) and export/import of the JSON doc for reuse/backups.