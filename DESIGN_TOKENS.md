# URJASATHI Unified Design Tokens

**Single Color System (Consumer Electric Blue Light)** applied consistently across **Auth, Consumer Portal, Operator Command Center, Field Technician App, and Admin Governance**.

## Color System (`src/app/globals.css` CSS Variables as RGB triplets)

### Brand & Surface Palette (Light Default)
| Token | Hex | RGB Triplet | Usage |
| --- | --- | --- | --- |
| Primary (`electric-blue`) | `#005FAF` | `0 95 175` | Primary buttons, active navigation, key links, focus rings |
| Primary Container | `#D4E3FF` | `212 227 255` | Active pill highlights, soft blue chips |
| On Primary Container | `#001C3A` | `0 28 58` | Text/icons inside soft blue containers |
| Secondary (Deep Utility Blue) | `#123E72` | `18 62 114` | Supporting brand accents, technician/action headers (no burgundy/red!) |
| Secondary Container (Ice Blue) | `#E3EEFC` | `227 238 252` | Supporting tinted containers |
| On Secondary Container | `#0C294D` | `12 41 77` | Text/icons inside ice blue containers |
| Surface | `#FDFBFF` | `253 251 255` | Page background |
| Surface Card | `#FFFFFF` | `255 255 255` | Cards, panels, modals, bars |
| Surface Container | `#EFF0F9` | `239 240 249` | Subtle inputs, headers, muted fills |
| Surface Container High | `#E1E2EB` | `225 226 235` | Hover states, chart tracks |
| On Surface | `#191C22` | `25 28 34` | Primary text |
| On Surface Variant | `#44474E` | `68 71 78` | Secondary labels and captions |
| Outline | `#74777E` | `116 119 126` | Strong dividers/icons |
| Outline Variant | `#C4C6CE` | `196 198 206` | Hairline borders |

### Semantic Status Colors (Reserved Strictly for Meaning)
| Token | Hex | Usage |
| --- | --- | --- |
| Success | `#006D30` | Normal / Resolved / Verified states only |
| Warning | `#904D00` | SLA risk warnings & Needs Review chips only |
| Error | `#BA1A1A` | Safety hazard alerts, urgent breaches & destructive Sign Out / Remove actions only |

*(An optional dark mode toggle in the Operator/Admin header switches to cool charcoal/blue tokens — zero pink/burgundy.)*

## Typography (`next/font/google`)
- **Display / Headline / Title / Body / Label:** `Inter` (`--font-inter`) + `Noto Sans Devanagari` fallback
- **Mono (IDs, timestamps, scores, hours, coordinates):** `Spline Sans Mono` (`--font-spline-mono`) with `tabular-nums`

## Radii & Spacing
- Radii: `sm` `4px`, `DEFAULT` `8px`, `md` `12px`, `lg` `16px`, `full` `9999px`
- Spacing: `gutter-xs` `4px`, `gutter-sm` `8px`, `gutter-md` `16px`, `gutter-lg` `24px`, `gutter-xl` `32px`, `section` `48px`
