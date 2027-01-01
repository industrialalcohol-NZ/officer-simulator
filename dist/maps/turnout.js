'use strict';
// A local diagram of the reported location. No geocoding, live map tiles,
// hidden hazards, sector observations or tactical information are used here.
function turnoutMap(lines, kind) {
  const road = lines[2].split(',')[0].replace(/^\d+\s+/, '');
  const cross = lines[3].replace(/^XStr\s+/i, '');
  const country = kind === 'wild' || kind === 'crash';
  const yard = kind === 'spill';
  const hall = kind === 'medical';
  const crash = kind === 'crash';
  const label = (name, x, y, angle, colour = '#c0cde2') => {
    const text = name.toUpperCase().replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    return `<text transform="translate(${x} ${y}) rotate(${angle})" dy=".33em" fill="${colour}">${text}</text>`;
  };
  // House footprints are oriented to the two roads and the short cul-de-sac.
  const house = (x, y, angle, size = 1, shape = 0) => {
    const outline = [
      'M-18-11h10v-5h13v5h13v22H-5v4h-13Z',
      'M-17-14h28v7h7v21H1v-6h-18Z',
      'M-21-10h6v-5H2v5h18v19H8v6H-7v-4h-14Z'
    ][shape];
    return `<path transform="translate(${x} ${y}) rotate(${angle}) scale(${size})" d="${outline}"/>`;
  };
  const urban = `
    <path fill="#005d56" d="M-200-200H307L154 7Q111 46 100 112L90 154L-200 132Z
      M-200 560V460L104 243L151 291L650-68V560Z"/>
    <path fill="none" stroke="#324357" stroke-width="3.2" d="M90 111L190 52Q217 36 236 57L249 73 M110 226L18 244Q-11 248-42 223 M34 243L-66 377 M369 135Q355 164 383 198L467 348"/>
    <g fill="#516e8e" stroke="#516e8e" stroke-linejoin="round" stroke-width="2">
      ${[
        [141,46,-29,.84,1],[183,19,-29,.96],[229,16,12,.91,2],[267,47,58,.95,1],
        [146,113,-28,1.07,2],[199,94,-31,.88],[243,120,-34,.89,1],[287,90,-37,1,2],
        [331,57,-35,1,1],[376,22,-37,1.1],[421,-8,-37,.94,1],
        [130,165,-14,.92],[45,183,15,1,2],[4,186,103,1.14,1],[6,283,-34,1,2],
        [-37,168,18,.92],[64,276,-30,.88],[-82,200,18,1.15,1],[468,-43,-37],
        [279,-25,-30,.98,1],[317,8,-28,1.13,2],[367,-31,-37,1],[-29,320,-31,.94]
      ].map(args => house(...args)).join('')}
      ${hall ? '<path d="M-26-15h21v-9h16v9h16v35H-26Z" transform="translate(201 180) rotate(-36)"/>'
        : house(199,182,-35,1.08,1)}
      ${house(156,220,-35,.95,2)}
    </g>`;
  const rural = `
    <path fill="#135e57" d="M-220-200H620V550H-220Z"/>
    <path fill="#295558" d="M80-20L246-30L268 98L132 162L95 138Z M170 298L365 150L487 310L242 481Z"/>
    <path fill="#00544d" d="M-100-100H40Q8 27 39 120T4 292L-100 363Z M414 120Q365 163 395 185T470 308L680 472V-125Z"/>
    <path fill="none" stroke="#266960" stroke-width="2" d="M90 142L272 99L409-36 M270 102L237-50 M365 150L542 419 M247 212L337 401 M-120 226L98 174"/>
    <path fill="none" stroke="#406984" stroke-width="5" d="M414-130C163-44 416 25 284 94S270 226 408 302S289 437 210 499"/>
    <path fill="none" stroke="#374853" stroke-width="4" d="M-72 233L108 218 M232 221L186 160L205 143 M147 153L127 71L175 22"/>
    <g fill="#516e8e">${house(164,50,-30,1.07,1)}${house(192,33,-30,.52)}${house(60,199,8,.8,1)}</g>`;
  const industrial = `
    <path fill="#075c54" d="M-200-110H550L-200 44Z M76 341L600-46V600H76Z"/>
    <g transform="rotate(-36 197 181)" fill="#506e8e">
      <rect x="156" y="153" width="82" height="36" rx="2"/>
      <rect x="258" y="108" width="44" height="99" rx="2"/>
      <rect x="327" y="141" width="85" height="64" rx="3"/>
      <path d="M114 75H222V119H154V104H114Z"/>
      <path d="M-64 41H9V86H-64Z M-10 187H58V234H-10Z"/>
      <circle cx="254" cy="76" r="13"/><circle cx="286" cy="76" r="13"/>
      <path fill="none" stroke="#2e4054" stroke-width="5" d="M202 234V207H243V89H234"/>
    </g>`;
  const roads = 'M-170 450L36 410Q76 402 85 355Q90 330 150 286L666-89 M150 286Q111 246 106 213L75-45Q67-120 39-165';
  return `<svg class="turnout-streets" viewBox="0 48 400 244" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <g transform="translate(${crash ? '-41 -39' : '0 0'})">
      <rect x="-300" y="-200" width="1000" height="800" fill="#394f68"/>
      ${country ? rural : yard ? industrial : urban}
      <path d="${roads}" fill="none" stroke="#465a71" stroke-width="13.5" />
      <path d="${roads}" fill="none" stroke="#2d3441" stroke-width="10.5" />
      <g text-anchor="middle" font-family="Arial, sans-serif" font-weight="600" font-size="11.5"
         stroke="#111722" stroke-width="2.7" paint-order="stroke" stroke-linejoin="round" letter-spacing=".6">
        ${label(cross, 95, 122, 83.15)}
        ${hall ? label(road, 205, 122, 0, '#ffe083') : label(road, crash ? 335 : 293, crash ? 151 : 182, -36)}
      </g>
    </g>
  </svg>
  <span class="turnout-pin" aria-hidden="true"></span>`;
}
