export function randomInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
}

export function pick(items) {
    return items[randomInt(0, items.length - 1)];
}
