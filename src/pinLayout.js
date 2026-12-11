const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const intersects = (a, b, gap) => a.left < b.right + gap && a.right > b.left - gap
  && a.top < b.bottom + gap && a.bottom > b.top - gap;

export function placePin(anchor, size, viewport, obstacles, placed, compact) {
  const { x, y } = anchor;
  const { width, height } = size;
  const edge = 7;
  const stem = 14;
  if (x < 0 || x > viewport.width || y < 0 || y > viewport.height
    || width + edge * 2 > viewport.width || height + edge * 2 > viewport.height) return null;

  const candidates = compact ? [[x - width / 2, y - height / 2]] : [
    [x - width / 2, y - height - stem],
    [x - width / 2, y + stem],
    [x - width / 2, y - height - stem * 2.5],
    [x - width / 2, y + stem * 2.5],
    [x + stem, y - height / 2],
    [x - width - stem, y - height / 2],
  ];

  for (const [left, top] of candidates) {
    const px = clamp(left, edge, viewport.width - width - edge);
    const py = clamp(top, edge, viewport.height - height - edge);
    const box = { left: px, top: py, right: px + width, bottom: py + height };
    if (obstacles.some((item) => intersects(box, item, 5)) || placed.some((item) => intersects(box, item, 3))) continue;

    const dx = x - px - width / 2;
    const dy = y - py - height / 2;
    const reach = Math.max(Math.abs(dx) / (width / 2), Math.abs(dy) / (height / 2));
    if (!compact && reach <= 1) continue;

    return {
      box,
      anchorX: x - px,
      anchorY: y - py,
      stemLength: compact ? 0 : Math.hypot(dx, dy) * (1 - 1 / reach),
      stemAngle: Math.atan2(-dy, -dx),
    };
  }

  return null;
}
