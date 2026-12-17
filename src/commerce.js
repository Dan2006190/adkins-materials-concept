import { cinematicHero } from './cinematic.js';
import { assortment, commercialStory, contactBlock, filmStory, packingStory } from './public-editorial.js';
import { localDate, productById, products, sites } from './data.js';
import { priceFor, quote, stock } from './domain.js';
import { badge, btn, demo, empty, heading, icon, label, link, money, number, option, safe, searchField } from './ui.js';

export const categories = [...new Set(products.map(product => product.category))];
const categoryLink = name => 'catalog?category=' + encodeURIComponent(name);
const categoryPictures = { 'Cement & supplies': 'cement', Base: 'gravel', Gravel: 'gravel', Granite: 'gravel', Sand: 'sand', 'River rock': 'gravel', 'Pebbles & cobble': 'gravel', 'Soils & mixes': 'soil', Mulch: 'mulch', 'Stone & pavers': 'stone' };

function publicLogo() {
  return `<a class="brand" href="#/">
    <img src="./assets/mark-ochre.svg" alt="" width="38" height="38">
    <span>Adkins Materials<small>WEST DIGITAL · Independent concept</small></span>
  </a>`;
}

export function publicShell(view, state, page) {
  const count = state.carts.commerce.length;
  const nav = [['catalog','Catalog'], ['calculator','Calculator'], ['delivery','Delivery'], ['contacts','Contact']];
  const links = nav.map(([path, text]) => `<a href="#/${path}" ${page === path ? 'aria-current="page"' : ''}>${text}</a>`).join('');
  return `<div class="public-shell">
    <header class="site-nav"><div class="wide nav-inner">
      ${publicLogo()}
      <nav id="public-menu" class="site-links" aria-label="Main navigation">${links}<a class="mobile-cabinet" href="#/business">B2B portal</a></nav>
      <div class="nav-actions">
        <a class="cabinet" href="#/business">B2B portal</a>
        <a class="cart-button" href="#/cart" aria-label="Cart">${icon('cart', 20)}<span>${count}</span></a>
        <button class="public-burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="public-menu"><span aria-hidden="true"></span></button>
      </div>
    </div></header>
    <main id="content" tabindex="-1">${view}</main>
    ${footer()}
  </div>`;
}

function footer() {
  return `<footer class="footer"><div class="wide footer-inner"><div>${publicLogo()}<p>Stone, sand & landscape supply</p></div><div><a href="tel:+12106493836">(210) 649-3836</a><a href="mailto:sales@adkinsmaterials.com">sales@adkinsmaterials.com</a><span>10966 US Hwy 87 S, Adkins, TX 78101</span></div><div><a href="#/business">Contractor portal</a><a href="#/control">Control</a><span>Independent commercial concept by WEST DIGITAL.<br>Unaffiliated with Adkins Materials. All commercial data, images, videos and systems are illustrative.</span><a href="https://www.adkinsmaterials.com/" rel="noopener">Official Adkins website ↗</a></div></div></footer>`;
}

export function home() {
  return `${cinematicHero()}
    <div class="cinematic-bridge">${assortment()}</div>
    <div class="operations-story">
      ${filmStory('warehouse')}
      ${packingStory()}
      ${filmStory('logistics')}
    </div>
    ${commercialStory()}
    ${contactBlock()}`;
}

export function catalog(state, filters) {
  return `<section class="wide section catalog-page">
    ${heading('Materials & availability', 'Material catalog', 'Browse by category or search by product name or SKU.', link('calculator','Calculate material','secondary','calc'))}
    <div class="category-strip">${['', ...categories].map(name => `<a class="${name === filters.category ? 'selected' : ''}" href="#/${name ? categoryLink(name) : 'catalog'}">${name || 'All'}</a>`).join('')}</div>
    <form class="filters" data-form="catalog">${searchField('query', filters.query, 'Product name or SKU')}
      ${label('Availability', `<select name="available">${option('', 'All', filters.available)}${option('yes', 'In stock', filters.available)}${option('low', 'Low demo stock', filters.available)}</select>`)}
      ${label('Sort', `<select name="sort">${option('name','By name',filters.sort)}${option('cheap','Price: low to high',filters.sort)}${option('expensive','Price: high to low',filters.sort)}${option('stock','By stock',filters.sort)}</select>`)}
    </form>
    <div class="catalog-result-bar"><span class="demo"><i></i> Illustrative prices, inventory & imagery</span>${btn('Clear filters','clear-catalog','','subtle')}</div>
    <div id="catalog-results">${catalogResults(state, filters)}</div>
  </section>`;
}
export function catalogResults(state, filters) {
  const query = filters.query.trim().toLowerCase();
  const items = products.filter(product => {
    const { available } = stock(state, product.id);
    return (!filters.category || product.category === filters.category) &&
      (!query || `${product.name} ${product.id} ${product.detail}`.toLowerCase().includes(query)) &&
      (!filters.available || (filters.available === 'yes' ? available > 0 : available < product.min));
  });
  const sorters = {
    name: (a, b) => a.name.localeCompare(b.name, 'en'),
    cheap: (a, b) => a.price - b.price, expensive: (a, b) => b.price - a.price,
    stock: (a, b) => stock(state, b.id).available - stock(state, a.id).available
  };
  items.sort(sorters[filters.sort] ?? sorters.name);
  return `<p class="muted result-count">Products found: ${items.length}</p>${items.length ? `<div class="products">${items.map(product => {
    const photo = categoryPictures[product.category];
    const available = stock(state, product.id).available;
    const cartQty = state.carts.commerce.find(item => item.id === product.id)?.qty ?? 0;
    return `<article class="product">
      <div class="product-media">${photo ? `<img loading="lazy" src="./assets/categories/${photo}.webp" alt="">` : icon('layers', 46)}</div>
      <div class="product-body"><span class="product-reference">${product.id} / ${product.category}</span><h2>${product.name}</h2><p>${product.detail}</p>
      ${badge(available ? 'Available ' + number(available) + ' ' + product.unit : 'Out of demo stock', available ? 'good' : 'warn')}
      <div class="price"><strong>${money(product.price)}</strong><span> / ${product.unit}</span></div>
      <form class="product-add" data-form="add" data-id="${product.id}"><input type="number" min="1" max="${Math.max(1, available - cartQty)}" value="1" aria-label="Quantity: ${product.name}" ${available <= cartQty ? 'disabled' : ''}><button class="btn primary" ${available <= cartQty ? 'disabled' : ''}>${icon('cart', 17)}Add to cart</button></form>
      ${cartQty ? `<a class="inline-link" href="#/cart">In cart ${number(cartQty)} ${product.unit}</a>` : ''}
      </div></article>`;
  }).join('')}</div>` : empty('No matching materials.')}`;
}

function calcField(name, title, unit, value, step, min = step, max = '') {
  return `<label class="field calc-field"><span>${title}</span>
    <span class="qty-box"><input name="${name}" type="number" inputmode="decimal" step="${step}" min="${min}" ${max ? `max="${max}"` : ''} value="${safe(value)}" aria-label="${title}, ${unit}" required><span aria-hidden="true">${unit}</span></span>
  </label>`;
}

export function calculator(calc, result, error = '') {
  const materials = products.filter(product => product.unit === 'yd³');
  return `<div class="calculator-surface"><section class="wide section calculator-page">
    ${heading('Project planning', 'Bulk material calculator', 'Calculate the cubic yards of bulk material needed for your project.', demo)}
    <div class="calc-workspace"><form class="calc-form" data-form="calc">
      <div class="calc-step"><fieldset>
        <legend class="step-title"><span aria-hidden="true">01</span> Material</legend>
        <label class="field"><span>Bulk material</span>
          <select name="id" aria-label="Bulk material" required>
            ${materials.map(product => option(product.id, product.name + ' · ' + money(product.price) + ' / yd³', calc.id)).join('')}
          </select>
        </label>
      </fieldset></div>
      <div class="calc-step"><fieldset>
        <legend class="step-title"><span aria-hidden="true">02</span> Project dimensions</legend>
        <div class="calc-fields">
          ${calcField('length', 'Length', 'ft', calc.length, '.01')}
          ${calcField('width', 'Width', 'ft', calc.width, '.01')}
          ${calcField('depth', 'Depth', 'in', calc.depth, '.01')}
          ${calcField('excluded', 'Excluded area', 'ft²', calc.excluded, '.01', 0)}
        </div>
      </fieldset></div>
      <div class="calc-step"><fieldset>
        <legend class="step-title"><span aria-hidden="true">03</span> Material allowance</legend>
        <div class="qty-row">
          <input type="range" min="0" max="50" step=".1" value="${safe(calc.margin)}" aria-label="Material allowance, percent" aria-describedby="reserve-hint" data-margin-range>
          ${calcField('margin', 'Allowance', '%', calc.margin, '.1', 0, 50)}
        </div>
        <p class="calc-hint" id="reserve-hint">Use the slider or enter an allowance from 0 to 50%.</p>
      </fieldset></div>
      <button class="btn secondary">${icon('calc', 18)}Calculate</button>
    </form><aside class="calc-result" tabindex="-1" aria-label="Estimate results">
      <div class="calc-result-body">${calculatorResult(calc.id, result, error)}</div>
      <p class="public-sr-only" role="status" data-calc-status></p>
    </aside></div>
  </section></div>`;
}

export function calculatorResult(id, result, error = '') {
  const material = productById(id);
  return `<p class="eyebrow">Project estimate</p>
    ${error ? `<p class="calc-material">${material.name}</p><p class="calc-error">${safe(error)}</p>` : result ? `
      <h2><span class="calc-value" data-metric="quantity">${number(result.qty, 0)}</span> <span class="calc-unit">yd³</span></h2>
      <p class="calc-material">${material.name}</p>
      <dl class="facts-list">
        <div><dt>Net volume</dt><dd>${number(result.volume, 3)} yd³</dd></div>
        <div><dt>Volume with allowance</dt><dd>${number(result.materialVolume, 3)} yd³</dd></div>
        <div><dt>Estimated weight</dt><dd>${result.lb === null ? 'Unavailable' : number(result.lb) + ' lb'}</dd></div>
      </dl>
      <div class="calc-cost"><span>Estimated material cost</span><strong class="calc-value" data-metric="cost">${result.cost === null ? 'Unavailable' : money(result.cost)}</strong></div>
      <p class="calc-note">Volume is rounded up to whole cubic yards for this demo. Weights and prices are illustrative. Call Adkins to confirm the quantity and quote.</p>
      ${btn('Add estimate to cart', 'calc-add', '', 'primary')}`
      : `<p class="calc-material">${material.name}</p><p class="calc-error">Check the project dimensions to calculate an estimate.</p>`}`;
}

export function cart(state, channel, form, business = false) {
  const lines = state.carts[channel];
  const rates = quote(lines, channel, form.method, form.distance);
  return `<section class="${business ? '' : 'wide section'}">${heading(business ? 'Contractor procurement' : 'Checkout', business ? 'New purchase' : 'Cart & delivery', 'Build a demo request and choose a preferred pickup or delivery date.', demo)}
    ${lines.length ? `<div class="split cart-grid"><div class="panel cart-panel">
      <div class="panel-title"><h2>Order items</h2>${link('catalog','Browse catalog','secondary')}</div>
      ${lines.map(line => {
        const product = productById(line.id);
        const available = stock(state, line.id).available;
        return `<div class="cart-row"><div><b>${product.name}</b><span class="muted">${product.id} · ${money(priceFor(line.id, channel))} / ${product.unit} · available ${available}</span></div>
          <form data-form="qty" data-id="${line.id}"><input type="number" value="${line.qty}" min="1" max="${available}" aria-label="Quantity ${product.name}" required><button class="btn secondary">Save</button></form>
          <div class="cart-line-end"><strong>${money(priceFor(line.id, channel) * line.qty)}</strong>${btn(icon('close',17), 'remove', `data-id="${product.id}" aria-label="Remove ${product.name}"`, 'icon-btn')}</div></div>`;
      }).join('')}
    </div><form class="panel form-panel" data-form="checkout"><h2>Fulfillment</h2>
      ${label('Method', `<select name="method">${option('delivery','Jobsite delivery',form.method)}${option('pickup','Yard pickup',form.method)}</select>`)}
      ${business ? label('Project', `<select name="site" required>${option('', 'Select project',form.site)}${sites.map(site => option(site.id, site.name, form.site)).join('')}</select>`) : ''}
      <div id="delivery-fields" ${form.method === 'pickup' ? 'hidden' : ''}>${label('Jobsite address', `<input name="address" placeholder="Street, city, TX ZIP" value="${safe(form.address)}" minlength="5" maxlength="160" ${form.method === 'delivery' ? 'required' : ''}>`)}
      ${label('Distance from yard, mi', `<input type="number" name="distance" min="0" max="150" step="1" value="${safe(form.distance)}">`)}</div>
      ${label('Preferred date', `<input type="date" name="date" min="${localDate()}" value="${safe(form.date)}" required>`)}
      <div id="cart-quote">${cartQuote(rates)}</div>
      <button class="btn primary">Save demo request</button><small class="muted">Demo only. One truck per simulated request; split mixed or oversized loads. Estimates exclude tax and actual fees. Call Adkins to confirm pricing and arrange delivery.</small>
    </form></div>` : `<div class="panel">${empty('Your cart is empty.')}${link(business ? 'business/catalog' : 'catalog', 'Choose materials')}</div>`}
  </section>`;
}
export const cartQuote = rates => `<dl class="facts-list"><div><dt>Materials</dt><dd>${money(rates.cost)}</dd></div><div><dt>Estimated weight</dt><dd>${number(rates.lb)} lb</dd></div><div><dt>Demo delivery estimate</dt><dd>${money(rates.freight)}</dd></div><div class="total"><dt>Total</dt><dd>${money(rates.total)}</dd></div></dl>`;

export function information(page) {
  if (page === 'contacts') return `<div class="contact-page"><div class="wide section">
    ${heading('Adkins Materials · South Texas', 'Contact', 'Yard pickup and delivery for contractors and landscaping projects.')}
  </div>${contactBlock()}<div class="wide estimate-invite">
    <div><h2>Contractor supply</h2></div><div><p>Build material lists and track demo deliveries by project.</p>${link('business', 'B2B portal', 'secondary', 'arrow')}</div>
  </div></div>`;
  return `<div class="delivery-page"><div class="wide section">${heading('San Antonio & South Texas', 'Delivery & pickup', 'Plan jobsite delivery or pick up at the Adkins yard.')}</div>
    ${filmStory('logistics', false)}
    <section class="wide delivery-details">
      <article><h2>Jobsite delivery</h2><p>Truck selection depends on material and quantity. Actual delivery rates and scheduling must be confirmed by phone.</p>${link('catalog', 'Choose materials', 'primary', 'arrow')}</article>
      <article><h2>Yard pickup</h2><p>10966 US Hwy 87 S, Adkins, TX 78101. Call to confirm pickup details.</p>${link('contacts', 'Yard contact', 'secondary', 'arrow')}</article>
    </section><section class="wide section delivery-details">
      <article><h2>Dump trucks</h2><p>Bobtail: up to 6 yd³. Tandem: 10 yd³ of rock or gravel, 12 yd³ of sand, soil or mulch. Tri-axle: 12 yd³ of rock or gravel, 15 yd³ of sand, soil or mulch.</p></article>
      <article><h2>Flatbed & rentals</h2><p>Flatbed with forklift: up to 12 US tons of palletized materials. Super sacks: up to 1 yd³ each. Dump trailer rentals are available; call for current capacity.</p></article>
      <article><h2>South Texas service</h2><p>Adkins, San Antonio, Schertz, New Braunfels and surrounding areas. Actual rates and scheduling are confirmed by phone.</p></article>
      <article><h2>Confirm your delivery</h2><p>Call (210) 649-3836 for current material pricing, delivery cost, truck selection and scheduling.</p><a class="inline-link" href="https://adkinsmaterials.com/pickup-and-delivery/">Official delivery options ↗</a></article>
    </section></div>`;
}
