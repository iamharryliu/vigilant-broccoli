'use client';

import { MarkdownViewer } from '@vigilant-broccoli/docs-explorer';
import workflowNote from '@notes/personal/job-hunt-workflow.md';
import { APP_TAB } from '../app.const';
import { useTabTitle } from '../use-page-title';

// The note lists each stage's pages as code spans such as `/job-postings`; in
// the app they become links to that page.
const APP_PATH_SPAN = /`(\/[a-z][a-z0-9/-]*)`/g;
const linkedNote = workflowNote.replace(APP_PATH_SPAN, '[$1]($1)');

export default function Page() {
  useTabTitle(APP_TAB.WORKFLOW);
  return <MarkdownViewer content={linkedNote} />;
}
