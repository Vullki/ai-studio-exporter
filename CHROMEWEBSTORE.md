# Chrome Web Store Listing — AI Studio Exporter | Obsidian Edition

> Last Updated: 2026-12-23
>
> Single source of truth for the Developer Dashboard. `STORE_LISTING.md` is the older v1.3.0 draft and still lists permissions the extension no longer asks for (`scripting`, `downloads`); use this file instead.

## Store Listing

**Extension Name**
AI Studio Exporter | Obsidian Edition

**Short Description** (manifest, 117 chars)
Export Google AI Studio chats to Markdown, PDF, JSON & TXT. Obsidian-optimized with reasoning block extraction.

**Detailed Description**

> The text submitted with v1.4.0 on 2026-12-22, compared with the saved draft. The two lines about Feedback are new since v1.3.1.

AI Studio Exporter transforms your Google AI Studio conversations into beautifully formatted files, optimized for Obsidian and knowledge management workflows.

✨ EXPORT FORMATS
- Markdown (.md) — real Markdown: headings, lists, checklists, tables, code blocks, math and footnotes, ready for Obsidian
- PDF — Clean, styled documents ready to share (Latin-script text; Arabic, Cyrillic and other scripts are kept in the Markdown, JSON and TXT exports)
- JSON — Structured data for automation & archival
- Plain Text (.txt) — Universal, lightweight format

🧠 SMART FEATURES
- Reasoning Block Extraction — Saves the model's thinking with each answer when "Include Reasoning" is on
- Obsidian-Ready — Thinking goes into a folded callout, and math is kept as $...$ so Obsidian renders it
- Whole Conversations — Long chats are exported completely, even the turns AI Studio hasn't shown on screen yet
- One-Click Export — Select your format and download instantly
- Works on any AI Studio conversation — prompts, chats, and structured outputs

🔒 PRIVACY FIRST
- No data collection — zero analytics, zero tracking
- No external servers — everything runs locally in your browser
- The Feedback button only opens vullki.com in a new tab, with the extension's name and version in the link
- No account required — install and start exporting immediately
- Open source — full transparency at github.com/Vullki/ai-studio-exporter

💡 PERFECT FOR
- Obsidian users building AI knowledge bases
- Researchers archiving AI conversations
- Developers documenting AI-assisted workflows
- Students saving AI study sessions
- Content creators repurposing AI outputs

🌐 LINKS
- Feedback: press Feedback in the popup for praise, a bug or an idea, no account needed
- Website: https://ai-exporter.pro
- GitHub: https://github.com/vullki/ai-studio-exporter

Built with 🖤 by VULLKI

**Category**
Tools (current store category; the old draft said Productivity)

**Single Purpose**
Export the open Google AI Studio conversation to a Markdown, PDF, JSON or text file.

**Primary Language**
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon | 128×128 PNG | ✅ Ready | `public/icons/icon128.png` |
| Screenshot (one) | 1280×800 | ✅ Submitted with v1.4.0 | `AI-STUDIO-ICONS/store-screenshot-1.4.0.png` (that folder sits next to this repo, not inside it) |
| Small Promo Tile | 440×280 | ✅ Ready (v1.3.0) | `AI-STUDIO-ICONS` |
| Marquee Promo Tile | 1400×560 | ✅ Ready (v1.3.0) | `AI-STUDIO-ICONS` |

### Screenshot Notes
The v1.4.0 screenshot replaces the old v1.2.0 popup ("Alpha Build", Report Bug icon), same framing. The promo tiles show no popup and stay valid. Worth adding later: one shot of an exported note open in Obsidian (table, code block, math and the folded Thinking callout), since that is what v1.3.1 improves.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `activeTab` | permissions | When the user clicks Export in the popup, the extension reads the conversation in the AI Studio tab they are looking at, so it can turn it into a file. It never reads other tabs. |
| `*://aistudio.google.com/*` | host_permissions | The exporter's reading script runs only on Google AI Studio, where the conversations are. No other site is touched. |

Content script: `src/content.js` runs only on `*://aistudio.google.com/*`. It reads the chat that is on the page when the user asks for an export, and it never changes the conversation.

Files are saved through a normal browser download from the popup, so no `downloads` permission is needed.

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No.

The conversation text is read from the page only to build the file the user asked for, inside the browser. Nothing is stored by the extension and nothing is sent anywhere.

The Feedback button (v1.4.0) is a plain link to `https://vullki.com/feedback/?tool=ai-studio-exporter&v=<version>`, opened in a new tab when the user clicks it. It carries the extension's name and version only. Anything written there is sent by that page, under vullki.com's own privacy policy.

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| Website content | Read locally, not collected | No | Building the export file the user requested | No |
| All other types | No | No | — | No |

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

**Remote code:** none. All scripts and fonts ship inside the package.

## Privacy Policy

**Privacy Policy URL:** https://github.com/Vullki/ai-studio-exporter/blob/main/PRIVACY_POLICY.md (set in the dashboard on 2026-11-30; it was `github.com/DVRK-ORG/ai-studio-exporter#privacy`, an anchor the README never had).
Source text: `PRIVACY_POLICY.md`, updated 2026-11-30 to list only `activeTab` and the AI Studio host permission, and 2026-12-22 with a section on the Feedback button. It goes live with the push to `main`, which must happen before the store submit.

## Distribution

**Visibility:** Public
**Regions:** All regions

## Developer Info

**Publisher Name:** VULLKI (non-trader; renamed from "DARK" on 2026-11-30, account-wide)
**Contact email (public):** contact@vullki.com (read on the live listing, 2026-12-22)
**Support URL:** https://github.com/Vullki/ai-studio-exporter/issues
**Homepage URL:** https://ai-exporter.pro
The manifest's `homepage_url` and the popup's GitHub / issues links point at `github.com/Vullki/ai-studio-exporter` since rename PR #1 was merged (2026-11-30), so v1.3.1 is the first Store version without the old DVRK-ORG links.

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| next | not released | PDF library jsPDF 3.0.4 → 4.2.1 (security notices in features the extension does not use). Exports unchanged. No new permission, no change to the listing or the privacy answers. | Prepared, not submitted; version number not set |
| 1.4.0 | 2026-12-22 | Feedback button in the popup (opens vullki.com/feedback in a new tab), in place of the Report Bug icon. Thinking exports again after AI Studio's page change; programs Gemini runs are exported as code; missing messages are noted; times and chat names fixed. No new permission. | Published 2026-12-23 |
| 1.3.1 | 2026-11-30 | Rebuilt extraction for AI Studio's current page: correct user/model turns, full long chats, thinking attached to its answer, no UI text, real Markdown (tables, code, lists, checklists, math, footnotes). PDF no longer cut off after the first page; tables as a grid. | Published 2026-12-01 |
| 1.3.0 | 2026-03-20 | First public release (after 4 review rounds). | Published |

## Review Notes

### Known Issues / Limitations
- **v1.3.1, on the store until 2026-12-23, does not export reasoning on today's AI Studio (found 2026-12-22, fixed in v1.4.0).** AI Studio replaced its "Thoughts" panel (`ms-thought-chunk`) with an activity block (`ms-agent-activity-steps`), and moved the message times to `.turn-action-strip-meta`. The "Reasoning Block Extraction" line in the store description is true again from v1.4.0.
- A message AI Studio does not draw within 10 seconds is replaced by a note in the file, and the popup says so.
- PDF export uses a built-in font without Arabic or Cyrillic glyphs; such text is replaced by a short note in the PDF (emoji are left out). Markdown, JSON and TXT keep everything.
- Attachments in a chat (images, audio, files) are noted as `[Attachment: ...]`, not exported.
- If AI Studio changes its page structure again, an export can stop with "No conversation found" or lose a part, as reasoning did in December 2026. `npm test` checks the saved layouts; re-test on a live chat before each release.

### Rejection History
| Date | Reason | Fix Applied | Resubmitted |
|------|--------|-------------|-------------|
| 2026-02-14 | Unused `scripting` permission | Removed; declarative content script | Yes |
| 2026-02-17 | Remote Google Fonts + unused `downloads` | Fonts bundled; Blob downloads | Yes |
| 2026-03-14 | "Remotely hosted code" (Vite `crossorigin`, jsPDF CDN string) | `stripCrossorigin` plugin + `@rollup/plugin-replace` | Yes, approved 2026-03-20 |

**jsPDF and the remote code rule (checked again 2026-12-22 for jsPDF 4.2.1):** jsPDF still carries the same `cdnjs` address for its "open in a new window" mode, and `vite.config.ts` still replaces it with `data:text/javascript,`. If a later jsPDF changes that address, the replacement stops matching without an error, so search `dist/` for `cdnjs`, `unpkg` and `jsdelivr` before every upload. One difference a reviewer could see: jsPDF 4 writes that mode as `createElement("script")` instead of a `<script>` string. The extension never calls it; PDFs are saved with `save()`, which does not go through it.

## Submission 2026-12-22 (v1.4.0)
- `releases/ai-studio-exporter-v1.4.0.zip` (git-ignored), built from commit `ab8b1f3`: 107 files, 1,797,476 bytes, SHA-256 `18c53a3377b0f0a642b67482711e2f26c32a6adfe4afa43767e12c986a479e93`. Same permissions as 1.3.1. The same file is on the GitHub release v1.4.0 (downloaded back, hash equal).
- Description, screenshot and version read back from the saved draft and compared with the files. Privacy answers, permission reasons and distribution unchanged.
- Submitted with "publish automatically after review" ticked; the dashboard showed "Pending review". Approved and published on 2026-12-23.
- ai-exporter.pro (popup picture, version in the footer) updated on 2026-12-23, after the approval.

## Submission 2026-11-30 (v1.3.1)
- Package `releases/ai-studio-exporter-v1.3.1.zip` (git-ignored), 107 files, 1,805,831 bytes, SHA-256 `50a4bff5c8341724840d023c8a0e4eeb5b1b876fa3d57ecad371bdf7f9a31ecc`. Same permissions as 1.3.0 (`activeTab` + `*://aistudio.google.com/*`), so users see no new permission prompt.
- Store description edited to match the real features: removed the claims of YAML frontmatter, tags and wikilinks (the export never added them), added Whole Conversations and the PDF script limit, GitHub link moved from DVRK-ORG to Vullki.
- Privacy policy URL changed as above. Homepage `ai-exporter.pro` and support URL `github.com/vullki/ai-studio-exporter/issues` checked: both 200.
- Submitted for review with "publish automatically after review" ticked. Approved and published on 2026-12-01.
