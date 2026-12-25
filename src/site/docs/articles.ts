import type { Language } from '../../i18n/translations';
import { parseBlocks, type Block } from './parse';
import { SOURCES } from './text';

interface ArticleText {
  title: string;
  summary: string;
  blocks: Block[];
}
export type Article = { slug: string } & Record<Language, ArticleText>;
export type ArticleSource = { slug: string } & Record<Language, { title: string; summary: string; body: string }>;

/** All articles in reading order. */
export const ARTICLES: Article[] = SOURCES.map(({ slug, en, bn }) => {
  const read = ({ title, summary, body }: ArticleSource['en']) => ({ title, summary, blocks: parseBlocks(body) });
  return { slug, en: read(en), bn: read(bn) };
});

/** The menu. Group names are in the page copy, in the same order. */
export const DOC_GROUPS: { slugs: string[] }[] = [
  { slugs: ['first-plan', 'solar-words'] },
  { slugs: ['shade', 'roof-space', 'money', 'net-metering', 'load-shedding'] },
  { slugs: ['choose-a-goal', 'place-by-hand', 'your-prices', 'report', 'before-you-buy'] },
  { slugs: ['method', 'assumptions', 'limits'] },
  { slugs: ['keys-and-links', 'developers'] },
];
