# Driver CRM — Brand

**Status:** v1 for review · **Date:** 2026-12-17 · See it live at `/brand`.

## 1. Strategy

| | |
|---|---|
| **Category** | Recruiting operations tool for US trucking: an internal CRM, not a marketing product. |
| **Audience** | Recruiters who make dozens of calls and texts a day, often on a phone between calls. They need speed and certainty, not delight. |
| **Job** | Turn messy screenshots of leads into one clean, shared pipeline, with no duplicates and no lost follow-ups. |
| **Personality** | Calm · precise · operational · trustworthy. Like a well-run dispatch board. |
| **Voice** | Short, plain, specific. "Already in base · Texted · Rita." Never cute, never shouty. |
| **Avoid** | Generic SaaS gradients and purple AI glow; trucking clichés (flames, chrome, eagles, flags); clip-art trucks; stock photos of smiling drivers; sparkle icons. |

## 2. Name

"Driver CRM" stays as the working name. Three short, ownable alternatives:

| Name | Rationale |
|---|---|
| **Onelane** | Comes straight from the tagline and the logo: every lead, one shared lane. Easy to say on a call. |
| **Laneup** | "Line up" drivers in lanes: a verb recruiters can use ("laneup that batch"). |
| **Rowline** | The product's core action: a screenshot becomes a row. Quiet, tool-like. |

Your choice. Nothing in the code depends on the name except the wordmark and `<title>`.

## 3. Core metaphor and logo

**Method: metaphor fusion — lane marking + list row.**

A highway lane line is dashed. Our leads arrive the same way: in fragments, from screenshots, chats and sheets. The symbol is **three lanes seen from above**. The top lane starts as two lane dashes and **merges into solid**, a fragmented lead becoming a clean row. The two lanes below are the shared pipeline. The lanes also read as table rows, which is what the product produces.

Review history: two earlier drafts (dashes above one bar, and dots flowing into a bar above one bar) were rejected because two rows in a rounded square read as a neutral-face emoji. Three rows remove the face and add direction: left to right, scattered to solid.

### Construction (32-unit grid)

```
 0  2    7   10 12  15 17     19     25    30 32
 ┌──┬──────────────────────────────────────┬──┐
 │  │ container 28×28, corner radius 7      │  │
 │  │     ▬   ▬   ▬▬▬▬▬▬▬▬    y  8.5 → 11.5  │  │ dashes 3, gap 2, solid 8
 │  │     ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬    y 14.5 → 17.5  │  │ full lane 18
 │  │     ▬▬▬▬▬▬▬▬▬▬▬▬        y 20.5 → 23.5  │  │ last lane 12 (list rhythm)
 └──┴──────────────────────────────────────┴──┘
```

- Bars are 3 units tall with 3-unit gaps: an even rhythm that stays crisp at 16 px (1.5 px bars).
- The block 8.5 → 23.5 is centred exactly in the 32 grid; lanes start on one left edge (x = 7), like table rows.
- The dash gap (2) is smaller than the row gap (3), so dashes read as one broken lane, not as separate marks.
- Corner radius 7/28 echoes the 12 px card radius at icon scale.
- The 512 px app icon is the same drawing ×16 with the container full-bleed.
- All files are generated from one spec: `python3 scripts/build-logo.py`.

### Files

| File | Use |
|---|---|
| `public/brand-assets/symbol.svg` | Symbol on accent, 32 × 32 |
| `public/brand-assets/symbol-mono.svg` | One-colour symbol (`currentColor`), for stamps, faxes, dark UI |
| `public/brand-assets/wordmark.svg` | Symbol + "Driver CRM" |
| `public/brand-assets/app-icon-512.svg` | App icon, 512 × 512, full-bleed accent |
| `app/icon.svg` | Favicon (served by Next.js) |

The wordmark is Inter 600 at −0.2 px tracking, set next to the symbol at 2/3 of its height.

## 4. Tagline

**Every driver, one lane.**

Specific to the product (no duplicates, one pipeline), says the metaphor out loud, and works on a badge.

## 5. Color

One accent, used sparingly: **Highway green `#0f7a4a`** (dark mode `#3fae7a`). It is the green of US guide signs: the color drivers already read as "this way". It is the only "click me" color: primary buttons, links, focus rings, the logo.

| Token | Light | Dark | Role |
|---|---|---|---|
| canvas | `#f7f7f4` | `#141413` | page floor |
| surface | `#ffffff` | `#1c1c1a` | cards, tables |
| ink | `#26251e` | `#f2f1ec` | headlines |
| body | `#5a5852` | `#b9b7ae` | text |
| muted | `#747166` | `#8d8a80` | captions (brief's `#807d72` darkened to pass WCAG AA) |
| accent | `#0f7a4a` | `#3fae7a` | the one action color |
| danger | `#cf2d56` | `#e4577a` | destructive, validation |

Status pills use the pastel set in `styles/tokens.css`. Every pill passes 4.5:1, which a unit test enforces. The Hired gold was darkened from `#c08532` to `#9c661f` so its white text passes.

## 6. Type

- **Inter** (variable, `ss03` + `cv11`). Display at weight 400 with negative tracking; 600 only for small titles and labels.
- **JetBrains Mono** for phone numbers, emails in tables, IDs and counts, so digits line up and a misread "1/7" is easier to catch.

## 7. Image direction

No photography. Abstract **lane lines in perspective** and a fine **halftone dot texture** (like printed road maps). Always monochrome ink on canvas, or canvas on charcoal; the accent appears at most once per image.

## 8. System details

Status pills (11 px, uppercase, 0.88 px tracking), the pill-shaped primary CTA, 8 px inputs with hairline borders, frosted sticky bars, and a 0.97 press scale. See `/brand`, panel 9.
