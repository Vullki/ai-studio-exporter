# Chrome Web Store Listing — AI Studio Exporter | Obsidian Edition

> Last Updated: 2026-12-22
>
> Single source of truth for the Developer Dashboard. `STORE_LISTING.md` is the older v1.3.0 draft and still lists permissions the extension no longer asks for (`scripting`, `downloads`); use this file instead.

## Store Listing

**Extension Name**
AI Studio Exporter | Obsidian Edition

**Short Description** (manifest, 117 chars)
Export Google AI Studio chats to Markdown, PDF, JSON & TXT. Obsidian-optimized with reasoning block extraction.

**Detailed Description**

AI Studio Exporter saves your Google AI Studio conversations as clean files you can keep: Markdown for Obsidian, PDF, JSON or plain text.

What you get
Real Markdown: headings, bold and italic text, nested lists, task checklists, tables, quotes, footnotes and code blocks with their language all come through as proper Markdown, ready for your Obsidian vault.
Math stays math: formulas are saved as $...$ and $$...$$ so Obsidian renders them.
Reasoning on demand: turn on "Include Reasoning" to save the model's thinking with each answer, as a folded Obsidian callout.
Whole conversations: every turn is exported, even in long chats where AI Studio only shows part of the conversation on screen.
Four formats: Markdown (.md), PDF (.pdf), JSON (.json) and plain text (.txt).

How to use it
1. Open a conversation on Google AI Studio.
2. Click the extension icon in your toolbar.
3. Turn "Include Reasoning" on or off.
4. Pick a format. The file downloads straight away.

Privacy
Everything happens in your browser. The extension reads only the AI Studio tab you export from, collects no data, has no analytics and talks to no server.

Support
Press Feedback in the popup to send praise, a bug or an idea; no account needed. It opens vullki.com in a new tab, and the link carries only the extension's name and version. You can also open an issue on GitHub (github.com/Vullki/ai-studio-exporter/issues).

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
| Screenshot (one) | 1280×800 | ✅ Ready for v1.4.0 | `AI-STUDIO-ICONS/store-screenshot-1.4.0.png` |
| Small Promo Tile | 440×280 | ✅ Ready (v1.3.0) | `AI-STUDIO-ICONS` |
| Marquee Promo Tile | 1400×560 | ✅ Ready (v1.3.0) | `AI-STUDIO-ICONS` |

### Screenshot Notes
The live screenshot still shows the v1.2.0 popup ("Alpha Build", old Report Bug icon). Replace it with the v1.4.0 one, same framing. The promo tiles show no popup and stay valid. Worth adding later: one shot of an exported note open in Obsidian (table, code block, math and the folded Thinking callout), since that is what v1.3.1 improves.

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
**Contact email (public):** admin@vullki.com (verified)
**Support URL:** https://github.com/Vullki/ai-studio-exporter/issues
**Homepage URL:** https://ai-exporter.pro
The manifest's `homepage_url` and the popup's GitHub / issues links point at `github.com/Vullki/ai-studio-exporter` since rename PR #1 was merged (2026-11-30), so v1.3.1 is the first Store version without the old DVRK-ORG links.

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.4.0 | 2026-12-22 | Feedback button in the popup (opens vullki.com/feedback in a new tab), in place of the Report Bug icon. Exports unchanged, no new permission. | Prepared, not submitted |
| 1.3.1 | 2026-11-30 | Rebuilt extraction for AI Studio's current page: correct user/model turns, full long chats, thinking attached to its answer, no UI text, real Markdown (tables, code, lists, checklists, math, footnotes). PDF no longer cut off after the first page; tables as a grid. | Published 2026-12-01 |
| 1.3.0 | 2026-03-20 | First public release (after 4 review rounds). | Published |

## Review Notes

### Known Issues / Limitations
- PDF export uses a built-in font without Arabic or Cyrillic glyphs; such text is replaced by a short note in the PDF (emoji are left out). Markdown, JSON and TXT keep everything.
- Attachments in a chat (images, audio, files) are noted as `[Attachment: ...]`, not exported.
- If AI Studio changes its page structure again, export will stop with a clear "No conversation found" message instead of producing a broken file.

### Rejection History
| Date | Reason | Fix Applied | Resubmitted |
|------|--------|-------------|-------------|
| 2026-02-14 | Unused `scripting` permission | Removed; declarative content script | Yes |
| 2026-02-17 | Remote Google Fonts + unused `downloads` | Fonts bundled; Blob downloads | Yes |
| 2026-03-14 | "Remotely hosted code" (Vite `crossorigin`, jsPDF CDN string) | `stripCrossorigin` plugin + `@rollup/plugin-replace` | Yes, approved 2026-03-20 |

## Submission 2026-11-30 (v1.3.1)
- Package `releases/ai-studio-exporter-v1.3.1.zip` (git-ignored), 107 files, 1,805,831 bytes, SHA-256 `50a4bff5c8341724840d023c8a0e4eeb5b1b876fa3d57ecad371bdf7f9a31ecc`. Same permissions as 1.3.0 (`activeTab` + `*://aistudio.google.com/*`), so users see no new permission prompt.
- Store description edited to match the real features: removed the claims of YAML frontmatter, tags and wikilinks (the export never added them), added Whole Conversations and the PDF script limit, GitHub link moved from DVRK-ORG to Vullki.
- Privacy policy URL changed as above. Homepage `ai-exporter.pro` and support URL `github.com/vullki/ai-studio-exporter/issues` checked: both 200.
- Submitted for review with "publish automatically after review" ticked. Approved and published on 2026-12-01.
