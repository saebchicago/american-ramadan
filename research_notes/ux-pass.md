# UX pass (390px and 1280px, judge path)

Screens checked: home, find (error, empty), map, learn, make a card, host sign-in, card and flyer (API error), field guide, methods, judges, 404. API was off, so error states were reviewed.

| Route | Issue | Severity | Fix | Status |
|---|---|---|---|---|
| /ramadan/map (390) | Legend, 11 highlight links and 7 region links wrapped to about 8 rows; map started below the fold (y 785 of 844) | high | Compact header on mobile (no lede), highlight and jump rows scroll sideways on one line, map moved up to y 505 | fixed |
| all (390) | Tap targets under 44px: nav pills (34), footer links (18), Find chips (25), Filters (36), map links (24), template chips (36), home map link (24) | high | min height 44px on those controls | fixed |
| /ramadan/create | Red "Complete the required fields" and "Enter the event date" shown before any input; sticky bar covered about 130px of the first screen | high | Neutral one-line hint until first edit; inline date error only after edit | fixed |
| /ramadan/create (390) | Template card (3 stacked buttons plus help text) pushed the form below the fold; Clear draft shown with nothing to clear | medium | Templates scroll on one row, shorter help; Clear draft only when there is a draft | fixed |
| error state (card, find, host) | Only "Try again"; a failed card page was a dead end | medium | Added Return home link, 44px retry | fixed |
| /ramadan (390) | Four-line headline, two intro paragraphs before the action, large gap before the next section | medium | Smaller headline, dropped the second intro line, tighter section gap | fixed |
| find, create, map, home ledes | Wordy copy | medium | Tightened (en.ts only) | fixed |
| field guide (390) | Filter and expand buttons 36px | medium | 44px | fixed |
| footer "Larger text" toggle | 24px tap target | low | Left; the Display settings agent owns this control | open |
| map pins | 10px markers on touch | low | 44px hit area: map click opens the nearest pin within 22px (zooms in if two are about equally near); LaunchGood squares use a 44px transparent icon box. Visible size unchanged | fixed |
| /ramadan/host | Skeleton card shows during sign-in check, no error if the API stays down | low | Left; needs a status copy decision | open |
| methods | Long raw URLs wrap and have 24px height | low | Link text is host plus trimmed path, full URL in href, 44px height | fixed |
| create | Single long form without step progress | medium | Sticky section index with jump links and done/remaining per section, plus "x of y required done" status near Publish. No wizard | fixed |
