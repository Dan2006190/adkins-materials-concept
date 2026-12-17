import { icon, link } from './ui.js';

const materials = [
  { file: 'gravel', name: 'Rock & gravel', text: 'Road base, washed limestone, pea gravel and decorative aggregates.', category: 'Gravel' },
  { file: 'sand', name: 'Sand', text: 'Masonry and bulk sand for construction and landscape applications.', category: 'Sand' },
  { file: 'soil', name: 'Soils & mixes', text: 'Topsoil and garden mixes for grading and planting.', category: 'Soils & mixes' },
  { file: 'mulch', name: 'Mulch', text: 'Cedar and hardwood mulch for landscape beds.', category: 'Mulch' },
  { file: 'stone', name: 'Stone & pavers', text: 'Natural stone, slate and outdoor hardscape materials.', category: 'Stone & pavers' },
  { file: 'cement', name: 'Cement & supplies', text: 'Portland cement, rebar and masonry supplies.', category: 'Cement & supplies' }
];

const stories = {
  warehouse: {
    label: 'Yard operations', title: ['Material supply', 'in South Texas'],
    steps: [
      ['Storage', 'Illustrative handling of bagged, palletized and bulk materials.'],
      ['Availability', 'Explore sample availability in the catalog.'],
      ['Yard pickup', 'Call the yard for pickup arrangements.']
    ],
    action: ['catalog', 'Explore availability']
  },
  logistics: {
    label: 'Delivery & pickup', title: ['From the yard', 'to your jobsite'],
    steps: [
      ['Yard dispatch', 'Illustrative dispatch of a prepared load.'],
      ['In transit', 'Truck selection depends on material type and load size.'],
      ['Jobsite arrival', 'Confirm the address and delivery window by phone.']
    ],
    action: ['delivery', 'Delivery options']
  }
};

export const masked = lines => `<span class="reveal-title" data-reveal><span class="public-sr-only">${lines.join(' ')}</span>${lines.map((line, row) =>
  `<span class="reveal-line" aria-hidden="true">${line.split(' ').map((word, col) =>
    `<span class="reveal-word" style="--delay:${row * 85 + col * 46}ms">${word}</span>`).join(' ')}</span>`).join('')}</span>`;

const materialImage = item => `./assets/categories/${item.file}.webp`;
const materialLink = item => item.category
  ? link('catalog?category=' + encodeURIComponent(item.category), 'Browse catalog', 'secondary', 'arrow')
  : link('contacts', 'Contact sales', 'secondary', 'arrow');

export function assortment() {
  const first = materials[0];
  return `<section class="wide assortment" aria-label="Material selection">
    <header class="editorial-head"><div><p class="eyebrow">Stone & landscape supply</p><h2>${masked(['Materials'])}</h2></div>
      ${link('catalog', 'View all materials', 'secondary', 'arrow')}</header>
    <div class="assortment-grid">
      <div class="material-index" role="group" aria-label="Material selection">
        ${materials.map((item, i) => `<button type="button" data-material="${i}" aria-pressed="${i === 0}">${item.name}${icon('arrow', 18)}</button>`).join('')}
      </div>
      <figure class="material-figure">
        <div class="material-stage">
          <img src="${materialImage(first)}" width="960" height="720" loading="lazy" alt="" class="is-current">
          <img width="960" height="720" alt="">
        </div>
        <figcaption class="material-caption"><div aria-live="polite"><h3>${first.name}</h3><p>${first.text}</p></div><div class="material-link">${materialLink(first)}</div></figcaption>
      </figure>
    </div>
  </section>`;
}

export function filmStory(name, showAction = true) {
  const story = stories[name];
  const asset = new URL('../assets/production/' + name, import.meta.url).href;
  return `<section class="film-story film-${name}" aria-label="${story.label}" data-film>
    <div class="film-scene" aria-hidden="true" style="--film-still:url('${asset}.webp')">
      <video id="film-${name}-video" muted playsinline loop preload="none" data-src="${asset}.mp4" aria-hidden="true"></video>
    </div>
    <div class="wide film-content">
      <div class="film-heading"><p class="eyebrow">${story.label}</p><h2>${masked(story.title)}</h2></div>
      <ol class="film-steps" data-reveal>${story.steps.map(([title, text], i) => `
        <li class="sequence-item" style="--delay:${i * 105}ms"><span class="film-step-number">0${i + 1}</span><div><h3>${title}</h3><p>${text}</p></div></li>`).join('')}</ol>
      ${showAction ? `<div class="film-actions">${link(...story.action, 'primary', 'arrow')}</div>` : ''}
    </div>
    <button class="film-toggle" type="button" aria-label="Play video" aria-controls="film-${name}-video" hidden>
      <span class="film-play-icon">${icon('play', 18)}</span><span class="film-pause-icon">${icon('pause', 18)}</span>
    </button>
  </section>`;
}

export function packingStory() {
  return `<section class="packing-story" aria-labelledby="packing-heading">
    <div class="wide packing-grid">
      <div>
        <p class="eyebrow">Order preparation</p>
        <h2 id="packing-heading">${masked(['From materials', 'to the load'])}</h2>
        <p>Combine materials, quantities and fulfillment preferences. Contractors can build project lists in the B2B portal.</p>
      </div>
      <ol class="packing-steps" data-reveal>
        ${[
          ['Materials', 'Select materials and review sample availability.'],
          ['Load', 'Set a quantity for each item in your material list.'],
          ['Fulfillment', 'Choose delivery or pickup.']
        ].map(([title,text], i) => `<li class="sequence-item" style="--delay:${i * 105}ms"><strong>${title}</strong><p>${text}</p></li>`).join('')}
      </ol>
    </div>
  </section>`;
}

export function commercialStory() {
  return `<section class="commercial-story" aria-label="Estimate & purchase">
    <div class="wide commercial-grid">
      <article class="commercial-calc" data-arrive>
        <p class="eyebrow">Bulk material calculator</p>
        <h2>Estimate your project</h2>
        <p>Enter length, width and depth to estimate cubic yards, weight and sample cost.</p>
        ${link('calculator', 'Open calculator', 'primary', 'calc')}
      </article>
      <article class="commercial-business" data-arrive>
        <p class="eyebrow">Contractor supply</p>
        <h2>Purchase by project</h2>
        <p>Build material lists, select preferred dates and track simulated orders in the contractor portal.</p>
        ${link('business', 'Open contractor portal', 'secondary', 'arrow')}
      </article>
    </div>
  </section>`;
}

export function contactBlock() {
  return `<section class="contact-band" aria-label="Contact sales"><div class="wide contact-grid">
    <div><p class="eyebrow">Adkins supply yard</p><h2>${masked(['Get in touch', 'with the yard'])}</h2>
      <p>Call Adkins Materials for product availability, current pricing and delivery arrangements.</p></div>
    <address>
      <p>${icon('pin', 20)} 10966 US Hwy 87 S, Adkins, TX 78101</p>
      <a href="tel:+12106493836">(210) 649-3836</a>
      <p>Mon–Fri 7:30 AM–5 PM · Sat 8 AM–3 PM</p>
      <a class="contact-email" href="mailto:sales@adkinsmaterials.com">sales@adkinsmaterials.com</a>
    </address>
  </div></section>`;
}

function connectMaterials(root, signal) {
  const index = root.querySelector('.material-index');
  if (!index) return;
  const gallery = index.closest('.assortment');
  const images = [...gallery.querySelectorAll('.material-stage img')];
  let selected = 0;
  let active = 0;
  let revision = 0;

  index.addEventListener('click', async event => {
    const button = event.target.closest('[data-material]');
    if (!button) return;
    const next = Number(button.dataset.material);
    const requested = ++revision;
    if (selected === next) return;
    const item = materials[next];
    const layer = 1 - active;
    const image = images[layer];
    image.src = materialImage(item);
    try { await image.decode(); } catch { return; }
    if (signal.aborted || requested !== revision) return;
    if (image.naturalWidth) {
      images[active].classList.remove('is-current');
      image.classList.add('is-current');
      active = layer;
    }
    index.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    gallery.querySelector('.material-caption h3').textContent = item.name;
    gallery.querySelector('.material-caption p').textContent = item.text;
    gallery.querySelector('.material-link').innerHTML = materialLink(item);
    selected = next;
  }, { signal });
}

export function connectPublic() {
  const root = document.querySelector('.public-shell');
  if (!root) return () => {};
  const events = new AbortController();
  const { signal } = events;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const films = new Map();
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-revealed');
      reveal.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });

  for (const target of root.querySelectorAll('[data-reveal], [data-arrive]')) {
    target.classList.add('motion-target');
    reveal.observe(target);
  }

  const nav = root.querySelector('.site-nav');
  const updateHeader = () => nav.classList.toggle('is-scrolled', scrollY > 40);
  addEventListener('scroll', updateHeader, { passive: true, signal });
  updateHeader();

  const menu = root.querySelector('#public-menu');
  const burger = root.querySelector('.public-burger');
  const setMenu = open => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')), { signal });
  document.addEventListener('click', event => {
    if (!nav.contains(event.target)) setMenu(false);
  }, { signal });
  nav.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('open')) {
      setMenu(false);
      burger.focus();
    }
  }, { signal });

  connectMaterials(root, signal);
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const film = films.get(entry.target);
      film.visible = entry.isIntersecting && entry.intersectionRatio >= .15;
      film.sync();
    }
  }, { threshold: .15 });

  for (const section of root.querySelectorAll('[data-film]')) {
    const video = section.querySelector('video');
    const toggle = section.querySelector('.film-toggle');
    video.controls = false;
    const steps = [...section.querySelectorAll('.film-steps li')];
    const film = { visible: false, paused: false, sync };
    films.set(section, film);

    function updatePlayback() {
      const playing = !video.paused && !video.ended;
      toggle.classList.toggle('is-active', playing);
      toggle.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
    }

    function sync() {
      toggle.hidden = motion.matches || Boolean(navigator.connection?.saveData) || Boolean(video.error);
      if (!film.visible || document.hidden || toggle.hidden || film.paused) {
        video.pause();
        return;
      }
      if (!video.hasAttribute('src')) video.src = video.dataset.src;
      video.play().catch(updatePlayback);
    }

    toggle.addEventListener('click', () => {
      film.paused = !video.paused;
      sync();
    }, { signal });
    video.addEventListener('playing', () => {
      section.classList.add('is-playing');
      updatePlayback();
    }, { signal });
    video.addEventListener('pause', updatePlayback, { signal });
    video.addEventListener('error', () => {
      section.classList.remove('is-playing');
      toggle.hidden = true;
    }, { signal });
    video.addEventListener('timeupdate', () => {
      if (!Number.isFinite(video.duration)) return;
      const current = Math.min(steps.length - 1, Math.floor(video.currentTime / video.duration * steps.length));
      if (section.classList.contains('film-logistics')) {
        steps.forEach((step, i) => step.classList.toggle('is-current', i === current));
      }
    }, { signal });
    visibility.observe(section);
  }
  const updateFilms = () => films.forEach(film => film.sync());
  motion.addEventListener('change', updateFilms, { signal });
  document.addEventListener('visibilitychange', updateFilms, { signal });

  return () => {
    events.abort();
    reveal.disconnect();
    visibility.disconnect();
    for (const section of films.keys()) section.querySelector('video').pause();
  };
}
