# L2J Météo — design system

Built 2026-12-17 with `apple-design` (emilkowalski/skills), `replica` (Jakeschincariol/replica-skill) and `replica-suite` (yazzang-homelab/replica-suite). Every token below is the only source of its kind: components never carry a raw hex, size or duration.

## Colour roles
| role | value | use |
| --- | --- | --- |
| bg | `#08090C` | page base, under the sky gradient |
| surface | `rgba(255,255,255,.062)` | cards, glass |
| surface-strong | `rgba(255,255,255,.10)` | hover, pressed rows |
| surface-sunken | `rgba(0,0,0,.22)` | segmented track, input |
| border | `rgba(255,255,255,.11)` | card and row edges |
| border-strong | `rgba(255,255,255,.20)` | sheet edge |
| text | `#F5F2EC` | primary |
| text-muted | `#B4AFA5` | labels, secondary |
| text-dim | `#948E83` | meta, hints |
| accent | `#D9B45C` | brand gold: focus, now, sun |
| on-accent | `#171309` | text on gold |
| danger | `#FF6F61` | error |
| success | `#7ED0A0` | reserved |

Sky: two per-condition gradients (`--sky-a`, `--sky-b`) plus a glow (`--sky-c`), one pair for day and one for night. Changing city or condition cross-fades 520 ms; it never snaps.

## Type
System font stack, optical sizing left to the platform. Scale: 11, 12, 13, 15, 17, 20, 24, 34, and a display clamp `4rem → 6rem`.
Tracking is size-specific: display `-0.045em`, body `0`, labels `+0.12em` uppercase. Leading: 0.95 on the display temperature, 1.5 on body. Hierarchy comes from weight as much as size (200 display, 500 emphasis, 600 labels).

## Space, radius, elevation
4 px base: 4, 8, 12, 16, 20, 24, 32, 40, 56.
Radii: 12 (field), 20 (metric, hour), 28 (card, sheet), full (pill, icon button).
Glass: `blur(24px) saturate(150%)`, `inset 0 1px 0 rgba(255,255,255,.07)` as the light catching the top edge, shadow `0 10px 30px rgba(0,0,0,.30)`.

## Motion
Springs, not fixed tweens: `cubic-bezier(.22,1,.36,1)` at 320 ms for movement, 140 ms for press feedback. Press = scale .97 on pointer-down, not on release. The sheet materialises (translate + scale + opacity) and the backdrop dims, both interruptible. Everything is replaced by a 1 ms cross-fade under `prefers-reduced-motion`.

## Components
- **App bar** — translucent, 20 px blur, scroll-edge fade instead of a 1 px divider, city button (name + region) and a 40 px refresh icon button.
- **City sheet** — modal dialog, own backdrop blur, search field with focus ring in accent, listbox with arrow/Enter navigation, empty message, Escape and backdrop close.
- **Hero** — city, display temperature, condition, max/min, felt temperature.
- **Hourly strip** — horizontal scroll-snap, 24 items, current hour marked with accent-soft fill, precipitation chance only above 20 %.
- **Daily list** — day, icon, chance, range bar positioned on a shared min/max scale, min and max.
- **Metric tile** — label with 14 px icon, value with unit, one sentence of meaning.
- **Sun card** — arc with a dot placed from the real time between sunrise and sunset, day length.
- **States** — skeleton shaped like the content, error with retry, empty with search, all with the same layout rhythm.

## Accessibility
Every control is a real button or input; focus-visible ring is 2 px accent; the daily rows and hourly cells carry full aria-labels; live region announces city, temperature and condition after each load; 390 px and 1440 px layouts; keyboard-only flow works from search to city change; contrast checked, AA floor.

## What is ours
Icons are drawn here as inline SVG. Layout, copy, colours and motion are ours. Nothing is taken from Apple's app or its assets; the pattern (current, hourly, daily, metrics) is the part users expect.
