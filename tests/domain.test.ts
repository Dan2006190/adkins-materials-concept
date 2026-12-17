import assert from 'node:assert/strict';
import test from 'node:test';
import { localDate } from '../src/data.ts';
import { addCart, advance, assignTruck, checkout, createOrder, estimate, inventory, metrics, positionStock, purchase, receivePurchase, seed, stock, type State } from '../src/domain.ts';
import { localRepository, mutate } from '../src/store.ts';

function order(state: State, id = 'GRV-075', qty = 4, date = localDate(4)) {
  return createOrder(state,{ channel:'commerce', lines:[{id,qty}], method:'delivery', distance:18,
    date,address:'San Antonio, TX demo site',site:'' });
}
function prepare(state: State, id: string) {
  for (const action of ['reserve','picking','ready']) advance(state,id,action);
}

test('End-to-end order reserves a bin, dispatches exactly once and updates metrics', () => {
  const state = seed();
  const id = 'GRV-075';
  const start = stock(state,id);
  const old = metrics(state);
  addCart(state,'commerce',id,4);
  const next = checkout(state,{channel:'commerce',method:'delivery',address:'San Antonio, TX demo site',
    distance:12,date:localDate(5),site:''});
  assert.equal(state.carts.commerce.length,0);
  assert.equal(state.orders[0].id,next.id);
  prepare(state,next.id);
  assert.deepEqual(next.allocations,[{id,cell:'B-02',qty:4}]);
  assert.equal(positionStock(state,id,'B-02').reserved,start.reserved+4);
  assert.equal(stock(state,id).physical,start.physical);
  assert.throws(()=>advance(state,next.id,'ship'),/Assign a truck/);
  assignTruck(state,next.id,'T-02');
  advance(state,next.id,'ship');
  assert.equal(next.status,'transit');
  assert.equal(stock(state,id).physical,start.physical-4);
  assert.equal(stock(state,id).reserved,start.reserved);
  assert.throws(()=>advance(state,next.id,'ship'),/unavailable/);
  assert.equal(stock(state,id).physical,start.physical-4);
  assert.equal(metrics(state).revenue,old.revenue+next.cost+next.freight);
  advance(state,next.id,'complete');
  assert.equal(next.status,'complete');
});
test('Cancellation releases reservation and truck', () => {
  const state = seed();
  const start = stock(state,'GRV-075');
  const next = order(state);
  prepare(state,next.id);
  assignTruck(state,next.id,'T-02');
  advance(state,next.id,'cancel');
  assert.equal(next.status,'cancelled');
  assert.equal(next.truck,'');
  assert.deepEqual(stock(state,'GRV-075'),start);
  assert.throws(()=>advance(state,next.id,'cancel'),/Cancellation/);
});
test('Late stock shortage prevents reservation', () => {
  const state = seed();
  const qty = stock(state,'MUL-CED').available;
  const next = order(state,'MUL-CED',qty);
  advance(state,order(state,'MUL-CED',qty).id,'reserve');
  assert.throws(()=>advance(state,next.id,'reserve'),/Insufficient/);
  assert.equal(next.status,'new');
  assert.equal(next.allocations.length,0);
  assert.equal(stock(state,'MUL-CED').available,0);
});
test('Truck capacity, cargo type and double booking are enforced', () => {
  const state = seed();
  const big = order(state,'GRV-075',11);
  prepare(state,big.id);
  assert.throws(()=>assignTruck(state,big.id,'T-01'),/capacity/);
  assert.throws(()=>assignTruck(state,big.id,'T-04'),/flatbed/);
  assignTruck(state,big.id,'T-03');
  const next = order(state,'GRV-075',10);
  prepare(state,next.id);
  assert.throws(()=>assignTruck(state,next.id,'T-03'),/already assigned/);
});
test('Rock and light bulk loads apply different truck capacities', () => {
  const state = seed();
  const sand = order(state,'SAND-MAS',12,localDate(6));
  prepare(state,sand.id);
  assignTruck(state,sand.id,'T-02');
  const rock = order(state,'GRV-075',12,localDate(7));
  prepare(state,rock.id);
  assert.throws(()=>assignTruck(state,rock.id,'T-02'),/capacity/);
  assignTruck(state,rock.id,'T-03');
  const cement = order(state,'CEM-01',40,localDate(8));
  prepare(state,cement.id);
  assignTruck(state,cement.id,'T-04');
});
test('Inventory movement and receipt preserve reservations', () => {
  const state = seed();
  const qty = stock(state,'GRV-075').physical;
  inventory(state,'receive','GRV-075','B-02','',20);
  inventory(state,'move','GRV-075','B-02','C-03',20);
  assert.equal(positionStock(state,'GRV-075','C-03').physical,20);
  assert.equal(stock(state,'GRV-075').physical,qty+20);
  assert.throws(()=>inventory(state,'count','GRV-075','B-02','',0),/below reserved/);
  inventory(state,'count','GRV-075','C-03','',12);
  assert.equal(positionStock(state,'GRV-075','C-03').physical,12);
  purchase(state,'MUL-CED',30);
  const purchaseId = state.purchases[0].id;
  receivePurchase(state,purchaseId);
  assert.throws(()=>receivePurchase(state,purchaseId),/already received/);
});
test('Bulk calculator uses US cubic yards and rounds correctly', () => {
  const input = { id:'GRV-075',length:20,width:12,depth:3,excluded:0,margin:10 };
  const result = estimate(input);
  assert.equal(result.qty,3);
  assert.equal(result.cost,3*62);
  assert.equal(result.lb,3*2500);
  assert.equal(estimate({...input,length:9,width:12,depth:3,margin:0}).qty,1);
  assert.equal(estimate({...input,length:9,width:12,depth:3,excluded:36,margin:0}).qty,1);
  assert.throws(()=>estimate({...input,excluded:241}),/Check dimensions/);
  assert.throws(()=>estimate({...input,id:'CEM-01'}),/bulk material/);
});
test('Local persistence, rollback and reset', () => {
  const storage = new Map<string,string>();
  const adapter: Storage = {
    get length() { return storage.size; }, clear:()=>storage.clear(),
    key:index=>[...storage.keys()][index]??null, getItem:key=>storage.get(key)??null,
    setItem:(key,val)=>void storage.set(key,val),removeItem:key=>void storage.delete(key)
  };
  const original = localRepository(adapter);
  const id = mutate(original,state=>order(state).id);
  assert.equal(localRepository(adapter).read().orders[0].id,id);
  assert.throws(()=>mutate(original,state=>{ state.orders.splice(0,1); throw new Error('test'); }),/test/);
  assert.equal(original.read().orders[0].id,id);
  original.reset();
  assert.notEqual(original.read().orders[0].id,id);
});
