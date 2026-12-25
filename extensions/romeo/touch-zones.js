// Browser-native SVG hit testing: no viewport math (important on iOS), no
// pointer-move tracking, and no listeners outside Romeo's existing button.
export function installTouchZones(pet) {
  const poses = [
    ['.romeo-awake', [51, 61, 21, 7], [109, 36, 9, 8], '.romeo-head'],
    ['.romeo-upright', [61, 62, 18, 17], [61, 36, 9, 8]],
    ['.romeo-asleep', [49, 66, 23, 14], [101, 74, 8, 7]],
    ['.romeo-flopped', [46, 66, 22, 14], [91, 70, 8, 7]],
    ['.romeo-bellyup', [53, 67, 23, 13], [93, 63, 8, 8]],
    ['.romeo-bedtime', [48, 52, 22, 13], [101, 49, 8, 7], '.romeo-bedtime-head'],
  ];
  function add(parent, zone, bounds) {
    const ellipse = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
    ellipse.classList.add('romeo-touch-zone');
    ellipse.dataset.romeoZone = zone;
    ellipse.setAttribute('aria-hidden', 'true');
    for (const [i, attr] of ['cx', 'cy', 'rx', 'ry'].entries()) ellipse.setAttribute(attr, String(bounds[i]));
    parent.append(ellipse);
  }
  for (const [selector, tummy, nose, headSelector] of poses) {
    const pose = pet.querySelector(selector);
    if (!pose) continue;
    add(pose, 'tummy', tummy);
    add(headSelector ? pose.querySelector(headSelector) : pose, 'nose', nose);
  }
}
