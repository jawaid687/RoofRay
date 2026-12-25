import type { Language } from '../../i18n/translations';
import { withFigures } from '../content/figureText';
import { ARTICLES, type Article } from './articles';
import { blockText } from './parse';

const fold = (text: string) => text.normalize('NFC').toLocaleLowerCase().replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x9e6));

/** Articles holding every word of the query, best first: titles count most, then summaries and headings, then text. */
export function searchArticles(query: string, language: Language): Article[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return ARTICLES.map((article) => {
    const { title, summary, blocks } = article[language];
    const headings = blocks.filter((b) => b.type === 'heading').map(blockText).join(' ');
    const fields: [string, number][] = [[title, 8], [`${summary} ${headings}`, 3], [blocks.map(blockText).join(' '), 1]];
    const texts = fields.map(([text, weight]) => [fold(withFigures(text)), weight] as const);
    const scores = words.map((w) => texts.reduce((sum, [text, weight]) => sum + (text.includes(w) ? weight : 0), 0));
    return { article, score: scores.includes(0) ? 0 : scores.reduce((a, b) => a + b, 0) };
  })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.article);
}
