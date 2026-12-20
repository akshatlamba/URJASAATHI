# URJASATHI Unified Design Tokens

Source of truth: `stitch_urjasathi_unified_design_system.zip` (27 screens across Auth, Consumer, Operator, and Field Technician).

## Color System (CSS Variables in `src/app/globals.css` as RGB triplets)

### Brand & Semantic Accents
| Token | Light | Dark | Usage |
| --- | --- | --- | --- |
| Primary (`electric-blue`) | `#005FAF` (`0 95 175`) | `#4A92EC` (`74 146 236`) | Primary actions, active links, focus, links |
| Primary Container | `#D4E3FF` (`212 227 255`) | `#004786` (`0 71 134`) | Active pills, selected states |
| Secondary (`deep-burgundy`) | `#7C193F` (`124 25 63`) | `#E1698E` (`225 105 142`) | Brand accent, badges, technician/secondary highlights |
| Secondary Container | `#FFECEF` (`255 236 239`) | `#65022E` (`101 2 46`) | Secondary tinted containers |
| Success | `#006D30` (`0 109 48`) | `#006D30` | Normal / Resolved / Verified |
| Success Container | `#C5FFCA` (`197 255 202`) | — | Resolved banner background |
| Warning | `#904D00` (`144 77 0`) | `#904D00` | SLA warning / Needs review |
| Warning Container | `#FFDCC3` (`255 220 195`) | — | Warning chip background |
| Error / Safety | `#BA1A1A` (`186 26 26`) | `#BA1A1A` | Safety alerts, urgent hazards, SLA breach |
| Error Container | `#FFDAD6` (`255 218 214`) | — | Error banner background |

### Surfaces & Typography
| Token | Light (Consumer, Tech, Auth) | Dark (Operator & Admin) |
| --- | --- | --- |
| Surface | `#FDFBFF` (`253 251 255`) | `#171A20` (`23 26 32`) |
| Surface Container Lowest | `#FFFFFF` (`255 255 255`) | `#222831` (`34 40 49`) |
| Surface Container Low | `#EFF0F9` (`239 240 249`) | `#222831` (`34 40 49`) |
| Surface Container High | `#E1E2EB` (`225 226 235`) | `#2D3037` (`45 48 55`) |
| On Surface | `#191C22` (`25 28 34`) | `#EFF0F9` (`239 240 249`) |
| On Surface Variant | `#44474E` (`68 71 78`) | `#C4C6CE` (`196 198 206`) |
| Outline | `#74777E` (`116 119 126`) | `#8E9098` (`142 144 152`) |
| Outline Variant | `#C4C6CE` (`196 198 206`) | `#44474E` (`68 71 78`) |

## Typography (`next/font/google`)
- **Display / Headline / Title / Body / Label:** `Inter` (`--font-inter`) + `Noto Sans Devanagari` fallback
- **Mono (IDs, timestamps, scores, hours, coordinates):** `Spline Sans Mono` (`--font-spline-mono`) with `tabular-nums`

## Radii & Spacing
- Radii: `sm` `4px`, `DEFAULT` `8px`, `md` `12px`, `lg` `16px`, `full` `9999px`
- Spacing: `gutter-xs` `4px`, `gutter-sm` `8px`, `gutter-md` `16px`, `gutter-lg` `24px`, `gutter-xl` `32px`, `section` `48px`
