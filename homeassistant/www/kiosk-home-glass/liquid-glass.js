const REFRACTION = 8;
const EDGE_WIDTH = 16;
const FILTER_ID = 'sheet-liquid-refraction';

function displacementTexture(canvas, width, height, radius) {
  // The SVG stretches this map to the sheet. A half-resolution map is enough for the smooth rim.
  canvas.width = Math.ceil(width / 2);
  canvas.height = Math.ceil(height / 2);
  const context = canvas.getContext('2d');
  if (!context) return null;
  const frame = context.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    const dy = (y + .5) * height / canvas.height - height / 2;
    const qy = Math.abs(dy) - height / 2 + radius;
    const oy = Math.max(qy, 0);
    for (let x = 0; x < canvas.width; x++) {
      const dx = (x + .5) * width / canvas.width - width / 2;
      const offset = (y * canvas.width + x) * 4;
      let red = 128, green = 128;
      if (Math.abs(dx) > width / 2 - EDGE_WIDTH || Math.abs(dy) > height / 2 - EDGE_WIDTH ||
          (qy > 0 && Math.abs(dx) > width / 2 - radius)) {
        const qx = Math.abs(dx) - width / 2 + radius;
        const ox = Math.max(qx, 0);
        const corner = Math.hypot(ox, oy);
        const distance = radius - corner - Math.min(Math.max(qx, qy), 0);
        if (distance > 0 && distance < EDGE_WIDTH) {
          const amount = 127 * Math.sin(Math.PI * distance / EDGE_WIDTH);
          red -= Math.sign(dx) * amount * (corner ? ox / corner : Number(qx > qy));
          green -= Math.sign(dy) * amount * (corner ? oy / corner : Number(qy >= qx));
        }
      }
      frame.data[offset] = red;
      frame.data[offset + 1] = green;
      frame.data[offset + 3] = 255;
    }
  }
  context.putImageData(frame, 0, 0);
  return canvas.toDataURL();
}

export function mountLiquidGlass(sheet) {
  const filterUrl = `url("#${FILTER_ID}")`;
  if (!globalThis.ResizeObserver || !CSS.supports('backdrop-filter', filterUrl)) return;
  const reduced = matchMedia('(prefers-reduced-transparency: reduce), (forced-colors: active)');
  const canvas = document.createElement('canvas');
  sheet.before(document.createRange().createContextualFragment(
    `<svg width="0" height="0" aria-hidden="true" style="position:absolute">
      <filter id="${FILTER_ID}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse"
        x="0" y="0" color-interpolation-filters="sRGB">
        <feImage x="0" y="0" result="rim-map" preserveAspectRatio="none"/>
        <feDisplacementMap in="SourceGraphic" in2="rim-map" scale="${REFRACTION * 2}" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </svg>`));
  const filter = document.getElementById(FILTER_ID);
  const texture = filter.querySelector('feImage');
  let lastSize = '';
  function update() {
    if (!sheet.open || reduced.matches) {
      sheet.style.removeProperty('--sheet-refraction');
      return;
    }
    const width = sheet.offsetWidth, height = sheet.offsetHeight;
    if (!width || !height) return;
    const radius = parseFloat(getComputedStyle(sheet).borderTopLeftRadius);
    const size = `${width}:${height}:${radius}`;
    if (size !== lastSize) {
      const url = displacementTexture(canvas, width, height, radius);
      if (!url) return;
      for (const element of [filter, texture]) {
        element.setAttribute('width', width);
        element.setAttribute('height', height);
      }
      texture.setAttribute('href', url);
      lastSize = size;
    }
    sheet.style.setProperty('--sheet-refraction', filterUrl);
  }
  new ResizeObserver(update).observe(sheet, { box: 'border-box' });
  reduced.addEventListener('change', update);
}
