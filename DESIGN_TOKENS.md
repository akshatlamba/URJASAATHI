# URJASATHI Design Tokens & Screen Audit

> **Audit Source:** Extracted directly from the 8 Stitch HTML exports in [`stitch_urjasathi_ai_grievance_triage/`](stitch_urjasathi_ai_grievance_triage/).
> **Note on `screen.png`:** The uploaded archive (`stitch_urjasathi_ai_grievance_triage.zip`) contained `code.html` for each of the 8 screens and no `screen.png` image files; all visual tokens, layout structures, and component patterns below are verified directly from those 8 `code.html` files.

---

## 1. Color Tokens

### Brand & Surface Neutrals
| Token | Tailwind Key | Hex / Value | Usage |
| --- | --- | --- | --- |
| Ink Navy | `ink-navy` / `light-secondary` / `light-on-surface` | `#0F1E2E` | Sidebar bg, primary text, headings, secondary buttons |
| Warm Paper | `warm-paper` / `light-surface` | `#F6F4EF` | Page canvas base & glass top bar tint (`#F6F4EF/85`) |
| Pure White | `pure-white` / `light-surface-container-lowest` | `#FFFFFF` | Flat data cards, table surfaces, inputs, sticky mobile footer |
| Paper Low | `light-surface-container-low` | `#EFECE4` | Subtle inset panels, table sub-headers, badge backgrounds, inactive bar tracks |
| Paper Mid | `light-surface-container` | `#E8E4DA` | Hover surfaces on subtle containers |
| Muted Ink | `light-on-surface-variant` | `#4A5562` | Secondary labels, helper text, metadata |
| Outline | `light-outline` | `#8B867C` | Muted sidebar subtitles, neutral chart series, line icons |
| Hairline Border | `hairline-border` / `light-outline-variant` | `#DAD6CC` | 1px card borders, table dividers, input borders, gridlines |

### Brand Accent
| Token | Tailwind Key | Hex / Value | Usage |
| --- | --- | --- | --- |
| Electric Amber | `electric-amber` / `light-primary` | `#F2A900` | Active nav item, primary CTAs, active step indicator, chart highlights, `border-t-[3px]` accent |
| On Primary | `light-on-primary` | `#0F1E2E` | Text/icons on Electric Amber |
| Primary Container | `light-primary-container` | `#FDF3D7` | Active queue row highlight, current timeline step bg |
| On Primary Container | `light-on-primary-container` | `#0F1E2E` | Text inside primary container |

### Semantic Status Colors
| Token | Tailwind Key | Hex / Value | Usage |
| --- | --- | --- | --- |
| Safety Red | `safety-red` / `light-error` | `#C8372D` | Safety alerts banner, `URGENT` pills, `Escalate` button, SLA breach bars, `border-l-[3px]` hazard indicator |
| On Error | `light-on-error` | `#FFFFFF` | Text/icons on solid red banners & buttons |
| Error Container | `light-error-container` | `#FCEAE8` | Triggered SOP rule box, waiting timer badge, safety keyword chips |
| On Error Container | `light-on-error-container` | `#7A1B14` | High-contrast text inside error containers |
| Warning Amber | `light-warning` | `#D98E04` | `HIGH` priority badge border, false-alarm confirmation border |
| Warning Container | `light-warning-container` | `#FDF3D7` | `HIGH` priority badge bg, low-confidence (`< 0.75`) chip bg |
| On Warning Container | `light-on-warning-container` | `#5C3D00` | High-contrast text inside warning containers |
| Normal Green | `normal-green` / `light-success` | `#2F7D5B` | `Accept` button, completed timeline checkmarks, SLA success bars |
| On Success | `light-on-success` | `#FFFFFF` | Text/icons on solid green |
| Success Container | `light-success-container` | `#E6F3ED` | `NORMAL` priority badge bg, confirmation banners/toasts |
| On Success Container | `light-on-success-container` | `#184A34` | High-contrast text inside success containers |

### Background & Auxiliary Chart Values Found in Stitch
- **Engineering Grid Paper (`.bg-grid-paper`):** `background-color: #F6F4EF` with `24px × 24px` `1px` gridlines (`rgba(15, 30, 46, 0.03)`).
- **Chart Auxiliary Fills (`analytics/code.html`):** `#F0ECE1` (donut background ring & trend area fill), `#4A5568` (SVG donut subtitle label).

---

## 2. Typography Tokens

### Font Families (`next/font/google`)
- **UI & Headings (`display`, `headline`, `title`, `body`, `label`):** `IBM Plex Sans` (`400`, `500`, `600`, `700`)
- **Numeric, IDs, Timestamps, Scores (`mono`):** `IBM Plex Mono` (`400`, `500`, `600`) with `tabular-nums`
- **Consumer Editorial Headings (`.font-serif-editorial`):** `Newsreader` (`500`, `600`, optical size `6..72`) — used on `/file-complaint` and `/track/[id]`
- **Hindi Script Support:** `Noto Sans Devanagari` (`400`, `500`, `600`, `700`) — wired for the English / हिन्दी toggle on consumer routes

### Type Scale (from Stitch Tailwind Config)
| Token | Font Size | Line Height | Letter Spacing | Weight | Typical Usage |
| --- | --- | --- | --- | --- | --- |
| `display-lg` | `42px` | `48px` | `-0.8px` | `500` | KPI numerals |
| `headline-lg` | `22px` | `28px` | `-0.2px` | `600` | Operator top-bar page titles (`uppercase`), consumer quote text |
| `headline-md` | `16px` | `22px` | `0px` | `600` | Card/section titles (`uppercase`), hazard card titles |
| `title-md` | `15px` | `22px` | `0px` | `600` | Readout values, category tile labels, timeline step titles |
| `body-md` | `14px` | `20px` | `0px` | `400` | Complaint text in tables, body copy |
| `body-sm` | `13px` | `18px` | `0px` | `400` | Secondary descriptions, helper notes, office names |
| `label-lg` | `13px` | `18px` | `0.2px` | `600` | Button text, sidebar nav labels, tab labels |
| `label-sm` | `11px` | `16px` | `0.9px` | `600` | Uppercase tracked field labels (`uppercase`), table headers, micro-badges |
| `mono-md` | `13px` | `18px` | `0px` | `500` | Complaint IDs (`DEMO-101`), confidence scores, hours, phone numbers |
| Consumer Serif H1 | `30px` | `leading-tight` | — | `500` | `/file-complaint` & `/track/[id]` page title (`Newsreader`) |
| Consumer Serif H2 | `20px` | `leading-snug` | — | `500` | `/track/[id]` confirmation banner heading (`Newsreader`) |

---

## 3. Radii, Spacing, Borders & Motion

### Border Radii
- `sm`: `4px` (language toggle pills, legend swatches)
- `DEFAULT` / `md` / `lg`: `6px` (cards, buttons, inputs, banners, side/icon tiles)
- `full`: `9999px` (priority pills, confidence pills, status circles, progress tracks, switches)

### Spacing Scale
- `gutter-xs`: `4px`
- `gutter-sm`: `8px`
- `gutter-md`: `12px`
- `gutter-lg`: `16px`
- `gutter-xl`: `24px`
- `section`: `32px`
- `page-margin`: `24px`

### Surface, Border & Elevation Rules
- **Flat Cards:** `bg-light-surface-container-lowest border border-light-outline-variant rounded` (`1px` solid `#DAD6CC`, zero drop shadows).
- **Accent Borders:**
  - Urgent / Hazard rows & cards: `border-l-[3px] border-l-light-error` (and `border-light-error` on Safety Alert cards).
  - Needs-review KPI card: `border-t-[3px] border-t-light-primary`.
  - Consumer quote block: `border-l-[3px] border-light-secondary`.
  - Active admin tab: `border-b-2 border-light-primary`.
- **Glass Top Bar (only blurred surface):** `bg-light-surface/85 backdrop-blur-md border-b border-light-outline-variant sticky top-0 z-30` (`top-9` on `/dashboard` beneath the sticky red safety alert bar).
- **Sidebar (`AppShell`):** `w-14 hover:w-56` (`56px` -> `224px`), `#0F1E2E` Ink Navy, `200ms cubic-bezier(0.2, 0, 0, 1)` width transition, labels fade in on group hover.

### Motion Tokens
- `state-change`: `120ms ease-out`
- `surface-enter`: `200ms cubic-bezier(0.2, 0, 0, 1)`
- `surface-exit`: `150ms cubic-bezier(0.3, 0, 1, 1)`

---

## 4. Notable Differences Between Prompt Spec & Stitch Export (Stitch Wins)
1. **Paper Grid Texture:** Stitch applies `.bg-grid-paper` (`24px` subtle `rgba(15, 30, 46, 0.03)` engineering grid on `#F6F4EF`), rather than flat `#F6F4EF`. We keep `.bg-grid-paper`.
2. **Admin Screen Consolidation:** Stitch combines Model Performance and Audit Log into one two-tab page (`urjasathi_model_performance_audit_log`). We will expose both `/admin/model` and `/admin/audit` routes sharing that exact header + tab strip so each URL opens the corresponding tab.
3. **Priority Icons in Compact Table:** Stitch's Dashboard table includes icons inside every priority badge (warning triangle for `URGENT`, lightning bolt for `HIGH`, check for `NORMAL`), whereas the Triage Workbench omitted icons in the table cells. Per the hard rule ("every priority/status pill has an icon plus text"), `PriorityBadge` will always include icon + text.
4. **Charts Implementation:** Stitch uses inline SVGs and CSS horizontal bars; the stack requires `react-plotly.js` (`dynamic import, ssr: false`). We will render the Analytics & Model Governance charts with Plotly styled strictly to Stitch's palette and typography.
5. **Hindi Font:** Stitch includes `IBM Plex Sans`, `IBM Plex Mono`, and `Newsreader`; we also load `Noto Sans Devanagari` via `next/font/google` for crisp Devanagari rendering when toggled to `हिन्दी`.
