export type GameDomElement = HTMLElement & HTMLInputElement & HTMLCanvasElement & HTMLSelectElement & HTMLTextAreaElement;

export function getGameElement(id: string): GameDomElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Required game element not found: #${id}`);
  return element as GameDomElement;
}
