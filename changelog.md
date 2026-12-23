# Changelog - AI Studio Export (Obsidian Edition)

## [Unreleased]: jsPDF 4

Prepared 2026-12-22, after v1.4.0 was packaged. Not in v1.4.0.

**Changed**
- **PDF library updated:** `jspdf` 3.0.4 → 4.2.1, and with it `dompurify` 3.3.1 → 3.5.2 and `fflate` 0.8.2 → 0.8.4. `npm audit --omit=dev` listed all three (critical, high, moderate) and now finds nothing. Updating jsPDF alone cleared only jsPDF: the other two needed their own update in the lockfile.
- PDF exports do not change.

**Were users affected?** No. Every one of the notices needs a feature the extension never uses. It only calls jsPDF's text, line, box, font, colour, page and `save()` functions. The notices are about `html()`, `addImage()`, `addJS()`, `addMetadata()`, `createAnnotation()`, form fields, the new-window modes of `output()`, and reading files in Node.js. DOMPurify is only loaded by `html()`, and jsPDF never calls fflate's unzip code.

**Verified** with the released v1.4.0 package against a build with the new version, both in Chromium, exporting the same chats from the real popup with a fixed clock: 18 PDFs, 203 pages, 74,919 words. Page counts, every word and its position, and every rendered pixel match. The files are identical byte for byte, except for the jsPDF version written in the PDF's "Producer" field. Markdown, JSON and TXT match too. The chats covered every kind of formatting the PDF supports, tables and code across pages, this repo's own documents, 180 random messages, Arabic, Russian and emoji, and both saved AI Studio layouts, with reasoning on and off. `npm test`: 21 of 21.

**Package:** no address of a script on another server (`cdnjs`, `unpkg`, `jsdelivr`), and the same list of addresses as v1.4.0.

## [v1.4.0] - 2026-12-22: Feedback button, and thinking exports again

On GitHub since 2026-12-22; submitted to the Chrome Web Store the same day, approved and published on 2026-12-23.

A way to answer back, and a repair: Google changed the AI Studio page, and the model's thinking had stopped exporting.

**Added**
- **A Feedback button** in the popup, next to "How to use". It opens [vullki.com/feedback](https://vullki.com/feedback/?tool=ai-studio-exporter) in a new tab for praise, a bug, an idea or a concern; no GitHub account needed. The link carries the extension's name and version, and nothing from your conversations, your account or your tab.
- **A warning when a message is missing.** If AI Studio never draws a message, the file has a note in its place and the popup says how many did not load. Before, the message was left out and the popup said "Success".

**Fixed**
- **Thinking is exported again.** AI Studio now keeps it in a new "Thought" row, so v1.3.1 left it out and could add a stray `[Attachment: auto_awesome Thought...]` message, with "Include Reasoning" on or off. It is back in the callout above its answer, first heading included.
- **Programs that Gemini runs** are exported as code, with what they printed. Before, each one became a stray `[Attachment: code Executable code...]` line cut off at 200 characters.
- **The first message is no longer lost when a chat has just opened.** AI Studio can jump back to the end of the chat while it loads. The export now goes back to a message until it is drawn, for up to 10 seconds instead of 3.
- Messages have their time again, with the date when AI Studio shows it (for example "Nov 29, 7:09 PM").
- Files are named after the chat again. AI Studio's heading can say "Playground" for a chat that has a name, and files were called that too.
- Two exports in a row: the first one no longer clears the second one's "Success" early.

**Changed**
- The button replaces the small "Report Bug" icon, which led to GitHub Issues and dropped out of view when "How to use" was open. The GitHub star link stays.
- The version in the popup's footer now comes from the manifest, so it can't go stale.
- The privacy policy has a short section on the button.

No new permission: still `activeTab` and `*://aistudio.google.com/*` only.

**Tests:** `npm test` now runs the real page script against saved copies of AI Studio's old and new layout (made-up text), so the next change by Google shows up in a test. v1.3.1's script fails most of them.

**Verified** on the live AI Studio page (2026-12-22) with the built page script and four test chats: one with web search and a program, one long enough to scroll (20 messages), one without thinking, and one of about 2,800 words. With reasoning on and off, every message, its role, its time and all of the thinking were compared with the page, word for word. In Chromium, with the built extension: the button by mouse and keyboard, the link from the real toolbar popup, the warning, and all four formats. On the old layout, all four exports still match v1.3.1. A Markdown export by hand from the toolbar in regular Chrome also matched the page: 20 of 20 messages and all of the thinking.

## [v1.3.1] - 2026-12-01: Rebuilt extraction engine

Built 2026-11-29, live on the Chrome Web Store since 2026-12-01.

AI Studio changed its page structure, and v1.3.0's selectors (`ms-message`, `.message-row`, `.turn-container`, `.chat-item`) no longer matched anything. The scraper then fell back to collecting every `div` on the page: a one-turn chat exported as 47 "Model" messages (182 KB), with the conversation repeated 3-4 times, AI Studio's Run settings panel included, and all formatting flattened.

**Fixed**
- Reads AI Studio's current chat components (`ms-chat-turn`, `.chat-turn-container.user|model`, `ms-prompt-chunk`, `ms-text-chunk`, `ms-thought-chunk`). The "grab every div" fallback is gone; if no chat is found the export now fails with a clear message instead of dumping the page.
- User and model turns are told apart from AI Studio's own role class.
- Long chats: AI Studio only renders turns near the viewport, so each turn is scrolled into view and read once its content has settled. The scroll position is restored afterwards.
- Thinking: the collapsed "Thoughts" panel is opened, read and closed again, and attached to the answer it belongs to (AI Studio shows it as a separate turn). Its timestamp carries over to the answer.
- Collapsed code blocks are expanded for reading and collapsed again.
- UI text (Run settings, "Expand to view model thoughts", icon names, keyboard help) no longer leaks into exports.

**New: real Markdown**
- The rendered page is converted back to Markdown instead of copied as plain text: headings, bold / italic / strikethrough, inline code, links, nested bullet and numbered lists (with `start`), task checklists (`- [x]` / `- [ ]`), GFM tables (first row as header, empty cells kept, `|` escaped), nested blockquotes, horizontal rules, fenced code blocks with their language, footnotes (`[^1]` and `[^1]:`), and math as `$...$` / `$$...$$` from KaTeX's LaTeX source (previously each formula appeared three times).
- Markdown export: thinking is an Obsidian callout folded by default (`> [!abstract]- Thinking`), and each message heading shows AI Studio's time.
- PDF rebuilt (2026-11-30):
  - **Long answers no longer cut off.** The PDF checked for a page break once per message, so anything past the first page of a long answer was silently dropped (also true in v1.3.0). Pages now break line by line: a 2,600-word test answer went from 3 pages, cut mid-list, to 8 complete pages.
  - Headings in bold at three sizes, bullets and numbered lists indented by level, `[x]` / `[ ]` checklists, blockquotes with a side bar, code in a monospaced block, horizontal rules, footnotes as `[1]`.
  - Tables drawn as a real grid: bordered cells, shaded bold header row, column widths from the content, empty cells kept, rows split across pages.
  - Thinking keeps its paragraphs and bold section titles (it was one run-on block with `**` marks showing).
  - Message time next to USER / MODEL.
  - Emoji are left out and text in scripts the PDF font can't draw (Arabic, Cyrillic, CJK) becomes a short note pointing to the Markdown / TXT / JSON export, instead of garbage like `Ø=Ü:`. Common symbols are mapped (`→` to `->`, `≤` to `<=`).
- File names: every format now uses the same name, up to 60 characters and never cut mid-word with a trailing `_` (the PDF was cut at 30, e.g. `building_a_personal_knowledge_.pdf`). Letters in any script are kept, so an Arabic chat title gives an Arabic file name instead of `export`.
- Links: AI Studio routes every link through `google.com/url?q=…`; exports now keep the real destination (e.g. `https://obsidian.md`).
- Nested lists stay tight: no blank line between a list item and its sub-list, so Obsidian doesn't space the whole list out.
- GitHub links now point at the `Vullki` organization (rename PR #1, merged 2026-11-30): the manifest's `homepage_url`, the popup's GitHub and issues links, LICENSE, PRIVACY_POLICY and README. The published v1.3.0 still links to the old `DVRK-ORG` name, which only works through GitHub's redirect.

**Verified** on the live AI Studio page (2026-11-29) with a one-turn test chat covering every format: 2 messages (user + model with thinking), every element counted against the page, no UI text. Then end to end with the unpacked extension (MD + JSON exports read line by line: all formats intact, file name no longer cut off). The link and list fixes came after that test and were checked on a local sample page only.

On 2026-11-30 a 2,600-word test chat (every format in one answer) was exported in all four formats from the installed unpacked extension: Markdown, JSON and TXT complete and clean, real link targets, tight nested lists, no UI text. The PDF from that run showed the cut-off and garbled-emoji bugs above; the rebuilt PDF code was then checked by rendering the same JSON export in Node (8 complete pages, plus a 45-row table across a page break).

**Known limit:** PDF uses jsPDF's built-in Helvetica, which has no Arabic or Cyrillic glyphs; such text is now replaced by a short note in the PDF instead of garbage. Markdown, JSON and TXT keep every script.

**Submitted** to the Chrome Web Store on 2026-11-30: package `ai-studio-exporter-v1.3.1.zip` (107 files, 1,805,831 bytes, SHA-256 `50a4bff5…31ecc`), same permissions as v1.3.0 (`activeTab` + `*://aistudio.google.com/*`), so users get no new permission prompt. **Approved and published** on 2026-12-01.

**GitHub Release** [v1.3.1](https://github.com/Vullki/ai-studio-exporter/releases/tag/v1.3.1) published on 2026-12-11 (Latest), tagged on `a6fe48b`, the commit the store package was built from. Its ZIP is a fresh build of that commit (107 files, 1,796,048 bytes, SHA-256 `be0a8415…f9c3fe6`): the code is the same as the store package, and the three icons show the same pixels without the old image metadata.

### 2026-11-30: Store listing, privacy policy and website brought up to date (no code change)
- **Publisher name** on the Chrome Web Store is now **VULLKI** (was "DARK"), with the public contact `admin@vullki.com`. It is an account setting, so the IPE listing shows it too.
- **Store description** matches what the extension really does: removed the claims that the Markdown export adds YAML frontmatter, tags and wikilinks (it never did), added full-conversation export and the PDF's script limit, and moved the GitHub link from `DVRK-ORG` to `Vullki`.
- **Privacy policy:** the dashboard URL pointed at `github.com/DVRK-ORG/ai-studio-exporter#privacy`, a README section that never existed; it now opens [`PRIVACY_POLICY.md`](PRIVACY_POLICY.md) on Vullki. The policy itself no longer lists the `downloads` permission, which the extension dropped before v1.3.0.
- **Links checked:** homepage `ai-exporter.pro`, support `github.com/vullki/ai-studio-exporter/issues`, the privacy policy and the repo all return 200.
- **Website ai-exporter.pro:** its rename PR (`Vullki/ai-exporter-site` #1, 7 links in the header, hero, call-to-action, footer and GitHub button) was merged and deployed by Cloudflare Pages; the live page now links `github.com/Vullki` and `github.com/Vullki/ai-studio-exporter`, with no `DVRK-ORG` left.
- **Product Hunt** (launch 1103412, live since 2026-03-24): the extra link and the GitHub link in the maker comment now point at `github.com/Vullki/ai-studio-exporter`; the comment's wording is unchanged.

### 2026-11-29: Project history archived (no code change)
- Gathered every surviving AI build session for the extension, its landing page and its assets into a local `session-history/` folder with an `INDEX.md` timeline. The folder is excluded from git (`.git/info/exclude`) and is not part of this repository.
- Recovered the full text of the 8 Antigravity build sessions (2026-01-15 → 2026-03-14). Their chat files are stored encrypted, so they were replayed read-only through the Antigravity CLI.
- No extension, manifest or build changes; the published version stays v1.3.0.

## [v1.3.0] - 2026-03-20 🖤
### 🚀 Official Chrome Web Store Release
- Published on Chrome Web Store after 4 submission rounds
- Added sitemap.xml and robots.txt for SEO indexing
- Full Open Graph + Twitter Card metadata added to landing page
- YouTube channel created with demo video
- Product Hunt launch scheduled
- GitHub Release v1.3.0 published

**Date:** 2026-02-14 → 2026-03-20
**Status:** ✅ Officially Published on Chrome Web Store
**Store URL:** [AI Studio Exporter | Obsidian Edition](https://chromewebstore.google.com/detail/ai-studio-exporter-obsidi/ilkhnmgiliicnmheodofikeeaibfdddk)

### 📋 Step-by-Step Progress Log

#### 1. Chrome Web Store Developer Account

- ✅ Registered Chrome Web Store developer account ($5 fee paid)
- ✅ Billing country set to **United States** (home country not listed by Google)
- ✅ Email verified
- ✅ Publisher display name set to **DARK**
- ✅ Trader declaration: **Non-trader** (free & open-source extension)
- ✅ Notifications enabled: Item review completed, Support issues, Item published

#### 2. Identity Verification

- ⚠️ Local phone number rejected (unsupported country)
- ✅ Used a virtual number for SMS verification — OTP received and accepted
- ✅ Identity documents submitted
- ⏳ Verification under review by Google (takes a few hours to a few days)

#### 3. Manifest & Metadata Fixes

- ✅ Updated extension name: `"AI Studio Export | Obsidian"` → `"AI Studio Exporter | Obsidian Edition"`
- ✅ Enhanced description for Chrome Store SEO discoverability
- ✅ Added missing `downloads` permission (required by export engine)
- ✅ Added `homepage_url` linking to GitHub repository
- ✅ Bumped version: `1.2.0` → `1.3.0`

#### 4. Version Synchronization

- ✅ `manifest.json` → v1.3.0
- ✅ `package.json` → v1.3.0 (was v1.0.0)
- ✅ `App.tsx` UI footer → v1.3.0

#### 5. Store Listing Preparation

- ✅ Created `STORE_LISTING.md` with Chrome Web Store copy
- ✅ Short description (132 chars) for store header
- ✅ Detailed description with features, use cases, privacy statement
- ✅ Privacy practices documentation (permissions justification)
- ✅ Category: Productivity

#### 6. Build & Packaging

- ✅ Icons verified: 16×16, 48×48, 128×128 PNG in `public/icons/`
- ✅ Production build completed via `npm run build` (7.05s, Vite v7.3.1)
- ✅ Stray `New Text Document.txt` deleted from project root
- ✅ `dist.zip` created via 7-Zip (first attempt had `dist/` subfolder prefix)
- ✅ Re-zipped correctly → `ai-studio-exporter-v1.3.0.zip` with `manifest.json` at root ✔️

#### 7. Chrome Web Store Upload & Configuration

- ✅ Uploaded `ai-studio-exporter-v1.3.0.zip` to Chrome Web Store developer dashboard
- ✅ Store listing completed with full description, features, and links
- ✅ Category set to **Tools** (under Productivity section)

#### 8. Graphic Assets & Branding

- ✅ Store icon (128×128) uploaded
- ✅ Extension UI screenshot uploaded (1280×800)
- ✅ **Small promo tile** (440×280) — Generated via Flux 2 Pro, dark theme with cyan glow logo
- ✅ **Marquee promo tile** (1400×560) — Generated via Flux 2 Pro, cinematic banner with "Obsidian Edition" tagline, edited in Canva

#### 9. Privacy & Permissions Configuration

- ✅ Single purpose description provided
- ✅ Permission justifications filled for: `activeTab`, `downloads`, `host permission`
- ✅ Remote code usage: **No** (all code bundled locally)
- ✅ Data usage: **No data collected** (all checkboxes unchecked)
- ✅ Privacy certifications: All 3 disclosures certified ✔️
- ✅ Privacy policy URL: GitHub repository
- ✅ Homepage URL: `ai-exporter.pro`
- ✅ Support URL: `https://github.com/DVRK-ORG/ai-studio-exporter/issues`

#### 10. First Submission & Rejection ⚠️

- ✅ **First submission** — 2026-02-14 at 03:18 AM
- ❌ **Rejected within 10 minutes** — Violation: "Use of Permissions" (Ref: Purple Potassium)
- 📋 **Reason:** `scripting` permission was declared in `manifest.json` but never used in code
- 💡 **Root cause:** Content script uses declarative injection via `content_scripts` manifest field, not programmatic `chrome.scripting` API — so the permission was unnecessary

#### 11. Fix & Resubmission 🔧

- ✅ Removed `scripting` from `manifest.json` permissions array
- ✅ Verified `chrome.scripting` is not referenced anywhere in the codebase
- ✅ Rebuilt extension via `npm run build`
- ✅ Repackaged `ai-studio-exporter-v1.3.0.zip` with corrected manifest
- ✅ Updated privacy tab — removed scripting justification
- ✅ **Resubmitted for Google review** — 2026-02-14 at 03:43 AM
- ❌ **Second submission rejected** — 2026-02-17. Violations: "Remote Code" (Google Fonts) & "Use of Permissions" (`downloads`)

#### 13. Fix & Second Resubmission 🔧

- ✅ Replaced remote Google Fonts URLs (`@import`) with locally bundled `@fontsource` npm packages to comply with MV3 remote code policies.
- ✅ Removed `downloads` permission from `manifest.json` as the exporter uses standard JS Blobs instead of the Chrome Extension Download API.
- ✅ Rebuilt (`npm run build`) and repackaged `ai-studio-exporter-v1.3.0.zip`.
- ✅ **Second Resubmission Sent** — Uploaded to Chrome Developer Dashboard on 2026-02-26.
- ❌ **Third submission rejected** — 2026-03-14. Violation: "Including remotely hosted code in a Manifest V3 item."

#### 14. Deep Scan & Third Resubmission 🔧

- 🔍 **Root Cause 1 — Vite `crossorigin` injection:** Vite automatically adds `crossorigin` attributes to `<script>` and `<link>` tags in the built `index.html`. Chrome Web Store's automated scanner interprets this as potential remote code loading.
- 🔍 **Root Cause 2 — `jspdf` hardcoded CDN URL:** The `jspdf` library ships with a hardcoded CDN reference to `https://cdnjs.cloudflare.com/ajax/libs/pdfobject/2.1.1/pdfobject.min.js` in its minified code (used for the `pdfobjectnewwindow` output mode). Chrome's scanner flags this as remotely hosted code.
- ✅ Created custom Vite plugin `stripCrossorigin` to remove `crossorigin` attributes from HTML at build time.
- ✅ Installed `@rollup/plugin-replace` to neutralize the jspdf CDN URL, replacing it with a harmless `data:text/javascript,` data URI at build time.
- ✅ Updated `vite.config.ts` with both plugins.
- ✅ Rebuilt (`npm run build`) and verified:
  - `dist/index.html` — no `crossorigin` attributes ✔️
  - `dist/src/popup.js` — no `cdnjs.cloudflare.com` references ✔️
- ✅ Repackaged `dist.zip` and verified zip contents match clean build.
- ✅ **Third Resubmission Sent** — Uploaded to Chrome Developer Dashboard on 2026-03-14 at 04:34 AM.
- ✅ **Officially Approved & Published** — 2026-03-20. The extension is now live on the Chrome Web Store! 🎉🏆

#### 12. Landing Page & Deployment 🌐

- ✅ **Neon Chrome Store Buttons**: Replaced static buttons with **flickering neon** components cycling through Google brand colors (Red/Yellow/Green/Blue) for high-impact CTA.
- ✅ **Ground Reflection**: Added perspective-warped ground glow to hero buttons for "physical" lighting effect.
- ✅ **Demo Polish**: Removed misleading "Play" button overlay from the auto-playing feature GIF.
- ✅ **Production Deployment**: Pushed v1.3.0 landing page updates to GitHub → Auto-deployed to **Cloudflare Pages**.

---

## [v1.2.1] - The DVRK-ORG Migration 🐺

**Date:** 2026-01-28
**Status:** Organization & Legal Handover

### 🏛️ Organization Transfer

- **Repo Migration**: Transferred ownership from personal `DVRRK` to the official `DVRK-ORG` organization in all configuration files and documentation.
- **Copyright Update**: Transferred `LICENSE` copyright to `DVRK-ORG`.
- **Metadata**: Updated `package.json` author and repository fields.

### ⚫ UI & Branding Polish

- **Footer Refinement**: Changed footer signature to **"CRAFTED WITH 🖤"**.
- **Orbitron Font**: Integrated `Orbitron` Google Font specifically for the footer signature to give it a futuristic, cybernetic edge.
- **Build Status**: Promoted from "Alpha Build" to **"Stable Build"** in the UI.

## [v1.2.0] - The Obsidian Overhaul (Hyper Mode)

**Date:** 2026-01-15
**Status:** Performance & Aesthetics Optimized

### Premium UI Redesign 💎

- **Ultra-Dark Carbon Fiber Theme**: Implemented a custom micro-textured background system for a high-end, stealth look.
- **Glassmorphism Layers**: Added frosted-glass panels with 12px blur and subtle white/5 borders for depth and sophistication.
- **Glossy Gloss Components**:
  - Overhauled `Button` component with double-skews, shimmer animations, and internal gloss gradients.
  - Improved active/hover states with smooth scaling and glow effects.
- **Silver Wolf Typography**: Integrated Google Fonts (Inter) with heavy weights (900) for a bold, striking header.
- **Animated Status Bar**: Added reactive colors for loading (pulse), success (green glow), and error (red glass) states.

### Connection & Reliability Fixes ⚙️

- **Self-Contained Extraction Engine**: Completely refactored `content.ts` to be import-free. This ensures 100% compatibility with Chrome MV3's isolated world injection.
- **Smart Connection Monitoring**:
  - Implemented a "Receiving end does not exist" detector in the popup.
  - Added a "REFRESH NOW" button that triggers a script re-injection via page reload, eliminating "stuck" extension states.
- **Improved Injection Timing**: Updated `manifest.json` to use `document_start` and broader host permissions for faster activation.

### Build System & Infrastructure 🏗️

- **Project Restructuring**:
  - Created a `public/` directory to manage `manifest.json` and `icons`.
  - Automated asset copying during the Vite build process.
- **Tailwind/PostCSS Integration**:
  - Added missing `tailwind.config.js` and `postcss.config.js`.
  - Fixed the "pathetic UI" issue by ensuring styles are correctly bundled in the `dist` folder.
- **Code Hygiene**: Refined `index.css` to use standard CSS syntax for Tailwind directives, removing IDE linting errors while preserving full feature support.

### v1.1.0 - Security & Robustness Update (Legacy)

- **Security:** Removed external CDN dependencies.
- **Stability:** Added `MutationObserver` to Content Script.
- **Heuristics:** Improved DOM traversal to prioritize ARIA roles.

### v1.0.0 - Initial Release (Legacy)

- **Feature:** Implemented `Manifest V3` architecture.
- **Feature:** Developed "Obsidian" UI theme.
- **Feature:** Export Engine supporting Markdown, PDF, JSON, and TXT.

---
*"Precision is not an act, it is a habit."*
