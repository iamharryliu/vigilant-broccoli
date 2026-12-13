---
name: edit-file
description: Edit a user-supplied file while showing a live preview, starting with .docx; works in any directory and does not require a vigilant-broccoli checkout.
---

Not repo-specific: run from any directory. Run only on explicit `edit-file` invocation. Arguments: the file path and the requested edits; without a path, ask which file.

| File type | Live-preview tool | Refresh mechanism | Edit method |
| --- | --- | --- | --- |
| `.docx` | LibreOffice headless PDF, opened in macOS Preview | Regenerate the docx and re-convert the PDF after each change; Preview reloads an open PDF | Edit the OOXML (`word/document.xml`) of a working copy with Python standard library (`zipfile`, `xml.etree.ElementTree`, run with `python3 -I`; no lxml/python-docx assumption) |

For any other type, say it is unsupported and ask; never guess a tool.

1. Run `which soffice`. If missing, ask before running `brew install --cask libreoffice` (about 700 MB); never install without confirmation.
2. Keep every intermediate file (extracted XML, scripts, PDF previews) in the session scratchpad (`/tmp` only when the harness has none), never next to the user's file or in Downloads. Remove them when the user finishes.
3. Never modify the original in place unless told. Write the edited result to a new file next to it (suffix ` - edited`) or where the user says. Delete or move files only as asked.
4. Convert with `soffice --headless --convert-to pdf --outdir <dir> <file>`, then `open` the PDF once. Word and Pages do not reload files changed on disk, which is why the PDF is the live view.
5. After every requested change, regenerate the docx and re-convert the PDF.
6. Match table cells by label text (prefix match after stripping the parenthetical), not exact keys, and verify every intended cell was filled; report the count. A row label such as `Docker and containerized` silently missed a differing key once.
7. The PDF is a LibreOffice rendering, so layout can differ slightly from Word.
8. Report the output path and the preview path.
