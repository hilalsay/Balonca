# Redesign audit (December 2026)

Measured on a local production build with a copy of the live database (`AUTH=off`, no AI model, no server voice),
headless Chromium at **390×844** and **1440×900**, light and dark: Home (new and returning), Watch, word card,
Read library, Reader + sentence panel, Words, Review (front and back), Settings, Library, Help.
Screenshots: `/tmp/claude-1002/s/350478540281/scratchpad/shots/before/` (temporary folder).
Nothing has been changed yet.

## The 10 biggest problems, ranked by how much they hurt daily use

Ranked for the main user: one person, on her phone, every day, mostly Watch and Review.

### 1. Watch on a phone: the transcript gets a quarter of the screen, and the controls are at the top
At 390×844 the stack is: video → seek bar → 6 buttons → "Hangi dile çevirelim?" → "Videoyu küçült / Listeyi büyüt"
handles → 3 tabs → known-words bar → **about 230 px of transcript** → 6-tab bottom nav. Prev / repeat / next sit
under the video, the hardest place for a thumb to reach. Speed is hidden in "⋯".
*Files:* `src/routes/Watch.svelte`, `src/components/VideoStage.svelte`, `AutoStatus.svelte`, `KnownBar.svelte`.
*Direction:* video sticks to the top, transcript fills the middle, and one control bar sits above the bottom nav
(prev line · repeat · play · next line · speed). The size/expand handles go away; the translation question becomes
a one-line banner that folds away once answered.

### 2. Word status colours say different things in different places, and one fails contrast
- The legend under the transcript says *learning = pink dashed line*, *known = green block*. The words themselves
  show *learning = violet fill + solid underline* and *known = text at 62 % opacity*. The popover's "Öğreniliyor"
  chip is pink.
- "Yeni" means **not saved** in the word popover and **saved but never reviewed** in the word list.
- Known words at 62 % opacity are about **4.4:1** on white, under the 4.5:1 rule.

*Files:* `WordRow.svelte`, `KnownBar.svelte`, `WordPopover.svelte`, `WordCard.svelte`.
*Direction:* one status system in `tokens.css` (`--st-new`, `--st-learning`, `--st-known`), each with a shape cue as
well as a colour (see Decisions), used by the transcript, the reader, the popover, the list and the legend.

### 3. Three different word cards
Tapping a word opens `WordPopover`. The word list uses `WordCard` plus a separate `WordMeaning` expander. Review
draws its own card. They use different layouts, labels ("Kaydet" vs "Kelimelerime ekle", "Anlamı" vs "📖"), and the
dictionary form and audio button show in some places and not in others. The first time someone opens a word, the
popover asks "which language should meanings be in?" before showing any meaning, even when that choice is already
known from the translation language.
*Files:* `WordPopover.svelte`, `WordCard.svelte`, `WordMeaning.svelte`, `Review.svelte`, `lib/wordpop.svelte.ts`.
*Direction:* one `WordSheet` body (word + audio, meaning in this sentence, dictionary form, status, "Add to my
words" / "I know this") shared by the popover (desktop), the bottom sheet (phone) and the word list's detail view.
The meaning language defaults to the translation language.

### 4. Home: the main action does not look like a button, and "continue" appears twice
The returning-user card's actions ("Kartlara başla", "Videoya devam et", …) render as **underlined text links**:
they use a `.btn` class that is only defined inside `Words.svelte`. Under it, two large mode cards repeat the
first-visit feature lists every day, and each card has its own "Kaldığın yerden devam et" row, which duplicates the
top card. Neither continue row shows progress.
*Files:* `src/routes/Home.svelte`, `src/components/TodayCard.svelte`.
*Direction:* the order of the brief: "Review N words" (one big primary button, only when cards are due), then
"Continue" (last video with thumbnail and time, last text with % read), then two calm choice tiles, "Watch a video"
and "Read a text". Feature lists only on the first visit.

### 5. Reading: highlights compete, translation lives somewhere else, and the text sits in a card in a card
- Three sentence states (*at*, *cur*, *sel*) in two close tints (violet 7 %, violet 14 %, pink 24 %) are hard to
  tell apart while listening.
- A speech-bubble icon after every sentence adds noise to the whole page.
- Translation and grammar open in a side panel or a 62 % bottom sheet. On a phone that sheet covers the text being
  read.
- At 1440 px the line length is right (about 70 characters), but the text box, its card and the panel float
  without a clear page.
- On a phone the floating player bar overlaps the last lines.

*Files:* `components/read/Reader.svelte`, `SentencePanel.svelte`.
*Direction:* a plain reading column (60–70 characters, bigger text, no card), one clear "now reading" highlight,
and a tap on a sentence folds its translation, word for word and grammar **open under the sentence**. No more
bubble icons; a fixed player bar sits above the nav with page padding below it.

### 6. Navigation: six tabs on the phone, seven links on the desktop
Bottom nav: Ana sayfa · İzle · Oku · Kütüphane · Kelimeler · Ayarlar, with labels at 0.72 rem. Desktop adds Yardım.
*Files:* `BottomNav.svelte`, `Header.svelte`.
*Direction:* four tabs (Home, Watch, Read, Words) on the phone. The video library moves inside Watch (its start
screen). Settings and Help go behind one icon button in the header on every size.

### 7. Word list: busy cards, no status filter, and the review end screen says almost nothing
Every card has four equal buttons (📖 Anlamı · ▶ 0:06 · ✏️ · ⋯), plus a language chip row, a "meanings in" line,
and an explanation of the "learned" rule in the hero. You can search and sort, but not filter by new / learning /
known. On a phone, the Review card's content floats in the middle of a mostly empty screen. The end screen says
"N kartı tekrar ettin" and nothing else.
*Files:* `routes/Words.svelte`, `WordCard.svelte`, `Review.svelte`.
*Direction:* compact rows (word, meaning, status mark) with search and status filter chips; tapping a row opens the
shared word card. In Review: a big word, the sentence, three clear grade buttons at the bottom, and an end screen
with the mascot and "12 words · 9 good · 3 again".

### 8. Settings are a wall, and split across three places
Settings → Temel is eight chip groups (about 24 pill buttons): text size, language, level, daily goal, translation
language, theme, UI language, voice. Gelişmiş hides seven checkboxes. Watch → Ayarlar repeats translation language,
"ask every video" and three switches. Reading has its own dialog. Backup and CSV export live at the bottom of the
word list.
*Files:* `routes/Settings.svelte`, `SettingsPanel.svelte`, `read/ReadSettings.svelte`, `routes/Words.svelte`,
`AccountBox.svelte`.
*Direction:* one Settings page in four groups (**Subtitles, Reading, Account, Data**, plus a short "You" group:
language, level, goal, look), plain one-line rows. Each row shows its current value and opens the choice. Watch and
Reader keep only a small "Aa" quick sheet (subtitle size and style, reading speed).

### 9. Missing and uneven empty / loading / error states
- There is **no offline handling** anywhere (`navigator.onLine` is never read). Without a network, each feature
  fails on its own with its own message.
- Empty states mix the mascot, a 📚 emoji and plain text (Library, NotFound).
- The spinner is written again in eight components.
- The word card changes height as a meaning arrives.

*Files:* `Transcript.svelte`, `ReadLibrary.svelte`, `Library.svelte`, `NotFound.svelte`, `WordPopover.svelte`,
`AutoStatus.svelte`, `Toasts.svelte`.
*Direction:* shared `EmptyState`, `Spinner`/skeleton and `Notice` components; one offline banner; warm Turkish-first
copy for "subtitle not found", "translation running", "offline", "nothing saved yet".

### 10. Finish: borders on everything, emoji as icons, a few hard-coded colours that break dark mode
- Every button, input and card has a 1.5 px border **and** a shadow.
- The Watch side panel is a card that holds a tab bar that holds cards.
- Every button lifts 1 px on hover.
- Emoji are used as icons (🎬 🎧 📖 📚 🌐 ✏️ 🗑 ⚙ ✨). They look different on every phone, and where no emoji
  font is installed they show as empty boxes.
- `ShowLang.svelte` puts `color: #fff` on the accent, which is **about 2.2:1 in dark mode** (accent `#b6a6ff`).
  The nav badge text is hard-coded too.

*Files:* `styles/base.css`, `ShowLang.svelte`, `BottomNav.svelte`, `Icon.svelte`, most screens.
*Direction:* surfaces separated by tone (bg / surface / surface-2) rather than lines; borders only on inputs and
secondary buttons; one shadow for floating things only; all icons from `Icon.svelte` (adding the missing ones);
every colour through tokens.

## Smaller things noticed (fixed along the way, not ranked)
- In the reader, the word "staat" keeps its "open" highlight after its card closes in one case.
- The desktop footer note runs two sentences together ("…için.Videolar…").
- The Review header's "Bitir" button and the grade buttons look the same weight as "Cevabı göster".

## Decisions (taste calls not covered by the brief; the calmer option, for you to review)
1. **Status marks**, LingQ-style but quieter, so a beginner's screen is not all colour:
   - *new* (never saved): plain text, with a faint dotted underline only when "colour words" is on;
   - *learning* (in the word bag): soft violet fill and a solid underline;
   - *known*: plain text in full ink (no fading), with a small ✓ only inside the word card and the list.

   Colour is never the only cue (underline style and icon). In the list, "Yeni" stops being used for saved words
   that were never reviewed; they say "Learning · not reviewed yet".
2. **Four bottom tabs.** The video Library becomes the Watch tab's start screen (and stays at `#/kutuphane`, so old
   links work). Settings and Help go behind a gear icon in the header.
3. **No streak flame on Home.** The streak number moves to the Words page as a plain "N days in a row", with no 🔥
   and no guilt text. The daily goal bar stays.
4. **The "how it works" steps and feature lists** show only to new users; returning users see the short Home.
5. **Borders**: keep `--line` for inputs and secondary buttons only; cards lose the border in light mode and keep a
   hairline in dark mode, where shadows do not show.
6. **Motion**: keep page enter and the word pop. Remove the 1 px hover lift on every button. The bottom sheet
   slides in at 200 ms. All of it is still off under `prefers-reduced-motion`.
7. **Token changes**:
   - add `--st-new / --st-learning / --st-known` and `--line-soft`;
   - `--muted` stays;
   - no other colour values change unless a contrast check fails.

## Decisions made while building (calmer option chosen; please review)
8. **Known words in text** are shown in `--muted` ink (5.6:1, so still readable), not faded with opacity. The ✓ is
   only in cards and lists. New words get a *faint* dotted line, and only while "colour words" is on.
9. **Meaning language**: when none is chosen, the word card and the reader use the translation language, then the
   app's language, instead of asking first. The question still appears if none of them fits.
10. **Watch on phones**: the "smaller video" toggle and the "bigger list" handle were removed; the transcript now has
    the room. The handle still appears (as "back to video") when the Settings tab opens full screen.
11. **Speed** on the player is one button that cycles 0.5× → 2×; the ⋯ menu keeps the full speed grid.
12. **Grammar** in the sentence fold loads only when "Gramerini göster" is tapped (it was loaded for every opened
    sentence). The translation still loads at once.
13. **The video library is renamed "Video izle"** and is the Watch tab's start screen, with a paste-a-link field.
14. **Review** is a focus screen on desktop too (the word list hides while you review).
15. **Backup** moved from the word list to Settings → Veri. The word list keeps CSV export and "empty this bag".
16. **Reading text default** went from 20 px to 22 px (only for people who never changed it).
17. **Green** (`--good`, light) is a little darker (`#1b7a54`) so green text is ≥ 4.5:1 on tinted surfaces too.

## Verification (9 December 2026)
- `npm test`: 411 / 411 passed; `npm run check`: 0 errors, 0 warnings.
- axe-core (WCAG 2 A/AA + best practice) on Home, Watch, word card, Read library, Reader + sentence fold, Words,
  Review, Settings, Library, Help, Not found, at 390 and 1440 px, light and dark: no violations.
- Tap-target script: nothing under 44 px except inline words in text (by design), and checkboxes or switches whose
  whole row is the 44 px label.
- Lighthouse itself was not run (it is not installed here); axe-core is the engine behind its accessibility score.

## Follow-up (10 December 2026, owner feedback: "more professional")
18. **Fonts**: Nunito + Atkinson Hyperlegible replaced by Inter (self-hosted, one family). Heaviest weight is 700.
    This overrides the original brief's font rule, at the owner's request.
19. **Shape**: no pill buttons. Cards 12 px, controls 8 px, tags 6 px; only bars, switches and badges stay round.
