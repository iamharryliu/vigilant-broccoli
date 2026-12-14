// Prettier plugin: prints Markdown tables unpadded (`| a | b |`, separator
// cells `---`), the same layout md-table-compact.mjs enforces on commit, so
// editor format-on-save and `pnpm format` no longer re-pad tables.
// Prettier resolves a printer by astFormat and prefers its built-in one, so
// the parser is wrapped to emit its own astFormat.

import { doc } from 'prettier';
import { parsers, printers } from 'prettier/plugins/markdown';

const { printDocToString } = doc.printer;
const { hardline, join } = doc.builders;
const AST_FORMAT = 'mdast-compact-tables';

const DELIMITER_CELL_BY_ALIGN = {
  left: ':--',
  right: '--:',
  center: ':-:',
};

const renderRow = cells => `| ${cells.join(' | ')} |`;

const printCompactTable = (path, options, print) => {
  const rows = path.map(
    () =>
      path.map(
        () =>
          printDocToString(print(), { ...options, printWidth: Infinity })
            .formatted,
        'children',
      ),
    'children',
  );
  const [header, ...body] = rows;
  const delimiter = path.node.align.map(
    align => DELIMITER_CELL_BY_ALIGN[align] ?? '---',
  );
  // A literal '\n' skips the enclosing list item's indentation, so a nested
  // table's rows would toggle between indented and flush on every run.
  return join(hardline, [header, delimiter, ...body].map(renderRow));
};

const wrapParser = parser => ({ ...parser, astFormat: AST_FORMAT });

export { AST_FORMAT };

const compactParsers = {
  markdown: wrapParser(parsers.markdown),
  mdx: wrapParser(parsers.mdx),
  remark: wrapParser(parsers.remark),
};

const compactPrinters = {
  [AST_FORMAT]: {
    ...printers.mdast,
    print: (path, options, print, args) =>
      path.node.type === 'table'
        ? printCompactTable(path, options, print)
        : printers.mdast.print(path, options, print, args),
  },
};

export { compactParsers as parsers, compactPrinters as printers };
