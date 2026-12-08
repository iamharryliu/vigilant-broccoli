# Workflow

- Workflow is a sidebar page that shows the Job Hunt Workflow note (`notes/personal/job-hunt-workflow.md`) through docs-explorer's `MarkdownViewer`: its Mermaid diagram, from sourcing postings to the job, and the table of what each stage is for and which Job Hunt feature supports it.
- The note is the single source. `next.config.js` aliases `@notes` to the repository's `notes/` folder and loads that one file as raw text at build time, so edit the note to change the page; `project.json` lists it as a build input so a change rebuilds. The note's text is English only.
- The URL column's code spans (such as `/job-postings`) are turned into plain-text links (no code styling) to that app page when the page loads; the note itself keeps them as plain code.
- The page uses the app's theme: the viewer re-renders the diagram when the theme changes.
