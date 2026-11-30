export function getGameElement(id) {
    const element = document.getElementById(id);
    if (!element)
        throw new Error(`Required game element not found: #${id}`);
    return element;
}
//# sourceMappingURL=GameDom.js.map