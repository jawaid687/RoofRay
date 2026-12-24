/**
 * Shows every number on the page in Bangla digits while Bangla is selected. It works on the rendered
 * text, so each screen, hint and overlay is covered without formatting numbers one by one. Inputs,
 * stored data and copied JSON are untouched.
 */
import { useLanguage } from './useLanguage';
import { createDigitSwapper } from '../utils/digits';

const ATTRIBUTES = ['title', 'aria-label'];
const SKIP = 'script, style, code, pre, textarea';

export function startBanglaNumbers(root: HTMLElement): () => void {
  const texts = createDigitSwapper<Node>();
  const attributes = ATTRIBUTES.map((name) => ({ name, swapper: createDigitSwapper<Element>() }));

  const text = (node: Node, bangla: boolean) => {
    if (node.parentElement?.closest(SKIP)) return;
    const write = (value: string) => (node.nodeValue = value);
    texts[bangla ? 'toBangla' : 'restore'](node, node.nodeValue ?? '', write);
  };
  const attribute = (element: Element, bangla: boolean) => {
    for (const { name, swapper } of attributes) {
      const value = element.getAttribute(name);
      if (value !== null) swapper[bangla ? 'toBangla' : 'restore'](element, value, (next) => element.setAttribute(name, next));
    }
  };
  const visit = (node: Node, bangla: boolean) => {
    if (node.nodeType === Node.TEXT_NODE) return text(node, bangla);
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    attribute(node as Element, bangla);
    node.childNodes.forEach((child) => visit(child, bangla));
  };

  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') text(record.target, true);
      else if (record.type === 'attributes') attribute(record.target as Element, true);
      else record.addedNodes.forEach((node) => visit(node, true));
    }
  });
  const apply = (bangla: boolean) => {
    observer.disconnect();
    visit(root, bangla);
    if (bangla) observer.observe(root, { subtree: true, childList: true, characterData: true, attributeFilter: ATTRIBUTES });
  };

  apply(useLanguage.getState().language === 'bn');
  // Runs before React re-renders, so English originals are back before new text is written.
  const unsubscribe = useLanguage.subscribe((state, previous) => {
    if (state.language !== previous.language) apply(state.language === 'bn');
  });
  return () => {
    unsubscribe();
    observer.disconnect();
  };
}
