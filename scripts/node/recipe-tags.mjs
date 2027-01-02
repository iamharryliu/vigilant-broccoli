#!/usr/bin/env node
// Validates recipe frontmatter against the vocabulary in recipe-tags.md and
// generates by-tag.md from it. The vocabulary note is the single source of
// truth, so adding a value there is all it takes to allow it. Notes without
// frontmatter (untagged recipes, index files, the vocabulary) are skipped.
// The schema is flat (scalars and one-line [a, b] lists), so a minimal parser
// avoids pulling a YAML dependency into the dependency-free root.
//
//   node scripts/node/recipe-tags.mjs           validate only
//   node scripts/node/recipe-tags.mjs --write   validate and regenerate by-tag.md
//   node scripts/node/recipe-tags.mjs --check   validate and fail if by-tag.md is stale

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const RECIPES_DIR = 'notes/hobbies/cooking/recipes';
const VOCABULARY_FILE = `${RECIPES_DIR}/recipe-tags.md`;
const INDEX_FILE = `${RECIPES_DIR}/by-tag.md`;
const WRITE_FLAG = '--write';
const CHECK_FLAG = '--check';

const FIELD = {
  SERVING_TEMP: 'serving-temp',
  TEXTURES: 'textures',
  METHODS: 'methods',
  PREP_MIN: 'prep-min',
  COOK_MIN: 'cook-min',
  TOTAL_MIN: 'total-min',
};
const MINUTE_FIELDS = [FIELD.PREP_MIN, FIELD.COOK_MIN, FIELD.TOTAL_MIN];
const LIST_FIELDS = [FIELD.TEXTURES, FIELD.METHODS];
const KNOWN_FIELDS = new Set(Object.values(FIELD));

// Vocabulary headings in recipe-tags.md, in by-tag.md section order.
const TAG_SECTIONS = [
  { field: FIELD.SERVING_TEMP, heading: 'Serving Temperature' },
  { field: FIELD.TEXTURES, heading: 'Texture' },
  { field: FIELD.METHODS, heading: 'Method' },
];
const VOCABULARY_HEADINGS = {
  'Serving Temperature': FIELD.SERVING_TEMP,
  Textures: FIELD.TEXTURES,
  Methods: FIELD.METHODS,
};
const TIME_HEADING = 'Time';
const TIME_BINS = [
  { label: 'Under 30 min', matches: minutes => minutes < 30 },
  { label: '30-60 min', matches: minutes => minutes >= 30 && minutes <= 60 },
  { label: 'Over 60 min', matches: minutes => minutes > 60 },
];
const EMPTY_SECTION = 'No recipes tagged yet.';

const FRONTMATTER_FENCE = '---';
const KEY_VALUE_RE = /^([a-z][a-z-]*):\s*(.*)$/;
const LIST_RE = /^\[(.*)\]$/;
const INTEGER_RE = /^\d+$/;
const TITLE_RE = /^#\s+(.+)$/m;
const HEADING_RE = /^##\s+(.+)$/;
const TABLE_ROW_RE = /^\|(.+)\|\s*$/;
const DELIMITER_ROW_RE = /^\|[\s:|-]+\|\s*$/;
const LINK_TEXT_RE = /^\[([^\]]+)\]\([^)]*\)$/;

const read = path => readFileSync(join(REPO_ROOT, path), 'utf8');

const listMarkdown = dir =>
  readdirSync(join(REPO_ROOT, dir), { withFileTypes: true }).flatMap(entry => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return listMarkdown(path);
    return entry.name.endsWith('.md') ? [path] : [];
  });

const parseVocabulary = () => {
  const vocabulary = Object.fromEntries(
    Object.values(VOCABULARY_HEADINGS).map(field => [field, new Set()]),
  );
  let field;
  for (const line of read(VOCABULARY_FILE).split('\n')) {
    const heading = line.match(HEADING_RE);
    if (heading) {
      field = VOCABULARY_HEADINGS[heading[1].trim()];
      continue;
    }
    if (!field || DELIMITER_ROW_RE.test(line)) continue;
    const row = line.match(TABLE_ROW_RE);
    if (!row) continue;
    const cell = row[1].split('|')[0].trim();
    const value = (cell.match(LINK_TEXT_RE)?.[1] ?? cell).replaceAll('`', '');
    if (value !== 'Value') vocabulary[field].add(value);
  }
  return vocabulary;
};

const parseScalar = raw =>
  INTEGER_RE.test(raw) ? Number(raw) : raw.replace(/^(['"])(.*)\1$/, '$2');

const parseValue = raw => {
  const list = raw.match(LIST_RE);
  if (!list) return parseScalar(raw);
  return list[1].trim() === ''
    ? []
    : list[1].split(',').map(item => parseScalar(item.trim()));
};

// Returns { frontmatter, errors }; frontmatter is undefined when absent.
const parseFrontmatter = content => {
  const lines = content.split('\n');
  if (lines[0].trim() !== FRONTMATTER_FENCE) return { errors: [] };
  const end = lines.findIndex(
    (line, index) => index > 0 && line.trim() === FRONTMATTER_FENCE,
  );
  if (end === -1) return { errors: [[1, 'unterminated frontmatter']] };
  const frontmatter = {};
  const errors = [];
  lines.slice(1, end).forEach((line, index) => {
    const lineNumber = index + 2;
    if (line.trim() === '') return;
    const match = line.match(KEY_VALUE_RE);
    if (!match) {
      errors.push([lineNumber, `cannot parse "${line.trim()}"`]);
      return;
    }
    const [, key, raw] = match;
    if (key in frontmatter) errors.push([lineNumber, `duplicate key ${key}`]);
    frontmatter[key] = { value: parseValue(raw.trim()), line: lineNumber };
  });
  return { frontmatter, errors };
};

const validate = (frontmatter, vocabulary) => {
  const errors = [];
  for (const [key, { value, line }] of Object.entries(frontmatter)) {
    const fail = message => errors.push([line, message]);
    if (!KNOWN_FIELDS.has(key)) {
      fail(`unknown key ${key}`);
    } else if (MINUTE_FIELDS.includes(key)) {
      if (!Number.isInteger(value)) fail(`${key} must be a whole number`);
    } else if (LIST_FIELDS.includes(key)) {
      if (!Array.isArray(value)) {
        fail(`${key} must be a list like [a, b]`);
        continue;
      }
      value
        .filter(item => !vocabulary[key].has(item))
        .forEach(item => fail(`unknown ${key} value "${item}"`));
      if (new Set(value).size !== value.length) fail(`duplicate ${key} value`);
    } else if (Array.isArray(value)) {
      fail(`${key} takes one value, not a list`);
    } else if (!vocabulary[key].has(value)) {
      fail(`unknown ${key} value "${value}"`);
    }
  }
  const minutes = Object.fromEntries(
    MINUTE_FIELDS.map(key => [key, frontmatter[key]?.value]),
  );
  if (MINUTE_FIELDS.every(key => Number.isInteger(minutes[key]))) {
    const activeAndCooking = minutes[FIELD.PREP_MIN] + minutes[FIELD.COOK_MIN];
    if (minutes[FIELD.TOTAL_MIN] < activeAndCooking) {
      errors.push([
        frontmatter[FIELD.TOTAL_MIN].line,
        `total-min ${minutes[FIELD.TOTAL_MIN]} is less than prep-min + cook-min (${activeAndCooking})`,
      ]);
    }
  }
  return errors;
};

const loadRecipes = vocabulary => {
  const recipes = [];
  const errors = [];
  for (const path of listMarkdown(RECIPES_DIR)) {
    if (path === INDEX_FILE) continue;
    const content = read(path);
    const parsed = parseFrontmatter(content);
    const fileErrors = parsed.frontmatter
      ? [...parsed.errors, ...validate(parsed.frontmatter, vocabulary)]
      : parsed.errors;
    errors.push(
      ...fileErrors.map(([line, message]) => `${path}:${line}: ${message}`),
    );
    if (!parsed.frontmatter) continue;
    recipes.push({
      link: `./${relative(RECIPES_DIR, path)}`,
      title: content.match(TITLE_RE)?.[1].trim() ?? basename(path, '.md'),
      tags: Object.fromEntries(
        Object.entries(parsed.frontmatter).map(([key, { value }]) => [
          key,
          value,
        ]),
      ),
    });
  }
  return { recipes, errors };
};

const titleCase = value =>
  value
    .split('-')
    .map(word => word[0].toUpperCase() + word.slice(1))
    .join('-');

const byTitle = (a, b) => a.title.localeCompare(b.title);

const valuesOf = (recipe, field) => [recipe.tags[field] ?? []].flat();

const buildSections = (recipes, vocabulary) => [
  ...TAG_SECTIONS.map(({ field, heading }) => ({
    heading,
    groups: [...vocabulary[field]].sort().map(value => ({
      label: titleCase(value),
      recipes: recipes.filter(recipe =>
        valuesOf(recipe, field).includes(value),
      ),
    })),
  })),
  {
    heading: TIME_HEADING,
    groups: TIME_BINS.map(({ label, matches }) => ({
      label,
      recipes: recipes.filter(
        ({ tags }) =>
          Number.isInteger(tags[FIELD.TOTAL_MIN]) &&
          matches(tags[FIELD.TOTAL_MIN]),
      ),
    })),
  },
];

// GitHub-style heading anchors, with -1, -2 suffixes for repeated headings.
const slugger = () => {
  const seen = new Map();
  return text => {
    const base = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s/g, '-');
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count ? `${base}-${count}` : base;
  };
};

const renderIndex = (recipes, vocabulary) => {
  const slug = slugger();
  const sections = buildSections(recipes, vocabulary).map(section => ({
    ...section,
    anchor: slug(section.heading),
    groups: section.groups
      .filter(group => group.recipes.length)
      .map(group => ({
        ...group,
        anchor: slug(group.label),
        recipes: [...group.recipes].sort(byTitle),
      })),
  }));
  const toc = sections.flatMap(({ heading, anchor, groups }) => [
    `- [${heading}](#${anchor})`,
    ...groups.map(group => `  - [${group.label}](#${group.anchor})`),
  ]);
  const body = sections.flatMap(({ heading, groups }) => [
    `## ${heading}`,
    '',
    ...(groups.length
      ? groups.flatMap(group => [
          `### ${group.label}`,
          '',
          ...group.recipes.map(({ title, link }) => `- [${title}](${link})`),
          '',
        ])
      : [EMPTY_SECTION, '']),
  ]);
  return [
    '# Recipes by Tag',
    '',
    'Recipes grouped by their tags; see [Recipe Tags](./recipe-tags.md) for what each value means. Time groups use total time.',
    '',
    '## Table of Contents',
    '',
    ...toc,
    '',
    ...body,
  ]
    .join('\n')
    .replace(/\n+$/, '\n');
};

const vocabulary = parseVocabulary();
const { recipes, errors } = loadRecipes(vocabulary);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

const write = process.argv.includes(WRITE_FLAG);
const check = process.argv.includes(CHECK_FLAG);
if (write || check) {
  const next = renderIndex(recipes, vocabulary);
  const current = existsSync(join(REPO_ROOT, INDEX_FILE))
    ? read(INDEX_FILE)
    : undefined;
  if (current !== next) {
    if (check) {
      console.error(`${INDEX_FILE} is stale\nRun: pnpm recipes:index`);
      process.exit(1);
    }
    writeFileSync(join(REPO_ROOT, INDEX_FILE), next);
    console.log(`Updated: ${INDEX_FILE}`);
    process.exit(0);
  }
}
console.log(`Recipe tags valid: ${recipes.length} tagged recipes`);
