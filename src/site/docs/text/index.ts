import type { ArticleSource } from '../articles';
import { LEARN } from './learn';
import { TASKS } from './tasks';
import { REFERENCE } from './reference';

export const SOURCES: ArticleSource[] = [...LEARN, ...TASKS, ...REFERENCE];
