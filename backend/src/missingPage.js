// No client bundle, tracking, or user-supplied URL is needed to recover a broken link.
const thread = Array.from({ length: 32 }, (_, i) =>
  `<ellipse rx="74" ry="44" transform="rotate(${i * 5.625})"/>`).join('');

export function missingPage(gifts) {
  const home = gifts ? '/gifts/' : '/';
  const brand = gifts ? 'The Fabri Gifts' : 'The Fabri';
  return `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Page not found | ${brand}</title>
  <link rel="icon" href="/assets/mark.svg">
  <style>
    *{box-sizing:border-box}
    body{margin:0;min-height:100svh;display:flex;flex-direction:column;color:#faf5eb;
      background:radial-gradient(ellipse at 50% 38%,${gifts ? '#481831' : '#35121b'},transparent 62%),${gifts ? '#190d18' : '#09090b'};
      font:16px/1.55 Inter,system-ui,sans-serif}
    a{color:inherit;text-underline-offset:.35em}
    a:focus-visible{outline:3px solid #e4c37a;outline-offset:6px}
    header{display:flex;align-items:center;justify-content:space-between;padding:clamp(20px,4vw,48px);font-size:.9rem}
    header a:first-child{display:flex;align-items:center;gap:10px;font-weight:650;letter-spacing:-.03em;font-size:1.125rem;text-decoration:none}
    main{margin:auto;text-align:center;padding:2rem 1rem clamp(4rem,12vh,10rem)}
    .number{display:flex;align-items:center;justify-content:center;gap:.05em;color:#e4c37a;
      font:italic clamp(5rem,27vw,12rem)/1 Georgia,serif}
    svg{width:.81em;height:.81em;fill:none;stroke:currentColor;stroke-width:.7}
    h1{font:normal clamp(2rem,5vw,4rem)/1.1 Georgia,serif;letter-spacing:-.045em;margin:1.5rem 0 .75rem}
    p{margin:0 auto 2rem;max-width:36ch;color:#d1c4c4}
    nav{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:1.5rem;font-size:.94rem}
    nav a:first-child{border-radius:99px;padding:.9rem 1.6rem;background:#faf5eb;color:#190d18;font-weight:600;text-decoration:none}
    nav a:first-child:hover{background:#e4c37a}
  </style>
</head>
<body>
  <header><a href="${home}"><img src="/assets/mark.svg" width="34" height="34" alt="">${brand}</a>
    <a href="${home}support/">Support</a></header>
  <main>
    <div class="number" aria-hidden="true">4<svg viewBox="-76 -76 152 152">${thread}</svg>4</div>
    <h1>Page not found</h1>
    <p>This link may be out of date. Check the address or start again below.</p>
    <nav aria-label="Find your way back">
      <a href="${home}">${gifts ? 'Explore gifts' : 'Back to Studio'} <span aria-hidden="true">↗</span></a>
      <a href="${gifts ? '/' : '/gifts/'}">${gifts ? 'Visit Studio' : 'Explore gifts'}</a>
    </nav>
  </main>
</body>
</html>`;
}
