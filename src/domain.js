import { cells, fleet, localDate, productById, products, sites, zoneCapacity, zones } from './data.js';

export const states = {
  new: 'New', reserved: 'Reserved', picking: 'Order preparation', ready: 'Ready for dispatch',
  transit: 'In transit', complete: 'Completed', cancelled: 'Canceled'
}         ;
                                         
                                              
                                           
                                               
                                               
                     
                                                                                               
                                                                                               
                                                                           
                                           
  
                                                                          
                                                                                           
                     
                                                                       
                                                                               
  
                          
                                                                                 
                                 
  

const now = () => new Date().toISOString();
const holding = (status        ) => ['reserved', 'picking', 'ready'].includes(status);
const assert = (valid         , message        ) => { if (!valid) throw new Error(message); };
const isQty = (qty        ) => Number.isSafeInteger(qty) && qty > 0 && qty <= 1_000_000;
const normalLines = (lines        ) => {
  const groups = new Map                ();
  for (const { id, qty } of lines) {
    productById(id);
    assert(isQty(qty), 'Enter a positive whole quantity.');
    groups.set(id, (groups.get(id) ?? 0) + qty);
  }
  return [...groups].map(([id, qty]) => {
    assert(isQty(qty), 'Quantity exceeds the demo limit.');
    return { id, qty };
  });
};

export function positionStock(state       , id        , cell        ) {
  const physical = state.positions.find(pos => pos.id === id && pos.cell === cell)?.qty ?? 0;
  const reserved = state.orders.filter(order => holding(order.status))
    .flatMap(order => order.allocations).filter(pos => pos.id === id && pos.cell === cell)
    .reduce((sum, pos) => sum + pos.qty, 0);
  return { physical, reserved, available: physical - reserved };
}
export function stock(state       , id        ) {
  return cells.map(cell => positionStock(state, id, cell)).reduce((acc, item) => ({
    physical: acc.physical + item.physical, reserved: acc.reserved + item.reserved,
    available: acc.available + item.available
  }), { physical: 0, reserved: 0, available: 0 });
}
export function priceFor(id        , channel         ) {
  return Math.round(productById(id).price * (channel === 'business' ? 0.94 : 1) * 100) / 100;
}
export function quote(lines        , channel         , method        , miles        ) {
  const cost = Math.round(lines.reduce((sum, line) => sum + line.qty * priceFor(line.id, channel), 0) * 100) / 100;
  const lb = Math.round(lines.reduce((sum, line) => sum + line.qty * productById(line.id).lb, 0) * 10) / 10;
  const freight = method === 'delivery' && lines.length ? Math.round(75 + Math.max(0, miles || 0) * 3 + lb / 2000 * 8) : 0;
  return { cost, lb, freight, total: cost + freight };
}
function record(order       , label        , at = now()) { order.history.push({ label, at }); }

export function setCart(state       , channel         , id        , qty        ) {
  productById(id);
  assert(qty === 0 || isQty(qty), 'Enter a positive whole quantity.');
  assert(qty <= stock(state, id).available, 'Quantity exceeds available demo stock.');
  const cart = state.carts[channel].filter(item => item.id !== id);
  state.carts[channel] = qty ? [...cart, { id, qty }] : cart;
}
export function addCart(state       , channel         , id        , qty        ) {
  assert(isQty(qty), 'Enter a positive whole quantity.');
  setCart(state, channel, id, (state.carts[channel].find(item => item.id === id)?.qty ?? 0) + qty);
}
export function repeatOrder(state       , channel         , order       ) {
  const combined = normalLines([...state.carts[channel], ...order.lines]);
  combined.forEach(line => assert(line.qty <= stock(state, line.id).available, 'Not enough stock to repeat the order.'));
  state.carts[channel] = combined;
}
export function createOrder(state       , input            , created = now(), seed = false) {
  const lines = normalLines(input.lines);
  assert(lines.length && (input.method === 'delivery' || input.method === 'pickup'), 'Check items and fulfillment method.');
  const parsedDate = new Date(input.date + 'T00:00:00.000Z');
  assert(/^\d{4}-\d{2}-\d{2}$/.test(input.date) && Number.isFinite(+parsedDate) &&
    parsedDate.toISOString().slice(0, 10) === input.date && (seed || input.date >= localDate()),
  'Choose a valid date on or after today.');
  assert(input.method !== 'delivery' || (input.address.trim().length >= 5 && Number.isFinite(input.distance) && input.distance >= 0 && input.distance <= 150), 'Enter a delivery address and distance from 0 to 150 mi (demo range).');
  assert(!input.site || sites.some(site => site.id === input.site), 'Choose a valid project.');
  for (const line of lines) assert(line.qty <= stock(state, line.id).available, 'Insufficient stock: ' + productById(line.id).name);
  const { cost, lb, freight } = quote(lines, input.channel, input.method, input.distance);
  const id = 'AM-' + ++state.sequence;
  const order        = { id, created, date: input.date, address: input.method === 'pickup' ? '10966 US Hwy 87 S, Adkins, TX 78101' : input.address.trim(),
    method: input.method, distance: input.method === 'pickup' ? 0 : input.distance, channel: input.channel, site: input.site,
    lines: lines.map(line => ({ ...line, price: priceFor(line.id, input.channel) })), cost, lb, freight,
    status: 'new', truck: '', allocations: [], history: [] };
  record(order, 'Order submitted', created);
  state.orders.unshift(order);
  return order;
}
export function checkout(state       , input                           ) {
  const order = createOrder(state, { ...input, lines: state.carts[input.channel] });
  state.carts[input.channel] = [];
  return order;
}
function reserve(state       , order       ) {
  const allocations             = [];
  for (const line of order.lines) {
    let remaining = line.qty;
    for (const cell of cells) {
      const qty = Math.min(remaining, positionStock(state, line.id, cell).available);
      if (qty > 0) allocations.push({ id: line.id, cell, qty });
      remaining -= qty;
    }
    assert(!remaining, 'Insufficient available stock: ' + productById(line.id).name);
  }
  order.allocations = allocations;
  for (const line of allocations) state.movements.unshift({ ...line, at: now(), reason: 'Reserved', order: order.id });
}
function changePosition(state       , id        , cell        , qty        , reason        , order         ) {
  const position = state.positions.find(pos => pos.id === id && pos.cell === cell);
  if (position) position.qty += qty;
  else state.positions.push({ id, cell, qty });
  if (qty || reason === 'Count') state.movements.unshift({ id, cell, qty, at: now(), reason, order });
}
export function inventory(state       , command        , id        , from        , to        , qty        ) {
  productById(id);
  assert(cells.includes(from) && (command !== 'move' || (cells.includes(to) && to !== from)), 'Check the inventory bins.');
  assert(isQty(qty) || (qty === 0 && ['adjust', 'count'].includes(command)), 'Enter a whole quantity.');
  const current = positionStock(state, id, from);
  switch (command) {
    case 'receive': changePosition(state, id, from, qty, 'Receive'); break;
    case 'move':
      assert(qty <= current.available, 'Only unreserved stock can be transferred.');
      changePosition(state, id, from, -qty, 'Transfer to ' + to);
      changePosition(state, id, to, qty, 'Transfer from ' + from);
      break;
    case 'adjust': case 'count':
      assert(qty >= current.reserved, 'On-hand quantity cannot be below reserved stock.');
      changePosition(state, id, from, qty - current.physical, command === 'count' ? 'Count' : 'Adjust');
      break;
    default: throw new Error('Unknown operation.');
  }
}
function findOrder(state       , id        )        {
  const found = state.orders.find(order => order.id === id);
  if (!found) throw new Error('Order not found.');
  return found;
}
export function truckBusy(state       , truckId        , date        , exclude         ) {
  return state.orders.some(order => order.id !== exclude && order.truck === truckId &&
    (order.status === 'transit' || (order.date === date && order.status === 'ready')));
}
export function assignTruck(state       , id        , truckId        ) {
  const order = findOrder(state, id);
  const truck = fleet.find(item => item.id === truckId);
  assert(order.method === 'delivery' && order.status === 'ready', 'Truck assignment requires a ready delivery.');
  if (!truck) throw new Error('Choose a truck.');
  const materials = order.lines.map(line => ({ ...line, product: productById(line.id) }));
  const flatbed = materials.every(line => line.product.load === 'flatbed');
  const bulk = materials.every(line => line.product.load !== 'flatbed');
  assert((flatbed && truck.kind === 'flatbed') || (bulk && truck.kind === 'dump'),
    'Choose a flatbed for palletized goods or a dump truck for bulk material. Split mixed loads.');
  if (flatbed) {
    assert(order.lb <= truck.capacity, 'Load exceeds truck capacity.');
  } else {
    const rock = materials.filter(line => line.product.load === 'rock').reduce((sum, line) => sum + line.qty, 0);
    const light = materials.filter(line => line.product.load === 'light').reduce((sum, line) => sum + line.qty, 0);
    assert(rock / truck.rock + light / truck.light <= 1, 'Load exceeds truck capacity.');
  }
  assert(!truckBusy(state, truckId, order.date, order.id), 'Truck is already assigned or in transit.');
  if (order.truck !== truckId) {
    order.truck = truckId;
    record(order, 'Truck assigned ' + truck.name);
  }
}
export function advance(state       , id        , action        ) {
  const order = findOrder(state, id);
  const expected                         = { reserve: 'new', picking: 'reserved', ready: 'picking', ship: 'ready', complete: 'transit' };
  const next                         = { reserve: 'reserved', picking: 'picking', ready: 'ready', ship: 'transit', complete: 'complete' };
  if (action === 'cancel') {
    assert(['new', 'reserved', 'picking', 'ready'].includes(order.status), 'Cancellation is available before dispatch.');
    for (const line of order.allocations) state.movements.unshift({ ...line, qty: -line.qty, at: now(), reason: 'Reservation released', order: order.id });
    order.status = 'cancelled'; order.truck = '';
    record(order, states.cancelled);
    return order;
  }
  assert(expected[action] === order.status, 'Action unavailable for current status.');
  if (action === 'reserve') reserve(state, order);
  if (action === 'ship') {
    if (order.method === 'delivery') {
      assert(order.truck, 'Assign a truck before dispatch.');
      assert(!truckBusy(state, order.truck, order.date, order.id), 'Assigned truck is busy.');
    }
    for (const line of order.allocations) {
      assert(positionStock(state, line.id, line.cell).physical >= line.qty, 'Check on-hand inventory.');
    }
    for (const line of order.allocations) changePosition(state, line.id, line.cell, -line.qty, 'Dispatch', order.id);
  }
  order.status = action === 'ship' && order.method === 'pickup' ? 'complete' : next[action];
  record(order, states[order.status]);
  return order;
}
export function purchase(state       , id        , qty        ) {
  const product = productById(id);
  assert(isQty(qty), 'Enter a whole purchase quantity.');
  state.purchases.unshift({ id: 'PO-' + ++state.sequence, item: id, qty, cell: product.cell, received: false });
}
export function receivePurchase(state       , id        ) {
  const entry = state.purchases.find(item => item.id === id);
  if (!entry || entry.received) throw new Error('Purchase already received or not found.');
  inventory(state, 'receive', entry.item, entry.cell, '', entry.qty);
  entry.received = true;
}

                                                                                                               
export function estimate(input          ) {
  const { length, width, depth, excluded, margin, id } = input;
  assert([length, width, depth, excluded, margin].every(Number.isFinite) &&
    length > 0 && width > 0 && depth > 0 && excluded >= 0 && excluded < length * width &&
    margin >= 0 && margin <= 50, 'Check dimensions, excluded area and allowance from 0 to 50%.');
  const product = productById(id);
  assert(product.unit === 'yd³', 'Select a bulk material.');
  const volume = (length * width - excluded) * (depth / 12) / 27;
  const rawQty = volume * (1 + margin / 100);
  const qty = Math.ceil(rawQty - Number.EPSILON * rawQty * 4);
  assert(isQty(qty), 'Estimate exceeds the demo limit.');
  return { qty, volume, materialVolume: rawQty, lb: qty * product.lb, cost: qty * product.price };
}

export function metrics(state       ) {
  const start = localDate(-29);
  const orders = state.orders.filter(order => order.created.slice(0, 10) >= start && order.status !== 'cancelled');
  const active = state.orders.filter(order => !['cancelled', 'complete'].includes(order.status));
  const shipped = orders.filter(order => ['transit', 'complete'].includes(order.status));
  const balances = products.map(product => ({ product, ...stock(state, product.id) }));
  const inventoryValue = balances.reduce((sum, item) => sum + item.physical * item.product.cost, 0);
  const shippedCost = shipped.flatMap(order => order.lines).reduce((sum, line) => sum + line.qty * productById(line.id).cost, 0);
  const low = balances.filter(item => item.available < item.product.min);
  const stagnant = balances.filter(item => item.physical > 0 && !shipped.some(order => order.lines.some(line => line.id === item.product.id)));
  const capacity = zones.reduce((sum, zone) => sum + zoneCapacity(zone), 0);
  const physicalLb = balances.reduce((sum, item) => sum + item.physical * item.product.lb, 0);
  return { orders, active, shipped, balances, low, stagnant, inventoryValue,
    orderValue: orders.reduce((sum, order) => sum + order.cost, 0),
    revenue: shipped.reduce((sum, order) => sum + order.cost + order.freight, 0),
    turnover: inventoryValue ? shippedCost / inventoryValue : 0, load: physicalLb / capacity,
    deliveries: active.filter(order => order.method === 'delivery' && order.status === 'transit').length };
}

export function seed()        {
  const state        = { version: 1, sequence: 1040, positions: products.map(product => ({ id: product.id, cell: product.cell, qty: product.initial })),
    orders: [], movements: [], purchases: [], carts: { commerce: [], business: [] } };
  const samples = [
    { delta: -24, item: 'CEM-01', qty: 100, phase: 'complete' },
    { delta: -19, item: 'GRV-075', qty: 7, phase: 'complete' },
    { delta: -16, item: 'BASE-075', qty: 9, phase: 'complete' },
    { delta: -12, item: 'GRV-075', qty: 5, phase: 'complete' },
    { delta: -8, item: 'CEM-01', qty: 110, phase: 'complete' },
    { delta: -3, item: 'BASE-075', qty: 5, phase: 'transit' },
    { delta: -2, item: 'GRV-075', qty: 9, phase: 'ready' },
    { delta: -1, item: 'CEM-01', qty: 80, phase: 'picking' },
    { delta: 0, item: 'BASE-075', qty: 6, phase: 'reserved' },
    { delta: 0, item: 'SOIL-TOP', qty: 10, phase: 'new' }
  ];
  samples.forEach((entry, index) => {
    const site = sites[index % sites.length];
    const day = localDate(entry.delta);
    const order = createOrder(state, { channel: 'business', lines: [{ id: entry.item, qty: entry.qty }], method: 'delivery',
      date: localDate(entry.delta + 2), address: site.address, distance: 18 + index * 2, site: site.id }, day + 'T09:00:00.000Z', true);
    for (const action of ['reserve', 'picking', 'ready', 'ship', 'complete']) {
      if (order.status === entry.phase) break;
      if (action === 'ship') assignTruck(state, order.id, productById(entry.item).load === 'flatbed' ? 'T-04' : entry.qty > 6 ? 'T-02' : 'T-01');
      advance(state, order.id, action);
    }
    order.history.forEach((event, step) => { event.at = day + `T${String(9 + step).padStart(2, '0')}:00:00.000Z`; });
    state.movements.filter(event => event.order === order.id).forEach(event => { event.at = day + 'T10:00:00.000Z'; });
  });
  return state;
}
