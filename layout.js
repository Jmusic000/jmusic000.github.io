// Shared, indexable markup is the touch layout. Apply only the approved desktop differences.
const desktopLayout = matchMedia('(hover: hover) and (pointer: fine)').matches;

if (desktopLayout) {
  const template = id => document.getElementById(id).content.cloneNode(true);
  const hero = document.querySelector('.hero-copy');
  hero.querySelector('.intro').remove();
  hero.querySelector('h1').replaceWith(template('desktop-intro'));
  hero.querySelector('.hero-download').append(template('desktop-compatibility'));

  const image = document.querySelector('.screenshot');
  const zoom = document.createElement('button');
  zoom.className = 'screenshot';
  zoom.setAttribute('aria-label', 'Zoom in on the app screenshot');
  zoom.setAttribute('aria-pressed', 'false');
  zoom.append(image.firstElementChild);
  image.replaceWith(zoom);
  document.querySelector('figcaption').append(document.createElement('br'), template('desktop-zoom-hint'));

  const download = document.querySelector('#download');
  download.before(template('desktop-how'));
  document.querySelector('#download-title').replaceChildren(...template('desktop-download-title').firstElementChild.childNodes);
  download.querySelector('.compatibility').replaceWith(template('desktop-download-compatibility'));
  download.querySelector('.benefits li:nth-child(2)').textContent = 'No advertisements or account';

  const installation = download.querySelector('.installation');
  installation.prepend(template('desktop-install-title'));
  const [instructions, security] = installation.querySelectorAll('details');
  instructions.replaceWith(instructions.querySelector('p'));
  security.replaceWith(...Array.from(security.querySelectorAll('p')).slice(0, 3));

  const always = document.querySelector('.blessing-always');
  const hands = always.querySelector('img');
  always.closest('.blessing').append(hands);
  always.replaceWith(...always.childNodes);
}
