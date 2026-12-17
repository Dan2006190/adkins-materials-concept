import { productById, products, sites } from './data.ts';
import { priceFor, states, stock } from './domain.ts';
import { orderBadge } from './control.js';
import { deliveryDate, orderProgress, scheduledDeliveries, workspace } from './workspace.js';
import { btn, date, empty, heading, icon, label, link, money, number, option, row, safe, searchField, table } from './ui.js';

const ordersPath = 'business/orders';
const detailPath = order => ordersPath + '?id=' + encodeURIComponent(order.id);
const organizationOrders = state => state.orders.filter(order => order.channel === 'business');
const inProgress = order => !['cancelled','complete'].includes(order.status);
const objectFor = order => sites.find(site => site.id === order.site);
const orderPlace = order => objectFor(order)?.name ?? (order.method === 'pickup' ? 'Yard pickup' : order.address);
const orderChannel = order => order.channel === 'business' ? 'B2B purchase' : 'Storefront';
const links = [
  ['','Overview','layout'], ['orders','Orders','list'], ['objects','Projects','pin'],
  ['calendar','Deliveries','truck'], ['catalog','Materials & pricing','layers'], ['cart','Purchase draft','cart']
];

export function businessShell(view, page, state) {
  return workspace(view, {
    mode: 'business', title: 'B2B portal', page,
    links: links.map(([slug, ...rest]) => [slug, ...rest, slug === 'cart' ? state.carts.business.length : 0]),
    primary: link('business/catalog', 'New purchase', 'primary', 'plus'),
    secondary: '<a href="#/">Storefront</a><a href="#/control">Control</a>'
  });
}

function businessList(orders, message = 'No matching orders.') {
  if (!orders.length) return empty(message);
  return `<ul class="order-register">${orders.map(order => `
    <li><a class="order-record" href="#/${detailPath(order)}">
      <span class="record-key"><strong class="mono">${safe(order.id)}</strong><small>${orderChannel(order)}</small></span>
      <span class="record-object"><strong>${safe(orderPlace(order))}</strong><small>${deliveryDate(order)} · ${order.method === 'pickup' ? 'Yard pickup' : 'Delivery'}</small></span>
      ${orderBadge(order)}
      <b class="record-total">${money(order.cost + order.freight)}</b>
      ${icon('arrow', 17)}
    </a></li>`).join('')}</ul>`;
}

function schedule(orders, limit = Infinity) {
  const planned = scheduledDeliveries(orders).slice(0, limit);
  return planned.length ? businessList(planned) : empty('No upcoming deliveries.');
}

function objectList(state) {
  const active = organizationOrders(state).filter(inProgress);
  return `<div class="work-object-grid">${sites.map(site => {
    const matches = active.filter(order => order.site === site.id);
    const next = scheduledDeliveries(matches)[0];
    return `<a class="panel work-object" href="#/business/objects?id=${encodeURIComponent(site.id)}">
      <span class="work-object-icon">${icon('pin', 19)}</span>
      <span><strong>${safe(site.name)}</strong><small>${safe(site.stage)}</small></span>
      <span class="work-object-meta">${matches.length} active${next ? ' · ' + date(next.date) : ''}</span>${icon('arrow', 17)}
    </a>`;
  }).join('')}</div>`;
}

export function businessOverview(state) {
  const orders = organizationOrders(state);
  const active = orders.filter(inProgress);
  const next = scheduledDeliveries(active);
  const draft = state.carts.business;
  const draftTotal = draft.reduce((sum,line) => sum + line.qty * priceFor(line.id,'business'),0);
  return `${heading('Contractor procurement','Purchase overview','')}
    <div class="business-summary">
      <a href="#/business/orders"><span>Active orders</span><strong>${active.length}</strong>${icon('list', 20)}</a>
      <a href="#/business/objects"><span>Projects</span><strong>${sites.length}</strong>${icon('pin', 20)}</a>
      <a href="#/business/calendar"><span>Next delivery</span><strong>${next.length ? date(next[0].date) : 'Unscheduled'}</strong>${icon('truck', 20)}</a>
    </div>
    ${draft.length ? `<div class="panel work-draft"><div><h2>Purchase draft</h2><p>${draft.length} items · ${money(draftTotal)}</p></div>${link('business/cart','Continue checkout','primary','arrow')}</div>` : ''}
    <div class="business-overview-grid">
      <section class="panel"><div class="panel-title"><h2>In progress</h2><a class="table-link" href="#/business/orders">All orders</a></div>
        ${businessList(active.slice(0,4),'No active purchases. Browse materials to start a new request.')}</section>
      <section class="panel"><div class="panel-title"><h2>Upcoming deliveries</h2><a class="table-link" href="#/business/calendar">Schedule</a></div>${schedule(orders, 3)}</section>
    </div>
    <section class="work-section"><h2>Job sites</h2>${objectList(state)}</section>`;
}

export function businessOrderResults(state, filters) {
  const query = filters.query.trim().toLowerCase();
  return businessList(state.orders.filter(order =>
    (!filters.channel || order.channel === filters.channel) && (!filters.status || order.status === filters.status) &&
    (!filters.site || order.site === filters.site) &&
    (!query || [order.id, orderPlace(order), order.address, ...order.lines.map(line => productById(line.id).name)]
      .join(' ').toLowerCase().includes(query))
  ));
}

export function businessOrders(state, order, filters, justCreated) {
  if (order) return businessOrderDetail(order, justCreated);
  return `${heading('Contractor procurement','Orders','')}
    <form class="filters work-filters" data-form="business-orders">
      ${searchField('query',filters.query,'Order, project or material')}
      ${label('Status', `<select name="status" aria-label="Status">${option('','All statuses',filters.status)}${Object.entries(states).map(([key,name]) => option(key,name,filters.status)).join('')}</select>`)}
      ${label('Project', `<select name="site" aria-label="Project">${option('','All projects',filters.site)}${sites.map(site => option(site.id,site.name,filters.site)).join('')}</select>`)}
      ${label('Channel', `<select name="channel" aria-label="Channel">${option('','All channels',filters.channel)}${option('business','B2B portal',filters.channel)}${option('commerce','Storefront',filters.channel)}</select>`)}
    </form>
    <section class="panel" id="business-order-results" aria-live="polite">${businessOrderResults(state,filters)}</section>`;
}

function businessOrderDetail(order, justCreated) {
  return `<div class="work-back"><a href="#/business/orders">← Back to orders</a></div>
    ${heading(orderChannel(order), justCreated && order.status === 'new' ? `Order ${safe(order.id)} saved` : `Order ${safe(order.id)}`, safe(orderPlace(order)))}
    <section class="panel detail order-state-panel"><div class="panel-title"><h2>Order status</h2>${orderBadge(order)}</div>
      ${orderProgress(order)}
      ${order.status === 'cancelled' ? '<p class="muted">Order canceled.</p>' : ''}</section>
    <div class="business-order-grid">
      <section class="panel"><div class="panel-title"><h2>Specification</h2>${btn(icon('export',17)+' Export CSV','csv-order',`data-id="${safe(order.id)}"`)}</div>
        ${table(['Material','Quantity','Price','Amount'], order.lines.map(line => {
          const product = productById(line.id);
          return row([safe(product.name),number(line.qty) + ' ' + product.unit,money(line.price),money(line.price * line.qty)]);
        }), 'Order specification')}
        <div class="order-document-total"><span>Materials ${money(order.cost)} · Delivery ${money(order.freight)}</span><strong>${money(order.cost + order.freight)}</strong></div>
      </section>
      <aside class="panel detail"><div class="panel-title"><h2>Fulfillment</h2></div>
        <dl class="facts-list"><div><dt>Method</dt><dd>${order.method === 'pickup' ? 'Yard pickup' : 'Delivery'}</dd></div>
        <div><dt>Date</dt><dd>${deliveryDate(order)}</dd></div><div><dt>Estimated weight</dt><dd>${number(order.lb)} lb</dd></div></dl>
        <p class="order-address">${safe(order.address)}</p>
        <h3>Status history</h3><ol class="history">${[...order.history].reverse().map(event => `<li>${safe(event.label)}<small>${date(event.at)} · ${new Date(event.at).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'})}</small></li>`).join('')}</ol>
        <div class="actions">${btn('Repeat purchase','repeat',`data-id="${safe(order.id)}"`,inProgress(order) ? 'secondary' : 'primary')}</div>
      </aside>
    </div>`;
}

export function objectsView(state, site) {
  if (!site) return `${heading('Supply','Job sites','')}${objectList(state)}`;
  const orders = organizationOrders(state).filter(order => order.site === site.id);
  return `<div class="work-back"><a href="#/business/objects">← Back to projects</a></div>
    ${heading('Job site',safe(site.name),safe(site.stage + ' · ' + site.address))}
    <div class="business-overview-grid"><section class="panel"><div class="panel-title"><h2>Project orders</h2>${link('business/catalog?site='+site.id,'Choose materials','secondary')}</div>
      ${businessList(orders,'No orders for this project.')}</section>
      <section class="panel"><div class="panel-title"><h2>Upcoming deliveries</h2></div>${schedule(orders)}</section></div>`;
}

export function businessCatalog(state, siteId) {
  const cart = state.carts.business;
  const site = sites.find(item => item.id === siteId);
  return `${heading('Contractor procurement','Materials & pricing',site ? safe(site.name) + ' · Illustrative prices B2B.' : 'Add materials to a specification using illustrative contractor prices.')}
    <div class="business-catalog-grid">
      <section class="panel"><div class="panel-title"><h2>Material list</h2></div>${table(['Product','B2B price','Available','Add to list'],products.map(product => {
        const available = stock(state,product.id).available;
        const remaining = available - (cart.find(line => line.id === product.id)?.qty ?? 0);
        return row([
          `<b>${product.name}</b><br><span class="muted mono">${product.id}</span>`, `<strong>${money(priceFor(product.id,'business'))}</strong> / ${product.unit}`,
          `${number(available)} ${product.unit}`,
          `<form class="product-add" data-form="add" data-id="${product.id}"><input type="number" inputmode="numeric" aria-label="Quantity ${product.name}" min="1" value="1" max="${Math.max(1,remaining)}" ${remaining <= 0 ? 'disabled' : ''} required><button class="btn secondary" ${remaining <= 0 ? 'disabled' : ''}>Add</button></form>`
        ]);
      }), 'Demo contractor pricing')}</section>
      <aside class="panel detail work-spec"><div class="panel-title"><h2>Draft specification</h2></div>
        ${cart.length ? `<ul class="spec-lines">${cart.map(line => {
          const product = productById(line.id);
          return `<li><span>${product.name}<small>${number(line.qty)} ${product.unit}</small></span><b>${money(line.qty * priceFor(line.id,'business'))}</b></li>`;
        }).join('')}</ul><div class="spec-total">Materials <strong>${money(cart.reduce((sum,line) => sum + line.qty * priceFor(line.id,'business'),0))}</strong></div>
        <div class="actions">${link('business/cart','Review request')}${btn(icon('export',17)+' Export CSV','csv-cart')}</div>`
        : empty('Add products to see quantities and totals.')}</aside>
    </div>`;
}

export function businessCalendar(state) {
  const active = organizationOrders(state).filter(order => order.method === 'delivery' && inProgress(order))
    .sort((a,b) => a.date.localeCompare(b.date));
  const dates = [...new Set(active.map(order => order.date))];
  return `${heading('Contractor procurement','Delivery schedule','Active demo deliveries grouped by preferred date.')}
    ${dates.length ? dates.map(day => `<section class="panel calendar-group"><div class="panel-title"><h2>${date(day)}</h2></div>${businessList(active.filter(order => order.date === day))}</section>`).join('') : `<section class="panel">${empty('No active deliveries.')}</section>`}`;
}
