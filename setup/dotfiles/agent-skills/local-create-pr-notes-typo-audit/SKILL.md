---
name: local-create-pr-notes-typo-audit
description: In vigilant-broccoli, fix clear spelling typos and garbled words in notes/ with minimal in-place edits, leaving foreign-language text, names, quoted titles and links alone.
---

Use the current vigilant-broccoli Git root. Outside this repo, ask which checkout to use; never default to the skill installation checkout.

Fix unambiguous typos in `notes/**/*.md`: misspelled English words, run-together or missing words and wrong-word slips whose intended word is certain from context. Edit about 25 files per run, leaving remaining candidates as follow-ups.

## Finding candidates

Check the whole of `notes/` before choosing what to edit. Use `codespell notes/` when it is installed, then a word-frequency pass: words outside a system dictionary (`/usr/share/dict/words` when present) that occur only once or twice across `notes/`, ignoring fenced code, inline code and URLs. Catch real-word slips (`paste water` for `pasta water`, `of` for `or`) by reading the lines around each hit. Also check for repeated adjacent words.

## Keep

- Non-English words and phrases, especially under `notes/learn/language-learning/`, plus transliterations and dish, place, product and personal names.
- Text quoted from a source: video, book and playlist titles, brand spellings (`IRRESISTABLE` in a video title stays), and anything inside a URL.
- Code, commands, identifiers, file names and link targets.
- Regional spellings (`colour`, `flavour`) and informal words (`fave`, `veggies`); do not normalize style, grammar or punctuation.

When unsure whether a spelling is intentional or what word was meant, keep it and list it as skipped.

## Guardrails

- Change only the misspelled words, and the article or particle a fix needs. No rewording, reformatting, table re-alignment or Table of Contents changes.
- Never change a link target or anchor, even when a typo appears in one; a file name typo (which would need a rename and link updates) is skipped with the reason.
- Edit only existing files under `notes/`; never create, delete or rename files.
- Run Prettier on edited files; do not commit or publish. No clear typos means no edits.

Report each edit with its path, the original and corrected text, and skipped candidates with reasons, including those over the cap.

Unattended entry point: `pnpm agentic-pr-create-notes-typo-audit`.
