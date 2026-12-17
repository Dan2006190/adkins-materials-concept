import { connectHero } from './cinematic.js';
import { connectPublic } from './public-editorial.js';
import { connectWorkspace } from './workspace.js';
import './styles.css';
import { cells, localDate, productById, sites } from './data.ts';
import { addCart, advance, assignTruck, checkout, estimate, inventory, priceFor, purchase, quote, receivePurchase, repeatOrder, setCart } from './domain.ts';
import { localRepository, mutate, storageKey } from './store.ts';
import { calculator, calculatorResult, cart, cartQuote, catalog, catalogResults, home, information, publicShell } from './commerce.js';
import { analytics, controlShell, inventoryResults, inventoryView, logistics, orderResults, ordersView, overview, purchases, warehouse, warehouseCell, warehouseMap } from './control.js';
import { businessCalendar, businessCatalog, businessOrderResults, businessOrders, businessOverview, businessShell, objectsView } from './business.js';
import { empty, heading, link, money, number, safe } from './ui.js';

const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const repository = localRepository(localStorage);
const freshCheckout = () => ({ method: 'delivery', address: '', date: localDate(1), distance: 12, site: '' });
const forms = { commerce: freshCheckout(), business: freshCheckout() };
const initialCatalogFilters = { category: '', query: '', available: '', sort: 'name' };
const catalogFilters = { ...initialCatalogFilters };
const orderFilters = { query: '', status: '', sort: 'recent' };
const businessFilters = { query: '', status: '', site: '', channel: 'business' };
const stockFilters = { query: '', mode: '' };
const selection = { cell: 'B-02', zone: '', query: '' };
let calc = { id: 'GRV-075', length: 20, width: 12, depth: 3, excluded: 0, margin: 10 };
let calculation = estimate(calc);
let calcError = '';
let cleanup = () => {};
let timer = 0;
let confirmAction = null;
let route;

function readRoute() {
  const [path = '', search = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [mode = '', page = ''] = path.split('/');
  return { mode, page, params: new URLSearchParams(search), path };
}
function go(path) { location.hash = '#/' + path; }
const channel = () => route.mode === 'business' ? 'business' : 'commerce';
function tell(message, danger = false) {
  notice.className = danger ? 'is-error active' : 'active';
  notice.textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => { notice.className = ''; notice.textContent = ''; }, 4600);
}
function command(update) {
  return navigator.locks
    ? navigator.locks.request(storageKey, () => mutate(repository, update))
    : Promise.resolve().then(() => mutate(repository, update));
}
function selectedOrder(state) { return state.orders.find(order => order.id === route.params.get('id')); }
function applyRouteFilters() {
  if (route.mode === 'catalog') catalogFilters.category = route.params.get('category') ?? '';
  if (route.mode === 'control') {
    if (route.page === 'orders') orderFilters.status = route.params.get('status') ?? '';
    if (route.page === 'warehouse') {
      const cell = route.params.get('cell');
      if (cells.includes(cell)) selection.cell = cell;
      if (route.params.has('q')) selection.query = route.params.get('q');
    }
  }
  if (route.mode === 'business' && route.params.has('site')) {
    const site = sites.find(item => item.id === route.params.get('site'));
    if (site) Object.assign(forms.business, { site: site.id, address: site.address });
  }
}
function missing() { return `<section class="wide section">${heading('Adkins Materials','Page not found')}${link('','Home')}</section>`; }
function render(navigate = false) {
  cleanup();
  route = readRoute();
  if (navigate) applyRouteFilters();
  if (route.mode === 'content') return;
  let state;
  try { state = repository.read(); }
  catch (error) {
    app.innerHTML = `<section class="wide section">${heading('Local data','Unable to load demo',safe(error.message))}<button class="btn primary" data-action="reset">Reset demo</button></section>`;
    return;
  }
  const order = selectedOrder(state);
  if (route.mode === 'control') {
    const views = { '': () => overview(state), orders: () => ordersView(state, orderFilters, order), stock: () => inventoryView(state, stockFilters),
      warehouse: () => warehouse(state, selection), purchases: () => purchases(state), logistics: () => logistics(state, order, route.params.get('status') ?? ''),
      analytics: () => analytics(state) };
    app.innerHTML = controlShell(Object.hasOwn(views, route.page) ? views[route.page]() : missing(), route.page);
  } else if (route.mode === 'business') {
    const site = sites.find(item => item.id === route.params.get('id'));
    const views = { '': () => businessOverview(state), objects: () => objectsView(state, site), orders: () => businessOrders(state, order, businessFilters, route.params.get('created') === '1'),
      catalog: () => businessCatalog(state, forms.business.site), calendar: () => businessCalendar(state), cart: () => cart(state,'business',forms.business,true) };
    app.innerHTML = businessShell(Object.hasOwn(views, route.page) ? views[route.page]() : missing(),route.page,state);
  } else {
    const views = { '': home, catalog: () => catalog(state,catalogFilters), calculator: () => calculator(calc,calculation,calcError),
      cart: () => cart(state,'commerce',forms.commerce), delivery: () => information('delivery'), contacts: () => information('contacts'),
      success: () => order ? `<section class="wide section"><div class="panel success">${heading('Demo request saved',`Order ${safe(order.id)} saved`,'Open the request in Control to simulate confirmation and reservation.')}<div class="actions">${link('control/orders?id='+encodeURIComponent(order.id),'Open in Control')}${link('business/orders?id='+encodeURIComponent(order.id),'View in B2B portal','secondary')}</div></div></section>` : missing() };
    app.innerHTML = publicShell(Object.hasOwn(views, route.mode) ? views[route.mode]() : missing(), state, route.mode);
  }
  app.insertAdjacentHTML('beforeend', `<dialog id="confirm-dialog" aria-labelledby="confirm-title"><form method="dialog"><h2 id="confirm-title"></h2><p id="confirm-summary"></p><div class="actions"><button class="btn secondary" value="no" autofocus>Back</button><button class="btn primary" value="yes">Confirm</button></div></form></dialog>`);
  app.querySelector('dialog').addEventListener('close', event => {
    const execute = confirmAction;
    confirmAction = null;
    if (event.target.returnValue === 'yes' && execute) execute().catch(error => tell(error.message,true));
  });
  const disposeHero = connectHero();
  const disposePublic = connectPublic();
  const disposeWorkspace = connectWorkspace();
  cleanup = () => { disposeHero(); disposePublic(); disposeWorkspace(); };
  const headingText = app.querySelector('h1')?.innerText?.trim().replace(/\s+/g,' ');
  document.title = (headingText ? headingText + ' — ' : '') + 'Adkins Materials · WEST DIGITAL concept';
  if (navigate) {
    window.scrollTo(0,0);
    if (location.hash) document.querySelector('#content')?.focus({ preventScroll: true });
  }
}
function ask(title, text, callback) {
  const dialog = app.querySelector('dialog');
  if (!dialog) { callback().catch(error => tell(error.message,true)); return; }
  dialog.querySelector('h2').textContent = title;
  dialog.querySelector('p').textContent = text;
  confirmAction = callback;
  dialog.returnValue = '';
  dialog.showModal();
}
const formData = form => Object.fromEntries(new FormData(form));
function filter(form) {
  const values = formData(form);
  const state = repository.read();
  switch (form.dataset.form) {
    case 'catalog': Object.assign(catalogFilters, values); document.querySelector('#catalog-results').innerHTML = catalogResults(state,catalogFilters); return true;
    case 'business-orders': Object.assign(businessFilters, values); document.querySelector('#business-order-results').innerHTML = businessOrderResults(state,businessFilters); return true;
    case 'orders': Object.assign(orderFilters, values); document.querySelector('#order-results').innerHTML = orderResults(state,orderFilters); return true;
    case 'stock': Object.assign(stockFilters, values); document.querySelector('#stock-results').innerHTML = inventoryResults(state,stockFilters); return true;
    case 'warehouse': Object.assign(selection, values); document.querySelector('#map-results').innerHTML = warehouseMap(state,selection); return true;
    case 'logistics': go('control/logistics?status='+encodeURIComponent(values.status)); return true;
    default: return false;
  }
}
function readCalc(form) {
  const data = formData(form);
  return { id: data.id, length: Number(data.length), width: Number(data.width), depth: Number(data.depth),
    excluded: Number(data.excluded), margin: Number(data.margin) };
}
function refreshCalc(form) {
  calc = readCalc(form);
  if (!form.matches(':valid')) {
    calculation = null;
    calcError = '';
    return;
  }
  try { calculation = estimate(calc); calcError = ''; }
  catch (error) { calculation = null; calcError = error.message; }
}
function announceCalcResult() {
  const status = app.querySelector('[data-calc-status]');
  const summary = calculation
    ? number(calculation.qty, 0) + ' yd³' + (calculation.cost === null ? '' : ' · ' + money(calculation.cost))
    : calcError || 'Check the project dimensions.';
  if (status.textContent !== summary) status.textContent = summary;
}

function showCalcResult(form, announce = false) {
  refreshCalc(form);
  const result = app.querySelector('.calc-result');
  const body = result.querySelector('.calc-result-body');
  const next = calculatorResult(calc.id, calculation, calcError);
  const key = JSON.stringify([calc.id, calculation, calcError]);
  if (body.dataset.result !== key) {
    const previous = new Map([...body.querySelectorAll('[data-metric]')].map(el => [el.dataset.metric, el.textContent]));
    body.innerHTML = next;
    body.dataset.result = key;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const value of body.querySelectorAll('[data-metric]')) {
        if (previous.get(value.dataset.metric) === value.textContent) continue;
        value.animate([
          { clipPath: 'inset(78% 0 0)', transform: 'translateY(.24em)' },
          { clipPath: 'inset(-12% 0 -15%)', transform: 'translateY(0)' }
        ], { duration: 340, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    }
  }
  if (announce) announceCalcResult();
  return result;
}
function updateQuote(form) {
  const values = formData(form);
  const info = forms[channel()];
  if (values.site && values.site !== info.site) {
    const site = sites.find(item => item.id === values.site);
    form.elements.address.value = site?.address ?? '';
    values.address = form.elements.address.value;
  }
  Object.assign(info, values, { distance: Number(values.distance) });
  const delivery = info.method === 'delivery';
  form.querySelector('#delivery-fields').hidden = !delivery;
  form.elements.address.required = delivery;
  form.querySelector('#cart-quote').innerHTML = cartQuote(quote(repository.read().carts[channel()],channel(),info.method,info.distance));
}
function refreshAfter(message) { render(); tell(message); }

app.addEventListener('input', event => {
  const input = event.target;
  const form = input.closest('form[data-form]');
  if (!form) return;
  if (input.name === 'query' && input.tagName === 'INPUT') filter(form);
  if (form.dataset.form === 'checkout' && input.tagName === 'INPUT') updateQuote(form);
  if (form.dataset.form === 'calc' && input.tagName === 'INPUT' && input.type !== 'radio') {
    const margin = form.elements.margin;
    const range = form.querySelector('[data-margin-range]');
    const hint = form.querySelector('#reserve-hint');
    if (input === range) margin.value = range.value;
    if (input === margin && margin.validity.valid) range.value = margin.value;
    const invalidMargin = !margin.validity.valid;
    hint.classList.toggle('warn', invalidMargin);
    hint.textContent = invalidMargin ? 'Enter an allowance from 0 to 50%.' : 'Use the slider or enter an allowance from 0 to 50%.';
    showCalcResult(form);
  }
});
app.addEventListener('change', event => {
  const input = event.target;
  const form = input.closest('form[data-form]');
  if (form?.dataset.form === 'calc' && input.name === 'id') {
    showCalcResult(form, true);
    return;
  }
  if (form?.dataset.form === 'calc') {
    announceCalcResult();
    return;
  }
  if (!form || input.tagName !== 'SELECT') return;
  if (filter(form)) return;
  if (form.dataset.form === 'checkout') updateQuote(form);
  if (form.dataset.form === 'inventory' && input.name === 'command') {
    form.querySelector('#move-to').hidden = input.value !== 'move';
    form.querySelector('#op-qty').textContent = ['adjust','count'].includes(input.value) ? 'Counted quantity' : 'Quantity';
  }
});
app.addEventListener('invalid', event => {
  if (event.target.form?.dataset.form !== 'calc') return;
  const group = event.target.closest('details');
  if (group) group.open = true;
}, true);
app.addEventListener('submit', async event => {
  const form = event.target;
  const kind = form.dataset.form;
  if (!kind) return;
  event.preventDefault();
  try {
    if (filter(form)) return;
    if (kind === 'calc') {
      const result = showCalcResult(form, true);
      result.focus({ preventScroll: true });
      result.scrollIntoView({ block: 'nearest' });
    }
    if (kind === 'add') {
      await command(state => addCart(state,channel(),form.dataset.id,Number(form.querySelector('input').value)));
      refreshAfter('Material added.');
    }
    if (kind === 'qty') {
      await command(state => setCart(state,channel(),form.dataset.id,Number(form.querySelector('input').value)));
      refreshAfter('Quantity saved.');
    }
    if (kind === 'checkout') {
      updateQuote(form);
      form.querySelector('button').disabled = true;
      const order = await command(state => checkout(state, { channel: channel(), ...forms[channel()] }));
      const receipt = order.channel === 'business' ? 'business/orders?created=1&id=' : 'success?id=';
      go(receipt+encodeURIComponent(order.id));
      tell('Demo order saved.');
    }
    if (kind === 'truck') {
      await command(state => assignTruck(state,form.dataset.id,formData(form).truck));
      refreshAfter('Truck assigned.');
    }
    if (kind === 'inventory') {
      const values = formData(form);
      await command(state => inventory(state,values.command,values.product,values.from,values.to,Number(values.qty)));
      refreshAfter('Inventory operation completed.');
    }
  } catch (error) {
    const submit = form.querySelector('button');
    if (submit) submit.disabled = false;
    tell(error.message,true);
  }
});
function exportCsv(lines, file) {
  const values = [['Demo data · WEST DIGITAL concept'],['SKU','Product','Unit','Quantity','Price USD','Amount USD'],
    ...lines.map(line => [line.id,productById(line.id).name,productById(line.id).unit,line.qty,line.price,line.qty * line.price])];
  const csv = '\ufeff' + values.map(row => row.map(value => '"' + String(value).replaceAll('"','""') + '"').join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const anchor = Object.assign(document.createElement('a'), { href: url, download: file });
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const actions = {
  'clear-catalog'() {
    Object.assign(catalogFilters, initialCatalogFilters);
    if (route.params.has('category')) go('catalog');
    else render();
    if (!route.params.has('category')) app.querySelector('[data-action="clear-catalog"]').focus({ preventScroll: true });
  },
  async remove(target) { await command(state => setCart(state,channel(),target.dataset.id,0)); refreshAfter('Item removed.'); },
  async 'calc-add'() {
    if (!calculation || calculation.cost === null) return;
    await command(state => addCart(state,'commerce',calc.id,calculation.qty));
    go('cart'); tell('Estimate added to cart.');
  },
  async advance(target) {
    await command(state => advance(state,target.dataset.id,target.dataset.step)); refreshAfter('Order status updated.');
  },
  cancel(target) {
    ask('Cancel this order?', 'Reservation will be released. On-hand inventory stays the same.', async () => {
      await command(state => advance(state,target.dataset.id,'cancel')); refreshAfter('Order canceled and reservation released.');
    });
  },
  reset() {
    ask('Reset this demo?', 'Local orders, carts and inventory movements will be replaced with sample data.', async () => {
      if (navigator.locks) await navigator.locks.request(storageKey, () => repository.reset());
      else repository.reset();
      Object.assign(forms.commerce,freshCheckout());
      Object.assign(forms.business,freshCheckout());
      go('control'); refreshAfter('Sample data restored.');
    });
  },
  cell(target) {
    selection.cell = target.dataset.id;
    const state = repository.read();
    document.querySelector('#map-results').innerHTML = warehouseMap(state,selection);
    document.querySelector('#cell-detail').innerHTML = warehouseCell(state,selection);
    document.querySelector(`.iso-cell[data-id="${selection.cell}"]`).focus();
  },
  async purchase(target) {
    await command(state => purchase(state,target.dataset.id,Number(target.dataset.qty)));
    refreshAfter('Demo purchase created.');
  },
  async 'receive-purchase'(target) {
    await command(state => receivePurchase(state,target.dataset.id));
    refreshAfter('Purchase received and inventory updated.');
  },
  async repeat(target) {
    await command(state => {
      const order = state.orders.find(item => item.id === target.dataset.id);
      if (!order) throw new Error('Order not found.');
      repeatOrder(state,'business',order);
      Object.assign(forms.business,{site:order.site,address:order.address});
    });
    go('business/cart'); tell('Order added to purchase draft.');
  },
  'csv-order'(target) {
    const order = repository.read().orders.find(item => item.id === target.dataset.id);
    if (order) exportCsv(order.lines,'Specification '+order.id+'.csv');
  },
  'csv-cart'() {
    const lines = repository.read().carts.business.map(line => ({...line,price:priceFor(line.id,'business')}));
    if (lines.length) exportCsv(lines,'Demo specification.csv');
  }
};
app.addEventListener('click', async event => {
  const target = event.target.closest('button[data-action]');
  if (!target) return;
  try { await actions[target.dataset.action]?.(target); }
  catch (error) { tell(error.message,true); }
});
document.querySelector('.skip').addEventListener('click', event => { event.preventDefault(); document.querySelector('#content')?.focus(); });
addEventListener('hashchange', () => render(true));
addEventListener('storage', event => { if (event.key === storageKey || event.key === null) render(); });
if (!location.hash) history.replaceState(null,'','#/');
render(true);
