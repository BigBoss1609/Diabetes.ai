// Local SVG icons keep the information page usable without an icon CDN.
(() => {
  const drop = '<path d="M16 3S6 14 6 21a10 10 0 0 0 20 0C26 14 16 3 16 3Z"/>';
  const icons = {
    drop: drop + '<path d="M10 22c0 3 2 5 5 5"/>',
    dropPlus: drop + '<path d="M16 16v10m-5-5h10"/>',
    layers: '<path d="m3 10 13-7 13 7-13 7L3 10Zm0 7 13 7 13-7M3 23l13 7 13-7"/>',
    pregnant: '<circle cx="16" cy="6" r="4"/><path d="M12 12c-5 2-5 7-3 10l-3 5h7l-1 4m8-19c5 4 5 11 1 14l-1 5m-6-18c-2 5-2 8 2 10 7 2 10-4 5-7"/>',
    pulse: '<path d="M1 17h7l4-12 6 24 4-17 3 5h6"/>',
    warning: '<path d="M14 4a2 2 0 0 1 4 0l12 23a2 2 0 0 1-2 3H4a2 2 0 0 1-2-3L14 4Z"/><path d="M16 11v9m0 5h.01"/>',
    shield: '<path d="m16 2 12 5v9c0 7-8 12-12 14C12 28 4 23 4 16V7l12-5Z"/><path d="m10 16 4 4 8-9"/>',
    family: '<circle cx="16" cy="7" r="4"/><circle cx="5" cy="10" r="3"/><circle cx="27" cy="10" r="3"/><path d="M9 28V18c0-7 14-7 14 0v10H9ZM6 16c-5 0-5 4-5 9h5m20-9c5 0 5 4 5 9h-5"/>',
    weight: '<rect x="5" y="5" width="22" height="25" rx="4"/><path d="M12 5V2h8v7h-8V5m4-1v2"/>',
    chair: '<rect x="7" y="4" width="18" height="15" rx="4"/><path d="M7 14H3v12h26V14h-4M3 21h26M7 26v4m18-4v4"/>',
    food: '<path d="M2 15h28c-2 15-25 17-28 0ZM6 12l6-5 5 5 7-9m-5 9 8-4M9 6l2-3"/>',
    smoke: '<path d="M2 22h25v5H2Zm20 0v5m6-8v9M23 3c-8 6 10 5 2 13m4-14c-7 5 7 7 1 14"/>',
    stethoscope: '<path d="M5 2v11a8 8 0 0 0 16 0V2M3 2h5m10 0h5M13 21v4a6 6 0 0 0 12 0v-6"/><circle cx="26" cy="15" r="4"/>',
    eye: '<path d="M1 16s6-10 15-10 15 10 15 10-6 10-15 10S1 16 1 16Z"/><circle cx="16" cy="16" r="6"/>',
    kidneys: '<path d="M11 3C1 0-1 24 9 26c7 1 8-8 3-10-4-1 5-9-1-13Zm10 0c10-3 12 21 2 23-7 1-8-8-3-10 4-1-5-9 1-13ZM13 23v8m6-8v8"/>',
    heart: '<path d="M16 29 4 17C-7 5 10-4 16 8 22-4 39 5 28 17L16 29Z" fill="currentColor"/><path d="M2 16h7l3-7 5 14 4-9 2 2h7" stroke="white"/>',
    nerve: '<path d="M16 1v30M4 7l24 18M4 25 28 7M10 3l6 5 6-5M10 29l6-5 6 5M3 13l7-1-1-7M3 19l7 1-1 7m20-14-7-1 1-7m6 14-7 1 1 7"/>',
  };
  document.querySelectorAll('[data-icon]').forEach(node => {
    const drawing = icons[node.dataset.icon];
    if (drawing) node.innerHTML = `<svg viewBox="0 0 32 34" aria-hidden="true" focusable="false">${drawing}</svg>`;
    node.setAttribute('aria-hidden', 'true');
  });
})();
