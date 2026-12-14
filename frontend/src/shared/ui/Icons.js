// Иконки и иллюстрации интерфейса.
const paths = {
  box: '<path d="m3.3 7 8.7-4.5L20.7 7v10L12 21.5 3.3 17Z M3.5 7.3 12 12l8.4-4.7 M12 12v9.2 M7.7 4.9l8.6 4.6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 6.5V12l3.5 2"/>',
  truck:
    '<path d="M2.5 6h12v10h-3 M2.5 15.8V6 M3 16h1.7 M14.5 9h4l3 4v3h-2.2 M15 16h-5"/><circle cx="7.4" cy="16.5" r="2.1"/><circle cx="17.2" cy="16.5" r="2.1"/>',
  cup: '<path d="M3.3 8h13v4a6.5 6.5 0 0 1-13 0z M16.3 9h1.5a3 3 0 0 1 0 6h-2.2 M2.5 20h17 M7 5c1.7-1-.7-1.6.7-3 M11 5c1.7-1-.7-1.6.7-3"/>',
  bell: '<path d="M4.6 16.8c1.4-1.7 2-3.1 2-6.7a5.4 5.4 0 0 1 10.8 0c0 3.6.6 5 2 6.7z M10 19.2c.4 1.7 3.6 1.7 4 0 M12 3V2"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M7.5 3v4 M16.5 3v4 M4 10h16 M8 14h2 M13 14h2"/>',
  plus: '<path d="M12 5v14 M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.3"/><path d="m15.4 15.4 4.7 4.7"/>',
  chevron: '<path d="m9.3 5.7 6.2 6.3-6.2 6.3"/>',
  back: '<path d="m14.7 5.7-6.2 6.3 6.2 6.3"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  filter:
    '<path d="M4 7h8m4 0h4 M4 17h3m4 0h9"/><circle cx="14" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  arrow: '<path d="M4 12h15m-5-5 5 5-5 5"/>',
  upRight: '<path d="M6 18 18 6 M7 6h11v11"/>',
  spark: '<path d="m12 2 2.4 7.4L21 12l-6.6 2.6L12 22l-2.4-7.4L3 12l6.6-2.6Z"/>',
  shop: '<path d="M3 9h18l-2 11H5L3 9z M7 9l4-6 M17 9l-4-6 M9 12v4 M15 12v4"/>',
  book: '<path d="M6 3.5h11.5a1 1 0 0 1 1 1V21H7a2.5 2.5 0 0 1-2.5-2.5v-13a2 2 0 0 1 2-2 M4.5 18.5A2.5 2.5 0 0 1 7 16h11.5 M9 7h6"/>',
  milk: '<path d="M7 3h8v3l3 4v11H6V10l2-4z M8 6h7 M6 10h12 M13 10v11 M15 7.5l-2 2.5"/><path d="M8.2 13h2.5"/>',
  coffee:
    '<ellipse cx="12" cy="12" rx="6.4" ry="9.3" transform="rotate(39 12 12)"/><path d="M17.5 5c-1.5 4-5.8 3.3-6 7.5-.1 2.8-3.4 4.6-5 6"/>',
  cocoa:
    '<path d="M6 3.5h11.8L17 7l1.5 3V21H5.4V10L7 7z M7 7h10 M6 10h12"/><path d="M10 15.5c1.2-2.2 2.8-2.2 4.3-2-1 2.5-2.2 3.5-4.3 2z"/>',
  sugar:
    '<path d="m3.5 10 5.7-3 5.7 3-5.7 3z M3.5 10v6l5.7 3 5.7-3v-6 M9.2 13v6 M11 6l4.3-2.4L21 6.5v5.8L17 14.5 M15.2 9.5 21 6.5"/>',
  water:
    '<path d="M12 2.5C10 6.1 5 11 5 14.4a7 7 0 0 0 14 0C19 11 14 6 12 2.5z M8.7 14.7c.2 1.8 1.2 2.8 3.1 3"/>',
  cream:
    '<path d="M9 3h6v4l2.2 3.5a4 4 0 0 1 .8 2.5v6.2a1.8 1.8 0 0 1-1.8 1.8H7.8A1.8 1.8 0 0 1 6 19.2V13c0-1 .4-1.8.8-2.5L9 7z M9 6h6 M6.2 13h11.6 M6.2 17h11.6"/>',
  tea: '<path d="M4.5 17C3 9 10.3 5.5 20 4c-.5 8.5-3.6 16-12 15 M4 20 15.8 9.1"/>',
  honey:
    '<rect x="6" y="8" width="12" height="13" rx="3"/><rect x="7" y="4" width="10" height="4" rx="1"/><path d="m10 13 2-1 2 1v2.5l-2 1-2-1z"/>',
  lemon:
    '<path d="M5 17.5C1.5 12.5 8 4 14 4.5c2 .2 3.3-.5 4 .3.8 1 .2 1.8 1.2 3.5 3 5-2 12.3-8.4 12-1.8 0-2.7-.7-4.4-.8-1.6 0-2.1-.6-1.4-2z"/>',
  close: '<path d="m6 6 12 12 M18 6 6 18"/>',
  trash: '<path d="M4 6.5h16 M9 6.5V4h6v2.5 M6.5 7l1 13h9l1-13 M10.5 10v6.5 M13.5 10v6.5"/>',
};
const illustrations = {
  boxes: `
    <path fill="#d6b590" d="m10 38 18-8 17 10v20l-16 9-19-11Z"/>
    <path fill="#e7ccaa" d="m31 41 17-9 19 9v20l-17 10-19-10Z"/>
    <path fill="#ebd3b2" d="m20 19 18-9 18 9v19l-18 9-18-10Z"/>
    <path d="m21 19 17 9 18-9 M38 28v19 M29 14l17 9v6l-4 2v-6L26 17 M11 39l18 10 8-4 M29 49v19 M15 54l7 4 M31 41l19 10 17-10 M50 51v19 M40 37l18 10v5l-4 2v-5l-18-10 M54 60l7-4 M43 16l5 2 M15 43l9 5"/>
    <path stroke-width="1" d="m8 65 9 4m12 4 8-2m24-3 9-4"/>
  `,
  sand: `
    <g transform="rotate(10 40 40)">
    <path fill="#ddbf7c" d="M21 12h38v5H21z M20 64h40v5H20z"/>
    <path fill="#faf2d9" d="M25 17h30c0 15-7 19-12 23 5 4 12 9 12 24H25c0-15 7-20 12-24-5-4-12-8-12-23Z"/>
    <path fill="#d8ae5f" d="M29 27q6 2 12 1t9 0q-4 7-10 10-8-4-11-11z M27 62q5-4 10-7l3-4 4 4q6 4 9 7Z"/>
    <path d="M40 43v3m0 2v1 M29 19q0 3 1 5 M47 46q4 4 5 9 M23 67h34"/>
    </g>
    <path stroke-width="1.2" d="m11 24 4 1m3-8 2 3m40 30 4 1m-4 5 3 2"/>
  `,
  calendar: `
    <g transform="rotate(-8 40 40)">
    <path fill="#d99e84" d="M15 20h45l5 42-4 5-45-2z"/>
    <rect x="12" y="18" width="47" height="45" rx="3.4" fill="#f3d9c8"/>
    <path fill="#e1ae94" d="M12 22a4 4 0 0 1 4-4h39a4 4 0 0 1 4 4v10H12Z"/>
    <path d="M22 20v-6a2.5 2.5 0 0 1 5 0v5 M43 20v-6a2.5 2.5 0 0 1 5 0v5 M18 38h4m5 0h4m-13 7h4m5 0h4m-13 7h4"/>
    <circle cx="49" cy="52" r="12" fill="#e6b29a"/>
    <path d="M49 45v7m0 4v.4 M60 68l5-3"/>
    </g>
    <path stroke-width="1.2" d="m63 14-2 4m8 1-4 3"/>
  `,
};
$('#defs').innerHTML =
  Object.entries(paths)
    .map(([k, v]) => '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + v + '</symbol>')
    .join('') +
  Object.entries(illustrations)
    .map(([k, v]) => '<symbol id="a-' + k + '" viewBox="0 0 80 80">' + v + '</symbol>')
    .join('');
const icon = (k, cl = '') =>
  '<svg class="icon ' + cl + '" aria-hidden="true"><use href="#i-' + k + '"></use></svg>';
const art = (k) => '<svg class="art" aria-hidden="true"><use href="#a-' + k + '"></use></svg>';
