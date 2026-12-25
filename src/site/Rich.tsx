import { Fragment } from 'react';
import { Link } from '../router/Router';
import { withFigures } from './content/figureText';

/** Text with `[links](…)`, `**strong**` words and {figures}. */
export function Rich({ text }: { text: string }) {
  return withFigures(text).split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/).map((part, i) => {
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) return link[2].startsWith('/') ? <Link key={i} to={link[2]}>{link[1]}</Link> : <a key={i} href={link[2]}>{link[1]}</a>;
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}
