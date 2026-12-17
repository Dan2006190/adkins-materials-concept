                          
                                                                                        
                                                                         
                                     
 

// Illustrative prices, weights, costs and inventory, not company records.
export const products            = [
  { id: 'CEM-01', name: 'Alamo Portland Cement', category: 'Cement & supplies', unit: 'bag', price: 18, cost: 13, lb: 94, min: 35, cell: 'A-01', initial: 640, detail: 'Portland cement for concrete and mortar', load: 'flatbed' },
  { id: 'BASE-075', name: '3/4 in. to Dust Road Base', category: 'Base', unit: 'yd³', price: 48, cost: 32, lb: 2600, min: 12, cell: 'B-01', initial: 105, detail: 'Compacting base for roads and driveways', load: 'rock' },
  { id: 'GRV-075', name: '3/4 in. Washed Limestone', category: 'Gravel', unit: 'yd³', price: 62, cost: 43, lb: 2500, min: 10, cell: 'B-02', initial: 86, detail: 'Crushed stone for landscape and drainage', load: 'rock' },
  { id: 'MUL-CED', name: 'Cedar Mulch', category: 'Mulch', unit: 'yd³', price: 42, cost: 28, lb: 800, min: 12, cell: 'A-02', initial: 8, detail: 'Natural cedar mulch for landscape beds', load: 'light' },
  { id: 'SOIL-TOP', name: 'Topsoil', category: 'Soils & mixes', unit: 'yd³', price: 36, cost: 24, lb: 1900, min: 15, cell: 'C-01', initial: 75, detail: 'Bulk soil for grading and landscaping', load: 'light' },
  { id: 'PAV-24', name: '24 × 24 in. Mountain Slate', category: 'Stone & pavers', unit: 'piece', price: 24, cost: 16, lb: 55, min: 20, cell: 'C-02', initial: 240, detail: 'Natural stone for outdoor patios and paths', load: 'flatbed' },
  { id: 'SAND-MAS', name: 'Masonry Sand', category: 'Sand', unit: 'yd³', price: 49, cost: 35, lb: 2600, min: 10, cell: 'A-03', initial: 78, detail: 'Bulk sand for pavers and masonry work', load: 'light' },
  { id: 'GRAN-050', name: '1/2 in. Decomposed Granite', category: 'Granite', unit: 'yd³', price: 75, cost: 52, lb: 2600, min: 8, cell: 'B-03', initial: 42, detail: 'Natural aggregate for paths and hardscape', load: 'rock' },
  { id: 'RIV-TX', name: 'Texas Blend River Rock', category: 'River rock', unit: 'yd³', price: 85, cost: 58, lb: 2500, min: 8, cell: 'B-03', initial: 34, detail: 'Rounded stone for landscape accents', load: 'rock' },
  { id: 'SOIL-GAR', name: 'Garden Mix', category: 'Soils & mixes', unit: 'yd³', price: 54, cost: 38, lb: 1500, min: 10, cell: 'C-01', initial: 36, detail: 'Landscape soil mix for planting beds', load: 'light' },
  { id: 'MUL-HWD', name: 'Hardwood Mulch', category: 'Mulch', unit: 'yd³', price: 36, cost: 24, lb: 750, min: 10, cell: 'A-02', initial: 30, detail: 'Bulk organic mulch for landscape beds', load: 'light' },
  { id: 'GRV-PEA', name: '3/8 in. Pea Gravel', category: 'Gravel', unit: 'yd³', price: 65, cost: 45, lb: 2500, min: 10, cell: 'B-02', initial: 40, detail: 'Small rounded gravel for paths and drainage', load: 'rock' },
  { id: 'ROCK-BCH', name: 'Beach Pebbles', category: 'Pebbles & cobble', unit: 'yd³', price: 175, cost: 120, lb: 2500, min: 5, cell: 'B-03', initial: 18, detail: 'Decorative rounded landscape stone', load: 'rock' },
  { id: 'REBAR-20', name: 'Rebar (20 ft pieces)', category: 'Cement & supplies', unit: 'piece', price: 19, cost: 12, lb: 14, min: 30, cell: 'C-03', initial: 150, detail: 'Reinforcement for concrete construction', load: 'flatbed' },
];

export const zones = [
  { id: 'A', name: 'Cement, mulch & sand', cells: ['A-01', 'A-02', 'A-03'], capacitiesLb: [65000, 42000, 240000] },
  { id: 'B', name: 'Bulk rock & aggregates', cells: ['B-01', 'B-02', 'B-03'], capacitiesLb: [300000, 350000, 300000] },
  { id: 'C', name: 'Soil, stone & supplies', cells: ['C-01', 'C-02', 'C-03'], capacitiesLb: [250000, 20000, 10000] }
];
export const cells = zones.flatMap(zone => zone.cells);
export const zoneCapacity = (zone                        ) => zone.capacitiesLb.reduce((sum, lb) => sum + lb, 0);
// Published truck types and nominal capacities; simulated availability.
export const fleet = [
  { id: 'T-01', name: 'Bobtail dump truck', capacity: 6, rock: 6, light: 6, kind: 'dump', label: '6 yd³' },
  { id: 'T-02', name: 'Tandem dump truck', capacity: 12, rock: 10, light: 12, kind: 'dump', label: '10–12 yd³' },
  { id: 'T-03', name: 'Tri-axle dump truck', capacity: 15, rock: 12, light: 15, kind: 'dump', label: '12–15 yd³' },
  { id: 'T-04', name: 'Flatbed + forklift', capacity: 24000, rock: 0, light: 0, kind: 'flatbed', label: '12 US tons' }
];

export const sites = [
  { id: 'object-1', name: 'San Antonio landscape project', address: 'San Antonio, TX (demo site)', stage: 'Driveway & landscape base' },
  { id: 'object-2', name: 'Schertz commercial site', address: 'Schertz, TX (demo site)', stage: 'Drainage & hardscape' },
  { id: 'object-3', name: 'New Braunfels residential site', address: 'New Braunfels, TX (demo site)', stage: 'Soil & garden beds' }
];
export function productById(id        )          {
  const product = products.find(item => item.id === id);
  if (!product) throw new Error('Product not found.');
  return product;
}
export function localDate(offset = 0)         {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
}

