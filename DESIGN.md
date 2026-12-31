# Balonca design notes

Goal: **professional first, friendly second**. Calm pastel surfaces, one confident violet accent, generous space,
modest corners, almost no borders, subtle motion. Small playful touches (the mascot) only where they help; never a game.
The December 2026 redesign and its reasoning are in `docs/redesign-audit.md`.

## Colour
All colours are CSS variables in `src/styles/tokens.css`. Light and dark are **separate palettes**, not an inversion.
Components never hard-code colours, except the subtitle overlay (it sits on arbitrary video and has its own fixed
palette) and the player in fullscreen (always on black).

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#fbf8ff` | `#141220` | page |
| `--surface` | `#ffffff` | `#1e1b2e` | cards, inputs, sheets |
| `--surface-2` | `#f3eefc` | `#272339` | quiet areas inside surfaces, segmented controls, meaning box |
| `--text` | `#29243d` | `#f0ecfa` | body |
| `--muted` | `#655e80` | `#aaa3c4` | secondary text (≥ 4.5:1 everywhere), switch track when off |
| `--line` | `#e6dff5` | `#322d49` | input and secondary-button borders |
| `--line-soft` | `#efe9fa` | `#2a2640` | hairlines between rows inside a surface |
| `--card-border` | transparent | `#2c2842` | cards: tone + soft shadow in light, a hairline in dark |
| `--accent` | `#6a4bd8` | `#b6a6ff` | actions, links, active states |
| `--accent-ink` | `#ffffff` | `#181326` | text on accent (≥ 4.5:1) |
| `--accent-soft` | `#ece6ff` | `#2e2852` | selected things, icon tiles |
| `--good` / `--danger` | `#1b7a54` / `#c0334f` | `#52d6a0` / `#ff7a93` | status text |
| `--now-bg` | accent 16 % | accent 20 % | the transcript line playing, the sentence being read aloud |
| `--pink` | `#ff8fb8` | `#ff9dc2` | mascot cheeks only |

### Word status (one system everywhere)
Transcript, subtitles, reader, word card, word list, legend. **Never colour alone**: each state has its own line style.

| Status | Meaning | In text | In cards and lists |
|---|---|---|---|
| new | never saved | plain; a faint **dotted** underline (`--st-new-line`) when "colour words" is on | pill "Yeni" with a dotted mark |
| learning | in the word bag | soft fill `--st-learning-bg` + **solid** underline `--st-learning-line` | pill "Öğreniliyor" with a filled mark; "Tekrar zamanı" when due |
| known | "I know this", or learned in review | quieter ink `--st-known-ink` (= `--muted`), no line | green pill "Biliyorsun / Öğrenildi" with ✓ |

The legend under the transcript shows the three samples ("Aa").

## Typography
- **One family: Inter** (variable), self-hosted through `@fontsource-variable/inter`: no third-party requests, the
  CSP stays strict. (Nunito + Atkinson Hyperlegible were replaced on 10 Dec 2026 at the owner's request: they read
  as too playful.)
- Weights: 400 body, 600 buttons and labels, 650 strong UI text, 700 headings (letter-spacing −0.015 em).
  No 800.
- Group headings inside cards are small uppercase muted labels (0.72–0.8 rem, letter-spacing 0.06 em).
- Reading mode: `readSize` default 22 px, line-height 1.85, measure `66ch`.

## Spacing, shape, depth
- Scale: 4 · 8 · 12 · 16 · 24 · 40 px (`--space-1…6`).
- Radius: 12 px cards and sheets (`--radius`), 8 px buttons, inputs, chips and segmented controls (`--radius-sm`),
  6 px small tags and status pills (`--radius-xs`). Fully round only for progress bars, switches, dots and count
  badges. No pill-shaped buttons.
- Depth: cards are separated by tone and one soft shadow (`--shadow`); only floating things (word popover, sentence
  fold, menus, the reader's player bar) get `--shadow-lg`. Borders only on inputs and secondary buttons.
- Every tap target is at least 44 × 44 px. Inline words in text are the exception by design (they are text).

## Shared building blocks (`src/styles/base.css`)
- `button`, `button.primary`, `button.ghost` (no frame until hovered), `button.icon` (44 px square), `.big` (52 px).
- `.btn` / `.btn.primary`: links that look like buttons.
- `.seg`: segmented choice for 2–4 options (`role="radio"` + `aria-checked`), used in Settings, the video Settings
  tab and the word-bag language switch.
- `.pill` (`.learning`, `.known`, `.due`): status pills.
- `.linkish`: text-link buttons with a 44 px hit area.
- `.spinner`, `.skel` (loading placeholder lines), `summary.fold` (disclosure with a turning chevron).
- Switches in Settings: `input[type=checkbox][role=switch]`, the whole row is the label.

## Layouts
- **Navigation.** Phones: a bottom tab bar with five tabs (Ana sayfa · İzle · Kütüphane · Oku · Kelimeler); the due count sits on
  Kelimeler. Desktop: the same five links in the header. Settings: a gear icon in the header on every size; Help is
  linked from Settings. The video library (`#/kutuphane`) has its own tab, because Watch reopens the last video; it also has a paste-a-link field.
- **Home.** Answers "what next?": a review card with one big primary button when cards are due (plus the daily goal
  bar), "Kaldığın yerden devam et" (last video with thumbnail, last text with % read), then two calm choices
  (Video izle / Metin oku). First visit only: hero with the mascot, the learning-language question, "how it works".
  No streak flame on Home.
- **Landing** (`src/routes/Landing.svelte`, signed out on `#/` when accounts are on). Hero (title, one lead line,
  "Google ile başla" + "Giriş yap", a muted note on how sign-up works) next to a still picture of the Watch screen
  drawn with the real tokens (subtitles, transcript with the three word states, a word card). Then three ways
  (İzle · Oku · Tekrarla, icon inline with the heading), the word-status legend, and a closing call with the mascot.
  Signed out, the header shows only a language switch and "Giriş yap"; the bottom tab bar is hidden.
  Other pages still lead to the sign-in form.
- **Watch.** Desktop: video (sticky) left, tabs (Transkript / Kelimeler / Ayarlar) right; the playing line has
  `--now-bg` and an accent bar. Phone (portrait): video at the top, transcript fills the middle, and the player
  buttons sit in a bar above the tab bar (`--ctl-h`): previous line · repeat · play · next line · speed (one tap
  cycles) · ⋯ (subtitle place/size, fullscreen, another video, library). Fullscreen and landscape keep the
  buttons under the video.
- **Word card.** One body everywhere (`WordHead` + meaning box + actions): the word and a listen button, the
  dictionary form ("Sözlük biçimi: de ochtend"), the status pill, "Bu cümlede" meaning in a `--surface-2` box
  (skeleton lines while it loads, so the card doesn't jump), part of speech, the English dictionary line, other
  meanings, then "Kelimelerime ekle" (primary) and "Biliyorum". Quiet links: sentence translation (reading),
  word-for-word, show in another language, "this meaning is wrong". A **bottom sheet** under 600 px, a
  **popover** next to the word above that. The meaning language is the learner's meaning language, else the
  translation language, else the app language (`meaningTarget` in `src/lib/settings.ts`), so no question comes
  first. The word list uses the same head; details fold open with the chevron.
- **Read.** The page is the paper: one centred column, no card. The sentence being read gets `--now-bg`; the
  current sentence when paused gets a thin underline. A sentence's translation, word for word, listening tools and
  (on request) grammar fold open **right under the sentence**. The sentence button is hidden until hover, the
  sentence being read, or the first sentence (a hint). The player bar floats at the bottom (fixed above the tab
  bar on phones) and has a "this sentence" button.
- **Words.** Title (+ language switch when there are several bags), a review card (count, learned bar, "N gün üst
  üste" as a plain number), search + sort, status filter chips (Tümü · Tekrar zamanı · Öğreniliyor · Öğrenildi, with
  counts), then the cards. CSV and "empty this bag" under "Bu torba"; full backup in Settings → Veri.
- **Review.** A focus screen: close button, progress bar, "N kart kaldı". The big word, its sentence, then
  "Cevabı göster"; on the back, three grade buttons (Bilemedim / Bildim / Çok kolay) with the next interval. On
  phones it fills the screen and the buttons sit at the bottom under the thumb. End screen: the mascot, "N kart",
  how many you knew and how many come back.
- **Settings.** One page, plain groups: Sen (language, level, daily goal) · Altyazılar (translation language,
  subtitle size and style, switches; more under "Daha fazla") · Okuma (voice, speed, text size, switches) · Görünüm
  (text size, theme, app language) · Hesap · Veri (backup / restore). Rows: label (+ one muted line) on the left,
  the choice on the right; stacked on phones.

## States
- `EmptyState` (mascot, a short warm title, one muted line, actions) for: no words, no texts, no words from this
  video, no subtitles found, no video yet, waiting for subtitles, page not found, text not found, library empty.
- Loading: `.spinner` + a status line ("Altyazı YouTube’dan geliyor…", translation progress with a bar), skeleton
  lines in the word card.
- Errors: one plain sentence in `--danger` plus a "Tekrar dene" link where retrying makes sense.
- Offline: `Offline.svelte`, one calm line under the header ("İnternet yok. Kelimelerin ve tekrarların yine
  çalışır…"), from the `online`/`offline` events.
- Text is Turkish first, English second (`src/lib/i18n`).

## Subtitles
Four overlay styles, all tested against bright video: **boxed** (default, adjustable darkness), **outlined**,
**shadow**, and **high contrast** (yellow `#ffe14a` on solid black, ≈ 15:1). Size scales with the video width.

## Motion
Page enter (6 px rise + fade, 250 ms), word popover rise (140 ms), bottom sheet slide (200 ms), sentence fold
(180 ms), mascot bob (3 s, empty states and onboarding only). No hover lift on buttons. A global
`prefers-reduced-motion` rule turns all animation and transitions off.

## Accessibility
Tap targets ≥ 44 px, text ≥ 4.5:1 in both palettes (checked with axe-core and a contrast script on every screen,
390 and 1440 px, light and dark), a level-one heading on every screen, ARIA tablist for the video tabs, dialogs for
the word card, `role="radio"` for segmented choices, `role="switch"` for switches, aria-live for toasts and status
lines, full keyboard use (Space, ←/→, R, F, W on Watch; 1/2/3 in Review; Escape closes cards and folds).

## Mascot
A **speech bubble with a friendly face** ("Balon"): rounded-square bubble with a small tail, two dot eyes, a smile and
pink cheeks. Flat, single accent colour, no outline. It appears only for **brand** (logo, favicon), **empty
states**, **onboarding** and **success** (review finished). Never in dense UI. It is a plain SVG in
`src/components/Mascot.svelte`; colours follow the theme.

## Icons
All icons come from `src/components/Icon.svelte` (24 × 24 line icons, `currentColor`), so they look the same on
every phone. No emoji as icons; emoji only inside empty-state text (🫧).

## Voice
Warm, short, plain. Turkish first, English second. Say what happens next, not what went wrong in technical terms.
