import { useEffect, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { CollapsibleList } from '@vigilant-broccoli/react-lib';
import { createHeadingRenderer, marked } from './markdown-config';
import {
  createNoteLinkClickHandler,
  type RepoLinkBase,
  rewriteRepoRelativeLinks,
  scrollToUrlHash,
} from './note-links';
import {
  type MarkdownSection,
  splitMarkdownSections,
} from './markdown-sections';
import {
  buildSegments,
  openLeadingItems,
  type Segment,
} from './markdown-segments';
import { observeThemeChange, renderMermaidDiagrams } from './mermaid-diagrams';
import { COMPACT_PROSE_CLS, TABLE_PROSE_CLS } from './prose-classes';

const CLS = {
  ROOT: 'w-full',
  PROSE: `${COMPACT_PROSE_CLS} ${TABLE_PROSE_CLS} px-3 sm:px-6 py-3 sm:py-4`,
  SECTION_PROSE: `${COMPACT_PROSE_CLS} ${TABLE_PROSE_CLS} sm:px-1`,
  SECTIONS: 'px-3 sm:px-6 pb-3 sm:pb-4',
} as const;

interface MarkdownViewerProps {
  content: string;
  filePath?: string;
  onNavigate?: (path: string) => void;
  repoLinkBase?: RepoLinkBase;
  /** Renders each heading of this level as a CollapsibleList item. */
  collapsibleHeadingLevel?: number;
  /** How many leading collapsible sections or `<details>` blocks start open. */
  defaultOpenSections?: number;
}

interface HtmlSection extends MarkdownSection {
  segments: Segment[];
}

interface BlocksProps {
  segments: Segment[];
  filePath?: string;
  onNavigate?: (path: string) => void;
  nested?: boolean;
}

// Collapsed accordion content is unmounted, so nested chunks render their own
// mermaid diagrams when they open; top-level ones are rendered by the viewer.
function HtmlChunk({
  html,
  filePath,
  onNavigate,
  nested,
}: { html: string } & Omit<BlocksProps, 'segments'>) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!nested) return;
    renderMermaidDiagrams(el);
    return el
      ? observeThemeChange(el, () => renderMermaidDiagrams(el))
      : undefined;
  }, [html, nested]);
  return (
    <div
      ref={ref}
      className={nested ? CLS.SECTION_PROSE : CLS.PROSE}
      dangerouslySetInnerHTML={{ __html: html }}
      onClick={createNoteLinkClickHandler(filePath ?? '', onNavigate)}
    />
  );
}

function Blocks({ segments, filePath, onNavigate, nested }: BlocksProps) {
  return (
    <>
      {segments.map((segment, index) =>
        segment.kind === 'html' ? (
          <HtmlChunk
            key={index}
            html={segment.html}
            filePath={filePath}
            onNavigate={onNavigate}
            nested={nested}
          />
        ) : (
          <div key={index} className={nested ? undefined : CLS.SECTIONS}>
            <CollapsibleList
              items={segment.items.map(item => ({
                id: item.id,
                title: item.title,
                defaultOpen: item.open,
                content: (
                  <Blocks
                    segments={item.segments}
                    filePath={filePath}
                    onNavigate={onNavigate}
                    nested
                  />
                ),
              }))}
            />
          </div>
        ),
      )}
    </>
  );
}

export function MarkdownViewer({
  content,
  filePath,
  onNavigate,
  repoLinkBase,
  collapsibleHeadingLevel,
  defaultOpenSections = 0,
}: MarkdownViewerProps) {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [sections, setSections] = useState<HtmlSection[]>([]);
  // Callers build `repoLinkBase` inline, so the effect keys on its string
  // fields and reads the object through a ref instead of re-rendering the
  // Markdown on every parent render.
  const repoLinkBaseRef = useRef(repoLinkBase);
  repoLinkBaseRef.current = repoLinkBase;
  const repoLinkKey = repoLinkBase
    ? [repoLinkBase.filePath, repoLinkBase.blobBase, repoLinkBase.rawBase].join(
        '|',
      )
    : '';

  useEffect(() => {
    const linkBase = repoLinkBaseRef.current;
    const render = async (markdown: string) => {
      const raw = await marked.parse(markdown, {
        renderer: createHeadingRenderer(),
        async: true,
      });
      const safe = DOMPurify.sanitize(raw);
      return linkBase ? rewriteRepoRelativeLinks(safe, linkBase) : safe;
    };
    const split = collapsibleHeadingLevel
      ? splitMarkdownSections(content, collapsibleHeadingLevel)
      : { intro: content, sections: [] };
    Promise.all([
      render(split.intro),
      Promise.all(
        split.sections.map(async section => ({
          ...section,
          segments: buildSegments(
            await render(section.markdown),
            `${section.id}-details`,
          ),
        })),
      ),
    ]).then(([introHtml, sectionHtml]) => {
      if (typeof window === 'undefined') return;
      setSegments(
        openLeadingItems(buildSegments(introHtml), defaultOpenSections),
      );
      setSections(sectionHtml);
    });
  }, [content, repoLinkKey, collapsibleHeadingLevel, defaultOpenSections]);

  const proseRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!segments.length && !sections.length) return;
    const el = proseRef.current;
    renderMermaidDiagrams(el).then(scrollToUrlHash);
    return el
      ? observeThemeChange(el, () => renderMermaidDiagrams(el))
      : undefined;
  }, [segments, sections]);

  return (
    <div ref={proseRef} className={CLS.ROOT}>
      <Blocks segments={segments} filePath={filePath} onNavigate={onNavigate} />
      {sections.length > 0 && (
        <div className={CLS.SECTIONS}>
          <CollapsibleList
            key={content}
            items={sections.map((section, index) => ({
              id: section.id,
              title: section.title,
              defaultOpen: index < defaultOpenSections,
              content: (
                <Blocks
                  segments={section.segments}
                  filePath={filePath}
                  onNavigate={onNavigate}
                  nested
                />
              ),
            }))}
          />
        </div>
      )}
    </div>
  );
}
