import espresso from '../assets/espresso.webp';
import tomas from '../assets/tomas.webp';

export const IMAGES: Record<string, string> = { espresso, tomas };
/** Height of a photo in the history, the width is always 300. */
export const HEIGHTS: Record<string, number> = { espresso: 232 };

export function avatar(id: string, size: number) {
  const node = document.createElement('div');
  node.className = 'avatar';
  node.style.cssText = `width:${size}px;height:${size}px;background-image:url(${IMAGES[id]})`;
  return node;
}
