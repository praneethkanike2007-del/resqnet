/**
 * ResQNet AI - Synthetic Demonstration Data
 *
 * ⚠️ SIMULATED DATA - For hackathon demonstration purposes only
 * This data is artificially generated and does not represent real emergencies,
 * inventory, vehicles, or personnel.
 */

import {
  Emergency,
  InventoryItem,
  Vehicle,
  Delivery,
  DashboardMetrics,
  SeverityDistribution,
  ZoneActivity,
  TimeSeriesData,
  EmergencySeverity,
  EmergencyStatus,
  VehicleStatus,
  DeliveryStatus,
  SupplyCategory,
  SwarmAgentNode,
  CoordinationLog,
} from '@/types';

// ============================================================================
// EMERGENCIES
// ============================================================================

const severityLabels: Record<EmergencySeverity, string> = {
  critical: 'Critical',
  serious: 'Serious',
  warning: 'Warning',
  info: 'Info',
};

const statusLabels: Record<EmergencyStatus, string> = {
  pending: 'Pending',
  dispatched: 'Dispatched',
  'in-progress': 'In Progress',
  resolved: 'Resolved',
  cancelled: 'Cancelled',
};

export const demoEmergencies: Emergency[] = [
  {
    id: 'EMR-2024-001',
    title: 'Multi-vehicle collision on Highway 101',
    description: 'Major pileup involving 6 vehicles with multiple trapped victims. Structural damage to overpass. Requires heavy rescue equipment and medical triage.',
    severity: 'critical',
    status: 'in-progress',
    location: {
      lat: 37.7749,
      lng: -122.4194,
      address: 'US-101 & Cesar Chavez St, San Francisco, CA 94103',
      zone: 'Zone Alpha - Downtown',
    },
    reportedAt: new Date('2024-01-15T14:23:00'),
    dispatchedAt: new Date('2024-01-15T14:28:00'),
    assignedVehicleId: 'VEH-003',
    requiredSupplies: [
      { category: 'medical', item: 'Trauma kits', quantity: 12, unit: 'kits', priority: 'high' },
      { category: 'medical', item: 'IV fluids (1L)', quantity: 24, unit: 'bags', priority: 'high' },
      { category: 'equipment', item: 'Jaws of life', quantity: 2, unit: 'units', priority: 'high' },
      { category: 'medical', item: 'Cervical collars', quantity: 20, unit: 'units', priority: 'high' },
      { category: 'medical', item: 'Tourniquets', quantity: 30, unit: 'units', priority: 'high' },
    ],
    affectedPopulation: 18,
    contactInfo: {
      name: 'Dispatcher Maria Santos',
      phone: '+1-415-555-0147',
      organization: 'SF Fire Dept - Station 8',
    },
  },
  {
    id: 'EMR-2024-002',
    title: 'Apartment complex fire - 12 story building',
    description: 'Structure fire on floors 8-10 with evacuation in progress. Smoke inhalation cases reported. Ladder trucks and aerial support needed.',
    severity: 'critical',
    status: 'dispatched',
    location: {
      lat: 37.7849,
      lng: -122.4094,
      address: '450 Mission St, San Francisco, CA 94105',
      zone: 'Zone Alpha - Downtown',
    },
    reportedAt: new Date('2024-01-15T15:45:00'),
    dispatchedAt: new Date('2024-01-15T15:50:00'),
    assignedVehicleId: 'VEH-007',
    requiredSupplies: [
      { category: 'medical', item: 'Oxygen masks', quantity: 50, unit: 'units', priority: 'high' },
      { category: 'medical', item: 'Burn dressings', quantity: 40, unit: 'kits', priority: 'high' },
      { category: 'equipment', item: 'SCBA tanks', quantity: 20, unit: 'units', priority: 'high' },
      { category: 'shelter', item: 'Emergency blankets', quantity: 100, unit: 'units', priority: 'medium' },
      { category: 'water', item: 'Bottled water (500ml)', quantity: 200, unit: 'bottles', priority: 'medium' },
    ],
    affectedPopulation: 120,
    contactInfo: {
      name: 'Captain James Chen',
      phone: '+1-415-555-0234',
      organization: 'SF Fire Dept - Station 13',
    },
  },
  {
    id: 'EMR-2024-003',
    title: 'Chemical spill at industrial facility',
    description: 'Tanker truck rupture releasing ~2,000 gallons of hydrochloric acid. Evacuation radius 500m. Hazmat team deployed.',
    severity: 'serious',
    status: 'pending',
    location: {
      lat: 37.7349,
      lng: -122.3894,
      address: 'Pier 94, San Francisco, CA 94124',
      zone: 'Zone Bravo - Industrial',
    },
    reportedAt: new Date('2024-01-15T16:12:00'),
    requiredSupplies: [
      { category: 'equipment', item: 'Chemical suits (Level A)', quantity: 10, unit: 'suits', priority: 'high' },
      { category: 'equipment', item: 'Neutralization agent (sodium bicarbonate)', quantity: 500, unit: 'kg', priority: 'high' },
      { category: 'medical', item: 'Eye wash stations', quantity: 6, unit: 'units', priority: 'high' },
      { category: 'medical', item: 'Atropine auto-injectors', quantity: 20, unit: 'units', priority: 'medium' },
      { category: 'communication', item: 'Portable decon showers', quantity: 3, unit: 'units', priority: 'high' },
    ],
    affectedPopulation: 45,
    contactInfo: {
      name: 'Hazmat Officer Rodriguez',
      phone: '+1-415-555-0389',
      organization: 'SF Hazmat Unit',
    },
  },
  {
    id: 'EMR-2024-004',
    title: 'Flash flood - residential district',
    description: 'Rapid flooding from storm surge affecting 3-block radius. Multiple vehicles stranded. Swift water rescue teams needed.',
    severity: 'serious',
    status: 'dispatched',
    location: {
      lat: 37.7549,
      lng: -122.4394,
      address: 'Great Highway & Lincoln Way, San Francisco, CA 94121',
      zone: 'Zone Charlie - Western',
    },
    reportedAt: new Date('2024-01-15T16:30:00'),
    dispatchedAt: new Date('2024-01-15T16:35:00'),
    assignedVehicleId: 'VEH-012',
    requiredSupplies: [
      { category: 'equipment', item: 'Inflatable rescue boats', quantity: 4, unit: 'units', priority: 'high' },
      { category: 'equipment', item: 'Life jackets (Type V)', quantity: 30, unit: 'units', priority: 'high' },
      { category: 'medical', item: 'Hypothermia kits', quantity: 15, unit: 'kits', priority: 'high' },
      { category: 'shelter', item: 'Pop-up shelters', quantity: 8, unit: 'units', priority: 'medium' },
      { category: 'food', item: 'MRE meals', quantity: 50, unit: 'meals', priority: 'medium' },
    ],
    affectedPopulation: 65,
    contactInfo: {
      name: 'Lt. Amanda Foster',
      phone: '+1-415-555-0456',
      organization: 'SF Water Rescue',
    },
  },
  {
    id: 'EMR-2024-005',
    title: 'Gas main explosion - commercial district',
    description: 'Underground gas line rupture causing building collapse. 2 structures compromised. Search and rescue operations ongoing.',
    severity: 'critical',
    status: 'in-progress',
    location: {
      lat: 37.7949,
      lng: -122.3994,
      address: 'Market St & 5th St, San Francisco, CA 94103',
      zone: 'Zone Alpha - Downtown',
    },
    reportedAt: new Date('2024-01-15T17:05:00'),
    dispatchedAt: new Date('2024-01-15T17:10:00'),
    assignedVehicleId: 'VEH-001',
    requiredSupplies: [
      { category: 'medical', item: 'Trauma kits', quantity: 20, unit: 'kits', priority: 'high' },
      { category: 'equipment', item: 'Concrete cutters', quantity: 4, unit: 'units', priority: 'high' },
      { category: 'equipment', item: 'Search cameras', quantity: 6, unit: 'units', priority: 'high' },
      { category: 'medical', item: 'Blood products (O-neg)', quantity: 10, unit: 'units', priority: 'high' },
      { category: 'shelter', item: 'Triage tents', quantity: 4, unit: 'units', priority: 'medium' },
    ],
    affectedPopulation: 85,
    contactInfo: {
      name: 'Chief Robert Kim',
      phone: '+1-415-555-0512',
      organization: 'SF Fire Dept - Station 3',
    },
  },
  {
    id: 'EMR-2024-006',
    title: 'Mass casualty event - transit station',
    description: 'Platform collapse during rush hour at major transit hub. Multiple casualties. Coordination with transit authority required.',
    severity: 'critical',
    status: 'dispatched',
    location: {
      lat: 37.7899,
      lng: -122.3974,
      address: 'Embarcadero Station, San Francisco, CA 94111',
      zone: 'Zone Alpha - Downtown',
    },
    reportedAt: new Date('2024-01-15T17:30:00'),
    dispatchedAt: new Date('2024-01-15T17:35:00'),
    assignedVehicleId: 'VEH-005',
    requiredSupplies: [
      { category: 'medical', item: 'Mass casualty kits', quantity: 8, unit: 'kits', priority: 'high' },
      { category: 'medical', item: 'Stretchers', quantity: 25, unit: 'units', priority: 'high' },
      { category: 'medical', item: 'Triage tags', quantity: 100, unit: 'units', priority: 'high' },
      { category: 'communication', item: 'Satellite phones', quantity: 5, unit: 'units', priority: 'medium' },
      { category: 'food', item: 'Energy bars', quantity: 200, unit: 'bars', priority: 'low' },
    ],
    affectedPopulation: 150,
    contactInfo: {
      name: 'EMS Director Patel',
      phone: '+1-415-555-0678',
      organization: 'SF EMS Division',
    },
  },
  {
    id: 'EMR-2024-007',
    title: 'Wildland fire approaching residential area',
    description: 'Fast-moving brush fire threatening 200+ homes. Evacuation orders issued. Air support and ground crews engaged.',
    severity: 'serious',
    status: 'in-progress',
    location: {
      lat: 37.7149,
      lng: -122.4794,
      address: 'Skyline Blvd & Sloat Blvd, San Francisco, CA 94132',
      zone: 'Zone Delta - Southern',
    },
    reportedAt: new Date('2024-01-15T18:00:00'),
    dispatchedAt: new Date('2024-01-15T18:05:00'),
    assignedVehicleId: 'VEH-009',
    requiredSupplies: [
      { category: 'equipment', item: 'Fire shelters', quantity: 40, unit: 'units', priority: 'high' },
      { category: 'water', item: 'Water tender (3000 gal)', quantity: 3, unit: 'units', priority: 'high' },
      { category: 'medical', item: 'Smoke inhalation kits', quantity: 30, unit: 'kits', priority: 'high' },
      { category: 'shelter', item: 'Evacuation center supplies', quantity: 1, unit: 'kit', priority: 'medium' },
      { category: 'communication', item: 'Radio repeaters', quantity: 4, unit: 'units', priority: 'medium' },
    ],
    affectedPopulation: 500,
    contactInfo: {
      name: 'Battalion Chief Morales',
      phone: '+1-415-555-0723',
      organization: 'CAL FIRE - San Mateo Unit',
    },
  },
  {
    id: 'EMR-2024-008',
    title: 'Trench collapse - construction site',
    description: 'Deep excavation collapse trapping 3 workers. Shoring equipment and specialized rescue team required.',
    severity: 'serious',
    status: 'pending',
    location: {
      lat: 37.7649,
      lng: -122.4294,
      address: 'Van Ness Ave & Geary Blvd, San Francisco, CA 94102',
      zone: 'Zone Alpha - Downtown',
    },
    reportedAt: new Date('2024-01-15T18:22:00'),
    requiredSupplies: [
      { category: 'equipment', item: 'Trench shoring panels', quantity: 20, unit: 'panels', priority: 'high' },
      { category: 'equipment', item: 'Air monitoring meters', quantity: 4, unit: 'units', priority: 'high' },
      { category: 'medical', item: 'Spinal immobilization', quantity: 6, unit: 'kits', priority: 'high' },
      { category: 'equipment', item: 'Vacuum extraction system', quantity: 1, unit: 'unit', priority: 'high' },
    ],
    affectedPopulation: 3,
    contactInfo: {
      name: 'Rescue Squad Lead Thompson',
      phone: '+1-415-555-0834',
      organization: 'SF USAR Task Force',
    },
  },
  {
    id: 'EMR-2024-009',
    title: 'Power substation explosion',
    description: 'Transformer explosion at major substation causing widespread outage. Fire spreading to adjacent equipment. 50k customers affected.',
    severity: 'warning',
    status: 'dispatched',
    location: {
      lat: 37.7299,
      lng: -122.3994,
      address: 'Hunters Point Substation, San Francisco, CA 94124',
      zone: 'Zone Bravo - Industrial',
    },
    reportedAt: new Date('2024-01-15T18:45:00'),
    dispatchedAt: new Date('2024-01-15T18:50:00'),
    assignedVehicleId: 'VEH-011',
    requiredSupplies: [
      { category: 'equipment', item: 'Electrical PPE (Class 4)', quantity: 12, unit: 'sets', priority: 'high' },
      { category: 'equipment', item: 'Portable generators (50kW)', quantity: 4, unit: 'units', priority: 'high' },
      { category: 'medical', item: 'Burn kits', quantity: 8, unit: 'kits', priority: 'medium' },
      { category: 'fuel', item: 'Diesel fuel', quantity: 2000, unit: 'gallons', priority: 'high' },
    ],
    affectedPopulation: 50000,
    contactInfo: {
      name: 'PG&E Emergency Ops',
      phone: '+1-415-555-0945',
      organization: 'Pacific Gas & Electric',
    },
  },
  {
    id: 'EMR-2024-010',
    title: 'Water main break - hospital district',
    description: '36-inch main rupture flooding basement levels of 2 hospitals. Critical patient evacuation may be required.',
    severity: 'serious',
    status: 'in-progress',
    location: {
      lat: 37.7699,
      lng: -122.4594,
      address: 'Parnassus Ave & 5th Ave, San Francisco, CA 94143',
      zone: 'Zone Echo - Medical',
    },
    reportedAt: new Date('2024-01-15T19:10:00'),
    dispatchedAt: new Date('2024-01-15T19:15:00'),
    assignedVehicleId: 'VEH-002',
    requiredSupplies: [
      { category: 'equipment', item: 'Submersible pumps (6")', quantity: 6, unit: 'units', priority: 'high' },
      { category: 'medical', item: 'Patient transport sleds', quantity: 20, unit: 'units', priority: 'high' },
      { category: 'water', item: 'Potable water tankers', quantity: 3, unit: 'units', priority: 'high' },
      { category: 'shelter', item: 'Temporary patient wards', quantity: 2, unit: 'units', priority: 'medium' },
    ],
    affectedPopulation: 300,
    contactInfo: {
      name: 'Hospital Admin Dr. Walsh',
      phone: '+1-415-555-1056',
      organization: 'UCSF Medical Center',
    },
  },
];

// ============================================================================
// INVENTORY
// ============================================================================

export const demoInventory: InventoryItem[] = [
  // Medical
  { id: 'INV-MED-001', category: 'medical', name: 'Trauma Kit (Advanced)', description: 'Complete trauma response kit with tourniquets, chest seals, and bandages', quantity: 45, unit: 'kits', minThreshold: 20, maxCapacity: 100, location: 'Warehouse A - Bay 1', lastRestocked: new Date('2024-01-10'), costPerUnit: 285.00 },
  { id: 'INV-MED-002', category: 'medical', name: 'IV Fluid - Normal Saline 1L', description: 'Sterile 0.9% sodium chloride for IV administration', quantity: 180, unit: 'bags', minThreshold: 100, maxCapacity: 500, location: 'Warehouse A - Bay 2', lastRestocked: new Date('2024-01-12'), expiryDate: new Date('2025-06-15'), costPerUnit: 3.50 },
  { id: 'INV-MED-003', category: 'medical', name: 'Oxygen Mask (Adult)', description: 'Non-rebreather oxygen masks with tubing', quantity: 85, unit: 'units', minThreshold: 50, maxCapacity: 200, location: 'Warehouse A - Bay 3', lastRestocked: new Date('2024-01-08'), costPerUnit: 4.25 },
  { id: 'INV-MED-004', category: 'medical', name: 'Burn Dressing Kit', description: 'Water Jel burn dressings assorted sizes', quantity: 32, unit: 'kits', minThreshold: 25, maxCapacity: 75, location: 'Warehouse A - Bay 3', lastRestocked: new Date('2024-01-05'), costPerUnit: 45.00 },
  { id: 'INV-MED-005', category: 'medical', name: 'Cervical Collar (Adjustable)', description: 'One-size-fits-all rigid cervical immobilization', quantity: 60, unit: 'units', minThreshold: 30, maxCapacity: 120, location: 'Warehouse A - Bay 4', lastRestocked: new Date('2024-01-11'), costPerUnit: 18.75 },
  { id: 'INV-MED-006', category: 'medical', name: 'Tourniquet (CAT Gen 7)', description: 'Combat Application Tourniquet - windlass style', quantity: 120, unit: 'units', minThreshold: 80, maxCapacity: 300, location: 'Warehouse A - Bay 4', lastRestocked: new Date('2024-01-13'), costPerUnit: 32.00 },
  { id: 'INV-MED-007', category: 'medical', name: 'Blood Product - O Negative', description: 'Universal donor packed red blood cells', quantity: 8, unit: 'units', minThreshold: 10, maxCapacity: 20, location: 'Cold Storage - Unit 1', lastRestocked: new Date('2024-01-14'), expiryDate: new Date('2024-01-28'), costPerUnit: 450.00 },
  { id: 'INV-MED-008', category: 'medical', name: 'Epinephrine Auto-Injector', description: '1mg/0.3ml for anaphylaxis treatment', quantity: 40, unit: 'units', minThreshold: 25, maxCapacity: 100, location: 'Warehouse A - Bay 5', lastRestocked: new Date('2024-01-09'), expiryDate: new Date('2025-03-01'), costPerUnit: 125.00 },
  { id: 'INV-MED-009', category: 'medical', name: 'Mass Casualty Triage Kit', description: 'START triage tags, tarps, and documentation supplies', quantity: 12, unit: 'kits', minThreshold: 8, maxCapacity: 25, location: 'Warehouse B - Bay 1', lastRestocked: new Date('2024-01-07'), costPerUnit: 185.00 },
  { id: 'INV-MED-010', category: 'medical', name: 'SAM Splint', description: 'Malleable aluminum foam splint 36"', quantity: 55, unit: 'units', minThreshold: 30, maxCapacity: 100, location: 'Warehouse A - Bay 5', lastRestocked: new Date('2024-01-10'), costPerUnit: 8.50 },

  // Food
  { id: 'INV-FOOD-001', category: 'food', name: 'MRE Meal (Complete)', description: 'Meals Ready to Eat - 1200 calorie complete meal', quantity: 2500, unit: 'meals', minThreshold: 1000, maxCapacity: 5000, location: 'Warehouse C - Bay 1', lastRestocked: new Date('2024-01-03'), expiryDate: new Date('2027-01-03'), costPerUnit: 12.50 },
  { id: 'INV-FOOD-002', category: 'food', name: 'Energy Bars (Case of 144)', description: 'High-calorie emergency ration bars 2400 cal each', quantity: 45, unit: 'cases', minThreshold: 20, maxCapacity: 100, location: 'Warehouse C - Bay 2', lastRestocked: new Date('2024-01-05'), expiryDate: new Date('2026-01-05'), costPerUnit: 320.00 },
  { id: 'INV-FOOD-003', category: 'food', name: 'Infant Formula (Ready-to-feed)', description: 'Pre-mixed liquid formula 32oz cans', quantity: 120, unit: 'cans', minThreshold: 50, maxCapacity: 300, location: 'Warehouse C - Bay 3', lastRestocked: new Date('2024-01-11'), expiryDate: new Date('2025-07-11'), costPerUnit: 8.75 },

  // Water
  { id: 'INV-WATER-001', category: 'water', name: 'Bottled Water (500ml)', description: 'Sealed spring water bottles - 24 per case', quantity: 800, unit: 'cases', minThreshold: 300, maxCapacity: 2000, location: 'Warehouse C - Bay 4', lastRestocked: new Date('2024-01-12'), costPerUnit: 4.80 },
  { id: 'INV-WATER-002', category: 'water', name: 'Water Purification Tablets', description: 'Chlorine dioxide tablets - 50 per bottle', quantity: 200, unit: 'bottles', minThreshold: 100, maxCapacity: 500, location: 'Warehouse C - Bay 5', lastRestocked: new Date('2024-01-08'), expiryDate: new Date('2026-01-08'), costPerUnit: 14.50 },
  { id: 'INV-WATER-003', category: 'water', name: 'Collapsible Water Tank (500 gal)', description: 'FDA-approved potable water storage bladder', quantity: 15, unit: 'units', minThreshold: 8, maxCapacity: 30, location: 'Warehouse D - Bay 1', lastRestocked: new Date('2024-01-06'), costPerUnit: 485.00 },

  // Shelter
  { id: 'INV-SHELTER-001', category: 'shelter', name: 'Emergency Blanket (Mylar)', description: 'Heat-reflective emergency blankets - 50 per case', quantity: 60, unit: 'cases', minThreshold: 30, maxCapacity: 150, location: 'Warehouse D - Bay 2', lastRestocked: new Date('2024-01-09'), costPerUnit: 85.00 },
  { id: 'INV-SHELTER-002', category: 'shelter', name: 'Pop-Up Shelter (10-person)', description: 'Rapid deployment shelter with floor', quantity: 25, unit: 'units', minThreshold: 15, maxCapacity: 50, location: 'Warehouse D - Bay 3', lastRestocked: new Date('2024-01-10'), costPerUnit: 320.00 },
  { id: 'INV-SHELTER-003', category: 'shelter', name: 'Triage Tent (20x30 ft)', description: 'Medical triage tent with HVAC ports', quantity: 8, unit: 'units', minThreshold: 5, maxCapacity: 15, location: 'Warehouse D - Bay 4', lastRestocked: new Date('2024-01-07'), costPerUnit: 2800.00 },
  { id: 'INV-SHELTER-004', category: 'shelter', name: 'Cot (Folding)', description: 'Steel frame folding cot with mattress', quantity: 100, unit: 'units', minThreshold: 50, maxCapacity: 250, location: 'Warehouse D - Bay 5', lastRestocked: new Date('2024-01-11'), costPerUnit: 45.00 },

  // Equipment
  { id: 'INV-EQUIP-001', category: 'equipment', name: 'Jaws of Life (Combi-tool)', description: 'Hydraulic spreader/cutter combination tool', quantity: 6, unit: 'units', minThreshold: 4, maxCapacity: 12, location: 'Warehouse B - Bay 2', lastRestocked: new Date('2024-01-04'), costPerUnit: 12500.00 },
  { id: 'INV-EQUIP-002', category: 'equipment', name: 'SCBA Tank (45 min)', description: 'Self-contained breathing apparatus carbon cylinder', quantity: 40, unit: 'units', minThreshold: 25, maxCapacity: 80, location: 'Warehouse B - Bay 3', lastRestocked: new Date('2024-01-12'), costPerUnit: 1200.00 },
  { id: 'INV-EQUIP-003', category: 'equipment', name: 'Portable Generator (20kW)', description: 'Diesel generator with trailer mount', quantity: 12, unit: 'units', minThreshold: 8, maxCapacity: 20, location: 'Warehouse E - Bay 1', lastRestocked: new Date('2024-01-05'), costPerUnit: 8500.00 },
  { id: 'INV-EQUIP-004', category: 'equipment', name: 'Inflatable Rescue Boat (12 ft)', description: 'Zodiac-style boat with motor mount', quantity: 8, unit: 'units', minThreshold: 5, maxCapacity: 15, location: 'Warehouse E - Bay 2', lastRestocked: new Date('2024-01-08'), costPerUnit: 4200.00 },
  { id: 'INV-EQUIP-005', category: 'equipment', name: 'Thermal Imaging Camera', description: 'Firefighting TIC with 320x240 resolution', quantity: 15, unit: 'units', minThreshold: 10, maxCapacity: 25, location: 'Warehouse B - Bay 4', lastRestocked: new Date('2024-01-09'), costPerUnit: 6800.00 },
  { id: 'INV-EQUIP-006', category: 'equipment', name: 'Concrete Cutter (Hydraulic)', description: 'Ring saw for reinforced concrete', quantity: 4, unit: 'units', minThreshold: 3, maxCapacity: 8, location: 'Warehouse B - Bay 5', lastRestocked: new Date('2024-01-06'), costPerUnit: 8900.00 },
  { id: 'INV-EQUIP-007', category: 'equipment', name: 'Chemical Suit (Level A)', description: 'Fully encapsulating vapor-protective suit', quantity: 20, unit: 'suits', minThreshold: 12, maxCapacity: 40, location: 'Warehouse B - Bay 1', lastRestocked: new Date('2024-01-10'), expiryDate: new Date('2026-01-10'), costPerUnit: 1850.00 },
  { id: 'INV-EQUIP-008', category: 'equipment', name: 'Submersible Pump (6")', description: 'High-volume dewatering pump', quantity: 10, unit: 'units', minThreshold: 6, maxCapacity: 20, location: 'Warehouse E - Bay 3', lastRestocked: new Date('2024-01-11'), costPerUnit: 3200.00 },

  // Fuel
  { id: 'INV-FUEL-001', category: 'fuel', name: 'Diesel Fuel (Gallons)', description: 'Ultra-low sulfur diesel for generators/vehicles', quantity: 5000, unit: 'gallons', minThreshold: 2000, maxCapacity: 10000, location: 'Fuel Depot - Tank 1', lastRestocked: new Date('2024-01-14'), costPerUnit: 4.25 },
  { id: 'INV-FUEL-002', category: 'fuel', name: 'Gasoline (Gallons)', description: 'Regular unleaded for small engines/vehicles', quantity: 3000, unit: 'gallons', minThreshold: 1500, maxCapacity: 5000, location: 'Fuel Depot - Tank 2', lastRestocked: new Date('2024-01-13'), costPerUnit: 3.95 },
  { id: 'INV-FUEL-003', category: 'fuel', name: 'Aviation Fuel (Jet A)', description: 'Jet fuel for helicopter operations', quantity: 2000, unit: 'gallons', minThreshold: 1000, maxCapacity: 4000, location: 'Fuel Depot - Tank 3', lastRestocked: new Date('2024-01-12'), costPerUnit: 5.50 },

  // Communication
  { id: 'INV-COMM-001', category: 'communication', name: 'Satellite Phone', description: 'Iridium 9575 with solar charger', quantity: 25, unit: 'units', minThreshold: 15, maxCapacity: 40, location: 'Warehouse F - Bay 1', lastRestocked: new Date('2024-01-08'), costPerUnit: 1400.00 },
  { id: 'INV-COMM-002', category: 'communication', name: 'Portable Radio Repeater', description: 'VHF/UHF cross-band repeater with battery', quantity: 12, unit: 'units', minThreshold: 8, maxCapacity: 20, location: 'Warehouse F - Bay 2', lastRestocked: new Date('2024-01-10'), costPerUnit: 3800.00 },
  { id: 'INV-COMM-003', category: 'communication', name: 'Mesh Network Node', description: 'goTenna Pro X2 mesh radio', quantity: 50, unit: 'units', minThreshold: 30, maxCapacity: 100, location: 'Warehouse F - Bay 3', lastRestocked: new Date('2024-01-12'), costPerUnit: 850.00 },
];

// ============================================================================
// VEHICLES
// ============================================================================

export const demoVehicles: Vehicle[] = [
  {
    id: 'VEH-001',
    callsign: 'RESCUE-1',
    type: 'truck',
    status: 'in-transit',
    capacity: { weight: 15000, volume: 45, passengers: 6 },
    currentLoad: { weight: 8500, volume: 28 },
    location: { lat: 37.7949, lng: -122.3994, address: 'Market St & 5th St (EMR-2024-005)' },
    assignedEmergencyId: 'EMR-2024-005',
    driver: { name: 'Marcus Johnson', contact: '+1-415-555-2001', certification: ['CDL-A', 'Hazmat', 'USAR Tech'] },
    lastMaintenance: new Date('2024-01-05'),
    nextMaintenance: new Date('2024-04-05'),
    fuelLevel: 78,
    averageSpeed: 55,
  },
  {
    id: 'VEH-002',
    callsign: 'MEDIC-1',
    type: 'ambulance',
    status: 'in-transit',
    capacity: { weight: 3000, volume: 12, passengers: 4 },
    currentLoad: { weight: 1800, volume: 8 },
    location: { lat: 37.7699, lng: -122.4594, address: 'Parnassus Ave (EMR-2024-010)' },
    assignedEmergencyId: 'EMR-2024-010',
    driver: { name: 'Sarah Chen', contact: '+1-415-555-2002', certification: ['EMT-P', 'EVOC', 'AMLS'] },
    lastMaintenance: new Date('2024-01-08'),
    nextMaintenance: new Date('2024-04-08'),
    fuelLevel: 92,
    averageSpeed: 65,
  },
  {
    id: 'VEH-003',
    callsign: 'HEAVY-RESCUE-1',
    type: 'truck',
    status: 'in-transit',
    capacity: { weight: 20000, volume: 60, passengers: 8 },
    currentLoad: { weight: 14200, volume: 42 },
    location: { lat: 37.7749, lng: -122.4194, address: 'US-101 (EMR-2024-001)' },
    assignedEmergencyId: 'EMR-2024-001',
    driver: { name: 'David Rodriguez', contact: '+1-415-555-2003', certification: ['CDL-A', 'Heavy Rescue', 'Confined Space'] },
    lastMaintenance: new Date('2024-01-03'),
    nextMaintenance: new Date('2024-04-03'),
    fuelLevel: 65,
    averageSpeed: 50,
  },
  {
    id: 'VEH-004',
    callsign: 'SUPPLY-1',
    type: 'truck',
    status: 'available',
    capacity: { weight: 18000, volume: 55, passengers: 3 },
    currentLoad: { weight: 0, volume: 0 },
    location: { lat: 37.7599, lng: -122.3894, address: 'Central Warehouse Depot' },
    driver: { name: 'Lisa Park', contact: '+1-415-555-2004', certification: ['CDL-B', 'Forklift', 'HAZMAT Awareness'] },
    lastMaintenance: new Date('2024-01-10'),
    nextMaintenance: new Date('2024-04-10'),
    fuelLevel: 88,
    averageSpeed: 55,
  },
  {
    id: 'VEH-005',
    callsign: 'MCI-UNIT-1',
    type: 'van',
    status: 'dispatched',
    capacity: { weight: 4000, volume: 18, passengers: 10 },
    currentLoad: { weight: 2100, volume: 12 },
    location: { lat: 37.7899, lng: -122.3974, address: 'Embarcadero Station (EMR-2024-006)' },
    assignedEmergencyId: 'EMR-2024-006',
    driver: { name: 'James Wilson', contact: '+1-415-555-2005', certification: ['CDL-C', 'MCI Management', 'ICS-300'] },
    lastMaintenance: new Date('2024-01-12'),
    nextMaintenance: new Date('2024-04-12'),
    fuelLevel: 95,
    averageSpeed: 60,
  },
  {
    id: 'VEH-006',
    callsign: 'SUPPLY-2',
    type: 'truck',
    status: 'available',
    capacity: { weight: 18000, volume: 55, passengers: 3 },
    currentLoad: { weight: 0, volume: 0 },
    location: { lat: 37.7599, lng: -122.3894, address: 'Central Warehouse Depot' },
    driver: { name: 'Robert Kim', contact: '+1-415-555-2006', certification: ['CDL-B', 'Forklift'] },
    lastMaintenance: new Date('2024-01-09'),
    nextMaintenance: new Date('2024-04-09'),
    fuelLevel: 72,
    averageSpeed: 55,
  },
  {
    id: 'VEH-007',
    callsign: 'LADDER-13',
    type: 'truck',
    status: 'dispatched',
    capacity: { weight: 25000, volume: 30, passengers: 6 },
    currentLoad: { weight: 18500, volume: 25 },
    location: { lat: 37.7849, lng: -122.4094, address: '450 Mission St (EMR-2024-002)' },
    assignedEmergencyId: 'EMR-2024-002',
    driver: { name: 'Amanda Torres', contact: '+1-415-555-2007', certification: ['CDL-A', 'Aerial Ops', 'High Rise Ops'] },
    lastMaintenance: new Date('2024-01-07'),
    nextMaintenance: new Date('2024-04-07'),
    fuelLevel: 81,
    averageSpeed: 45,
  },
  {
    id: 'VEH-008',
    callsign: 'MEDIC-2',
    type: 'ambulance',
    status: 'available',
    capacity: { weight: 3000, volume: 12, passengers: 4 },
    currentLoad: { weight: 0, volume: 0 },
    location: { lat: 37.7649, lng: -122.4194, address: 'Station 8 - SOMA' },
    driver: { name: 'Kevin Murphy', contact: '+1-415-555-2008', certification: ['EMT-P', 'EVOC', 'PHTLS'] },
    lastMaintenance: new Date('2024-01-11'),
    nextMaintenance: new Date('2024-04-11'),
    fuelLevel: 89,
    averageSpeed: 65,
  },
  {
    id: 'VEH-009',
    callsign: 'BRUSH-1',
    type: 'truck',
    status: 'in-transit',
    capacity: { weight: 8000, volume: 20, passengers: 5 },
    currentLoad: { weight: 5200, volume: 14 },
    location: { lat: 37.7149, lng: -122.4794, address: 'Skyline Blvd (EMR-2024-007)' },
    assignedEmergencyId: 'EMR-2024-007',
    driver: { name: 'Carlos Mendoza', contact: '+1-415-555-2009', certification: ['CDL-B', 'Wildland FFT2', 'Engine Boss'] },
    lastMaintenance: new Date('2024-01-06'),
    nextMaintenance: new Date('2024-04-06'),
    fuelLevel: 58,
    averageSpeed: 40,
  },
  {
    id: 'VEH-010',
    callsign: 'DRONE-1',
    type: 'drone',
    status: 'available',
    capacity: { weight: 5, volume: 0.1, passengers: 0 },
    currentLoad: { weight: 0, volume: 0 },
    location: { lat: 37.7599, lng: -122.3894, address: 'Central Warehouse Depot - Drone Pad' },
    driver: { name: 'Remote Pilot: Tyler Brooks', contact: '+1-415-555-2010', certification: ['Part 107', 'BVLOS Waiver', 'Thermal Cert'] },
    lastMaintenance: new Date('2024-01-13'),
    nextMaintenance: new Date('2024-02-13'),
    fuelLevel: 100,
    averageSpeed: 72,
  },
  {
    id: 'VEH-011',
    callsign: 'HAZMAT-1',
    type: 'truck',
    status: 'dispatched',
    capacity: { weight: 12000, volume: 35, passengers: 4 },
    currentLoad: { weight: 7800, volume: 22 },
    location: { lat: 37.7299, lng: -122.3994, address: 'Hunters Point (EMR-2024-009)' },
    assignedEmergencyId: 'EMR-2024-009',
    driver: { name: 'Jennifer Liu', contact: '+1-415-555-2011', certification: ['CDL-A', 'Hazmat Tech', 'Chemical ID'] },
    lastMaintenance: new Date('2024-01-04'),
    nextMaintenance: new Date('2024-04-04'),
    fuelLevel: 74,
    averageSpeed: 50,
  },
  {
    id: 'VEH-012',
    callsign: 'WATER-RESCUE-1',
    type: 'boat',
    status: 'dispatched',
    capacity: { weight: 2000, volume: 8, passengers: 8 },
    currentLoad: { weight: 1200, volume: 5 },
    location: { lat: 37.7549, lng: -122.4394, address: 'Great Highway (EMR-2024-004)' },
    assignedEmergencyId: 'EMR-2024-004',
    driver: { name: 'Michael O\'Connor', contact: '+1-415-555-2012', certification: ['USCG Master', 'Swift Water Tech', 'Rescue Swimmer'] },
    lastMaintenance: new Date('2024-01-09'),
    nextMaintenance: new Date('2024-04-09'),
    fuelLevel: 86,
    averageSpeed: 35,
  },
  {
    id: 'VEH-013',
    callsign: 'MEDIVAC-1',
    type: 'helicopter',
    status: 'available',
    capacity: { weight: 1500, volume: 6, passengers: 6 },
    currentLoad: { weight: 0, volume: 0 },
    location: { lat: 37.7399, lng: -122.4094, address: 'SF General Hospital Helipad' },
    driver: { name: 'Captain R. Hawkins', contact: '+1-415-555-2013', certification: ['ATP-Helicopter', 'IFR', 'Hoist Ops', 'Flight Medic'] },
    lastMaintenance: new Date('2024-01-14'),
    nextMaintenance: new Date('2024-02-14'),
    fuelLevel: 93,
    averageSpeed: 240,
  },
  {
    id: 'VEH-014',
    callsign: 'SUPPLY-3',
    type: 'van',
    status: 'maintenance',
    capacity: { weight: 4000, volume: 18, passengers: 10 },
    currentLoad: { weight: 0, volume: 0 },
    location: { lat: 37.7599, lng: -122.3894, address: 'Central Warehouse Depot - Bay 4' },
    driver: { name: 'Unassigned', contact: 'N/A', certification: [] },
    lastMaintenance: new Date('2024-01-15'),
    nextMaintenance: new Date('2024-01-20'),
    fuelLevel: 45,
    averageSpeed: 60,
  },
  {
    id: 'VEH-015',
    callsign: 'COMMAND-1',
    type: 'van',
    status: 'available',
    capacity: { weight: 3000, volume: 15, passengers: 8 },
    currentLoad: { weight: 500, volume: 3 },
    location: { lat: 37.7799, lng: -122.4194, address: 'EOC - 1011 Turk St' },
    driver: { name: 'Chief Operations Officer', contact: '+1-415-555-2015', certification: ['ICS-400', 'EOC Management'] },
    lastMaintenance: new Date('2024-01-12'),
    nextMaintenance: new Date('2024-04-12'),
    fuelLevel: 91,
    averageSpeed: 60,
  },
];

// ============================================================================
// DELIVERIES
// ============================================================================

export const demoDeliveries: Delivery[] = [
  {
    id: 'DLV-2024-001',
    emergencyId: 'EMR-2024-001',
    vehicleId: 'VEH-003',
    status: 'en-route',
    supplies: [
      { category: 'medical', item: 'Trauma kits', quantity: 12, unit: 'kits', priority: 'high' },
      { category: 'medical', item: 'IV fluids (1L)', quantity: 24, unit: 'bags', priority: 'high' },
      { category: 'equipment', item: 'Jaws of life', quantity: 2, unit: 'units', priority: 'high' },
    ],
    pickupLocation: { lat: 37.7599, lng: -122.3894, name: 'Central Warehouse Depot' },
    dropoffLocation: { lat: 37.7749, lng: -122.4194, name: 'US-101 Collision Site' },
    scheduledAt: new Date('2024-01-15T14:30:00'),
    pickedUpAt: new Date('2024-01-15T14:35:00'),
    eta: new Date('2024-01-15T14:55:00'),
    distance: 8.5,
    estimatedDuration: 25,
  },
  {
    id: 'DLV-2024-002',
    emergencyId: 'EMR-2024-002',
    vehicleId: 'VEH-007',
    status: 'en-route',
    supplies: [
      { category: 'medical', item: 'Oxygen masks', quantity: 50, unit: 'units', priority: 'high' },
      { category: 'medical', item: 'Burn dressings', quantity: 40, unit: 'kits', priority: 'high' },
      { category: 'equipment', item: 'SCBA tanks', quantity: 20, unit: 'units', priority: 'high' },
    ],
    pickupLocation: { lat: 37.7599, lng: -122.3894, name: 'Central Warehouse Depot' },
    dropoffLocation: { lat: 37.7849, lng: -122.4094, name: '450 Mission St High-Rise' },
    scheduledAt: new Date('2024-01-15T15:55:00'),
    pickedUpAt: new Date('2024-01-15T16:00:00'),
    eta: new Date('2024-01-15T16:15:00'),
    distance: 6.2,
    estimatedDuration: 20,
  },
  {
    id: 'DLV-2024-003',
    emergencyId: 'EMR-2024-004',
    vehicleId: 'VEH-012',
    status: 'en-route',
    supplies: [
      { category: 'equipment', item: 'Inflatable rescue boats', quantity: 4, unit: 'units', priority: 'high' },
      { category: 'equipment', item: 'Life jackets (Type V)', quantity: 30, unit: 'units', priority: 'high' },
    ],
    pickupLocation: { lat: 37.7599, lng: -122.3894, name: 'Central Warehouse Depot' },
    dropoffLocation: { lat: 37.7549, lng: -122.4394, name: 'Great Highway Flood Zone' },
    scheduledAt: new Date('2024-01-15T16:40:00'),
    pickedUpAt: new Date('2024-01-15T16:42:00'),
    eta: new Date('2024-01-15T17:00:00'),
    distance: 4.8,
    estimatedDuration: 18,
  },
  {
    id: 'DLV-2024-004',
    emergencyId: 'EMR-2024-005',
    vehicleId: 'VEH-001',
    status: 'delivered',
    supplies: [
      { category: 'medical', item: 'Trauma kits', quantity: 20, unit: 'kits', priority: 'high' },
      { category: 'equipment', item: 'Concrete cutters', quantity: 4, unit: 'units', priority: 'high' },
    ],
    pickupLocation: { lat: 37.7599, lng: -122.3894, name: 'Central Warehouse Depot' },
    dropoffLocation: { lat: 37.7949, lng: -122.3994, name: 'Market St Collapse Site' },
    scheduledAt: new Date('2024-01-15T17:15:00'),
    pickedUpAt: new Date('2024-01-15T17:18:00'),
    deliveredAt: new Date('2024-01-15T17:42:00'),
    eta: new Date('2024-01-15T17:35:00'),
    distance: 7.1,
    estimatedDuration: 22,
    actualDuration: 24,
  },
  {
    id: 'DLV-2024-005',
    emergencyId: 'EMR-2024-006',
    vehicleId: 'VEH-005',
    status: 'en-route',
    supplies: [
      { category: 'medical', item: 'Mass casualty kits', quantity: 8, unit: 'kits', priority: 'high' },
      { category: 'medical', item: 'Stretchers', quantity: 25, unit: 'units', priority: 'high' },
    ],
    pickupLocation: { lat: 37.7599, lng: -122.3894, name: 'Central Warehouse Depot' },
    dropoffLocation: { lat: 37.7899, lng: -122.3974, name: 'Embarcadero Station' },
    scheduledAt: new Date('2024-01-15T17:40:00'),
    pickedUpAt: new Date('2024-01-15T17:43:00'),
    eta: new Date('2024-01-15T18:00:00'),
    distance: 5.3,
    estimatedDuration: 17,
  },
  {
    id: 'DLV-2024-006',
    emergencyId: 'EMR-2024-007',
    vehicleId: 'VEH-009',
    status: 'en-route',
    supplies: [
      { category: 'equipment', item: 'Fire shelters', quantity: 40, unit: 'units', priority: 'high' },
      { category: 'water', item: 'Water tender (3000 gal)', quantity: 3, unit: 'units', priority: 'high' },
    ],
    pickupLocation: { lat: 37.7599, lng: -122.3894, name: 'Central Warehouse Depot' },
    dropoffLocation: { lat: 37.7149, lng: -122.4794, name: 'Skyline Blvd Fire Line' },
    scheduledAt: new Date('2024-01-15T18:10:00'),
    pickedUpAt: new Date('2024-01-15T18:15:00'),
    eta: new Date('2024-01-15T18:45:00'),
    distance: 12.4,
    estimatedDuration: 35,
  },
  {
    id: 'DLV-2024-007',
    emergencyId: 'EMR-2024-009',
    vehicleId: 'VEH-011',
    status: 'pending',
    supplies: [
      { category: 'equipment', item: 'Electrical PPE (Class 4)', quantity: 12, unit: 'sets', priority: 'high' },
      { category: 'equipment', item: 'Portable generators (50kW)', quantity: 4, unit: 'units', priority: 'high' },
    ],
    pickupLocation: { lat: 37.7599, lng: -122.3894, name: 'Central Warehouse Depot' },
    dropoffLocation: { lat: 37.7299, lng: -122.3994, name: 'Hunters Point Substation' },
    scheduledAt: new Date('2024-01-15T18:55:00'),
    eta: new Date('2024-01-15T19:20:00'),
    distance: 5.8,
    estimatedDuration: 25,
  },
  {
    id: 'DLV-2024-008',
    emergencyId: 'EMR-2024-010',
    vehicleId: 'VEH-002',
    status: 'en-route',
    supplies: [
      { category: 'equipment', item: 'Submersible pumps (6")', quantity: 6, unit: 'units', priority: 'high' },
      { category: 'medical', item: 'Patient transport sleds', quantity: 20, unit: 'units', priority: 'high' },
    ],
    pickupLocation: { lat: 37.7599, lng: -122.3894, name: 'Central Warehouse Depot' },
    dropoffLocation: { lat: 37.7699, lng: -122.4594, name: 'UCSF Medical Center' },
    scheduledAt: new Date('2024-01-15T19:20:00'),
    pickedUpAt: new Date('2024-01-15T19:22:00'),
    eta: new Date('2024-01-15T19:35:00'),
    distance: 3.2,
    estimatedDuration: 13,
  },
];

// ============================================================================
// DASHBOARD METRICS & ANALYTICS
// ============================================================================

export const demoDashboardMetrics: DashboardMetrics = {
  activeEmergencies: demoEmergencies.filter(e => e.status !== 'resolved' && e.status !== 'cancelled').length,
  criticalEmergencies: demoEmergencies.filter(e => e.severity === 'critical' && e.status !== 'resolved').length,
  totalSupplyStock: demoInventory.reduce((sum, item) => sum + item.quantity, 0),
  lowStockItems: demoInventory.filter(item => item.quantity <= item.minThreshold).length,
  availableVehicles: demoVehicles.filter(v => v.status === 'available').length,
  activeDeliveries: demoDeliveries.filter(d => d.status === 'en-route' || d.status === 'pending').length,
  completedDeliveriesToday: demoDeliveries.filter(d => d.status === 'delivered').length,
  averageResponseTime: 7.3,
};

export const demoSeverityDistribution: SeverityDistribution = {
  critical: demoEmergencies.filter(e => e.severity === 'critical').length,
  serious: demoEmergencies.filter(e => e.severity === 'serious').length,
  warning: demoEmergencies.filter(e => e.severity === 'warning').length,
  info: demoEmergencies.filter(e => e.severity === 'info').length,
};

export const demoZoneActivity: ZoneActivity[] = [
  { zone: 'Zone Alpha - Downtown', emergencies: 5, deliveries: 4, availableVehicles: 2 },
  { zone: 'Zone Bravo - Industrial', emergencies: 2, deliveries: 1, availableVehicles: 1 },
  { zone: 'Zone Charlie - Western', emergencies: 1, deliveries: 1, availableVehicles: 0 },
  { zone: 'Zone Delta - Southern', emergencies: 1, deliveries: 1, availableVehicles: 0 },
  { zone: 'Zone Echo - Medical', emergencies: 1, deliveries: 1, availableVehicles: 0 },
];

// Response time data for chart (last 24 hours - simulated)
export const demoResponseTimeData: TimeSeriesData[] = [
  { timestamp: new Date('2024-01-15T00:00:00'), value: 8.2 },
  { timestamp: new Date('2024-01-15T01:00:00'), value: 9.1 },
  { timestamp: new Date('2024-01-15T02:00:00'), value: 7.8 },
  { timestamp: new Date('2024-01-15T03:00:00'), value: 6.5 },
  { timestamp: new Date('2024-01-15T04:00:00'), value: 5.9 },
  { timestamp: new Date('2024-01-15T05:00:00'), value: 6.2 },
  { timestamp: new Date('2024-01-15T06:00:00'), value: 7.4 },
  { timestamp: new Date('2024-01-15T07:00:00'), value: 8.7 },
  { timestamp: new Date('2024-01-15T08:00:00'), value: 9.3 },
  { timestamp: new Date('2024-01-15T09:00:00'), value: 8.1 },
  { timestamp: new Date('2024-01-15T10:00:00'), value: 7.6 },
  { timestamp: new Date('2024-01-15T11:00:00'), value: 7.2 },
  { timestamp: new Date('2024-01-15T12:00:00'), value: 6.8 },
  { timestamp: new Date('2024-01-15T13:00:00'), value: 7.0 },
  { timestamp: new Date('2024-01-15T14:00:00'), value: 7.5 },
  { timestamp: new Date('2024-01-15T15:00:00'), value: 7.3 },
  { timestamp: new Date('2024-01-15T16:00:00'), value: 7.1 },
  { timestamp: new Date('2024-01-15T17:00:00'), value: 7.4 },
  { timestamp: new Date('2024-01-15T18:00:00'), value: 7.3 },
  { timestamp: new Date('2024-01-15T19:00:00'), value: 7.2 },
];

// Supply level trends (last 7 days)
export const demoSupplyTrendData: Record<string, TimeSeriesData[]> = {
  medical: [
    { timestamp: new Date('2024-01-09'), value: 920 },
    { timestamp: new Date('2024-01-10'), value: 895 },
    { timestamp: new Date('2024-01-11'), value: 870 },
    { timestamp: new Date('2024-01-12'), value: 855 },
    { timestamp: new Date('2024-01-13'), value: 840 },
    { timestamp: new Date('2024-01-14'), value: 825 },
    { timestamp: new Date('2024-01-15'), value: 812 },
  ],
  food: [
    { timestamp: new Date('2024-01-09'), value: 2850 },
    { timestamp: new Date('2024-01-10'), value: 2820 },
    { timestamp: new Date('2024-01-11'), value: 2795 },
    { timestamp: new Date('2024-01-12'), value: 2780 },
    { timestamp: new Date('2024-01-13'), value: 2750 },
    { timestamp: new Date('2024-01-14'), value: 2735 },
    { timestamp: new Date('2024-01-15'), value: 2700 },
  ],
  water: [
    { timestamp: new Date('2024-01-09'), value: 1250 },
    { timestamp: new Date('2024-01-10'), value: 1220 },
    { timestamp: new Date('2024-01-11'), value: 1195 },
    { timestamp: new Date('2024-01-12'), value: 1170 },
    { timestamp: new Date('2024-01-13'), value: 1150 },
    { timestamp: new Date('2024-01-14'), value: 1130 },
    { timestamp: new Date('2024-01-15'), value: 1105 },
  ],
  equipment: [
    { timestamp: new Date('2024-01-09'), value: 185 },
    { timestamp: new Date('2024-01-10'), value: 182 },
    { timestamp: new Date('2024-01-11'), value: 180 },
    { timestamp: new Date('2024-01-12'), value: 178 },
    { timestamp: new Date('2024-01-13'), value: 175 },
    { timestamp: new Date('2024-01-14'), value: 173 },
    { timestamp: new Date('2024-01-15'), value: 170 },
  ],
};

// Status badge styles
export const severityStyles: Record<EmergencySeverity, { bg: string; text: string; border: string; icon: string }> = {
  critical: { bg: 'bg-red-600/20', text: 'text-red-400', border: 'border-red-500/30', icon: '🔴' },
  serious: { bg: 'bg-orange-600/20', text: 'text-orange-400', border: 'border-orange-500/30', icon: '🟠' },
  warning: { bg: 'bg-yellow-600/20', text: 'text-yellow-400', border: 'border-yellow-500/30', icon: '🟡' },
  info: { bg: 'bg-blue-600/20', text: 'text-blue-400', border: 'border-blue-500/30', icon: '🔵' },
};

export const statusStyles: Record<EmergencyStatus, { bg: string; text: string; border: string }> = {
  pending: { bg: 'bg-slate-600/20', text: 'text-slate-400', border: 'border-slate-500/30' },
  dispatched: { bg: 'bg-blue-600/20', text: 'text-blue-400', border: 'border-blue-500/30' },
  'in-progress': { bg: 'bg-purple-600/20', text: 'text-purple-400', border: 'border-purple-500/30' },
  resolved: { bg: 'bg-green-600/20', text: 'text-green-400', border: 'border-green-500/30' },
  cancelled: { bg: 'bg-red-600/20', text: 'text-red-400', border: 'border-red-500/30' },
};

export const vehicleStatusStyles: Record<VehicleStatus, { bg: string; text: string; border: string; pulse: boolean }> = {
  available: { bg: 'bg-green-600/20', text: 'text-green-400', border: 'border-green-500/30', pulse: true },
  dispatched: { bg: 'bg-blue-600/20', text: 'text-blue-400', border: 'border-blue-500/30', pulse: false },
  'in-transit': { bg: 'bg-purple-600/20', text: 'text-purple-400', border: 'border-purple-500/30', pulse: true },
  maintenance: { bg: 'bg-amber-600/20', text: 'text-amber-400', border: 'border-amber-500/30', pulse: false },
  offline: { bg: 'bg-slate-600/20', text: 'text-slate-400', border: 'border-slate-500/30', pulse: false },
};

export const deliveryStatusStyles: Record<DeliveryStatus, { bg: string; text: string; border: string }> = {
  pending: { bg: 'bg-slate-600/20', text: 'text-slate-400', border: 'border-slate-500/30' },
  'en-route': { bg: 'bg-blue-600/20', text: 'text-blue-400', border: 'border-blue-500/30' },
  delivered: { bg: 'bg-green-600/20', text: 'text-green-400', border: 'border-green-500/30' },
  failed: { bg: 'bg-red-600/20', text: 'text-red-400', border: 'border-red-500/30' },
};

export const categoryIcons: Record<SupplyCategory, string> = {
  medical: '🏥',
  food: '🍱',
  water: '💧',
  shelter: '🏠',
  equipment: '🔧',
  fuel: '⛽',
  communication: '📡',
};

export const vehicleTypeIcons: Record<Vehicle['type'], string> = {
  ambulance: '🚑',
  truck: '🚛',
  van: '🚐',
  helicopter: '🚁',
  drone: '🛸',
  boat: '🚤',
};

// ============================================================================
// DERIVED FLEET, SEVERITY & FORMATTING HELPERS
// ============================================================================

export function formatUtcTime(date: Date): string {
  return (
    new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    }) + ' UTC'
  );
}

export function formatUtcDateTime(date: Date): string {
  return (
    new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    }) + ' UTC'
  );
}

const deployedCount = demoVehicles.filter(
  v => v.status === 'dispatched' || v.status === 'in-transit'
).length;
const maintenanceCount = demoVehicles.filter(v => v.status === 'maintenance').length;

export const demoFleetStats = {
  totalVehicles: demoVehicles.length,
  availableVehicles: demoDashboardMetrics.availableVehicles,
  deployedVehicles: deployedCount,
  maintenanceVehicles: maintenanceCount,
  utilizationPercent: Math.round((deployedCount / demoVehicles.length) * 100),
};

export interface SeverityOverviewRow {
  severity: EmergencySeverity;
  label: string;
  count: number;
  color: string;
  oldestReported: string;
  avgResponseMin: number;
  dispatchCoverage: string;
  affectedPopulation: number;
}

const severityMeta: Record<EmergencySeverity, { label: string; color: string; avgResponseMin: number }> = {
  critical: { label: 'Critical', color: '#dc3c3d', avgResponseMin: 4.8 },
  serious: { label: 'Serious', color: '#f18a59', avgResponseMin: 6.5 },
  warning: { label: 'Warning', color: '#fbb315', avgResponseMin: 9.2 },
  info: { label: 'Info', color: '#338ced', avgResponseMin: 14.0 },
};

export const demoSeverityOverviewRows: SeverityOverviewRow[] = (
  ['critical', 'serious', 'warning', 'info'] as EmergencySeverity[]
).map((sev) => {
  const matching = demoEmergencies.filter(e => e.severity === sev);
  const dispatchedOrActive = matching.filter(e => e.status === 'dispatched' || e.status === 'in-progress' || e.status === 'resolved').length;
  const oldest = matching.length > 0
    ? matching.reduce((min, e) => (e.reportedAt < min.reportedAt ? e : min), matching[0])
    : null;
  const affected = matching.reduce((sum, e) => sum + e.affectedPopulation, 0);
  const meta = severityMeta[sev];

  return {
    severity: sev,
    label: meta.label,
    count: matching.length,
    color: meta.color,
    oldestReported: oldest ? formatUtcTime(oldest.reportedAt) : '—',
    avgResponseMin: matching.length > 0 ? meta.avgResponseMin : 0,
    dispatchCoverage: matching.length > 0 ? `${Math.round((dispatchedOrActive / matching.length) * 100)}%` : '—',
    affectedPopulation: affected,
  };
});

export { severityLabels, statusLabels };

// ============================================================================
// SIMULATED SWARM COORDINATION PREVIEW (PHASE 1 UI ONLY - NO LIVE AGENTS)
// ============================================================================

export const demoSwarmAgents: SwarmAgentNode[] = [
  {
    id: 'AGT-TRIAGE-01',
    name: 'Triage & Severity Classifier',
    role: 'Incident Intake & Priority Scoring',
    status: 'simulating',
    latencyMs: 42,
    tasksProcessed: 18,
    confidence: 96,
    currentObjective: 'Evaluating incoming multi-incident severity matrix for Zone Alpha',
  },
  {
    id: 'AGT-SUPPLY-02',
    name: 'Inventory Allocation Agent',
    role: 'Warehouse Stock & Threshold Guard',
    status: 'coordinating',
    latencyMs: 58,
    tasksProcessed: 24,
    confidence: 94,
    currentObjective: 'Flagging O-Negative blood product shortage (8/10 min threshold)',
  },
  {
    id: 'AGT-FLEET-03',
    name: 'Fleet & Dispatch Optimizer',
    role: 'Vehicle Matching & Capacity Fit',
    status: 'coordinating',
    latencyMs: 51,
    tasksProcessed: 15,
    confidence: 91,
    currentObjective: 'Staging SUPPLY-1 and MEDIVAC-1 for pending Hazmat & Trench incidents',
  },
  {
    id: 'AGT-ROUTE-04',
    name: 'Logistics Routing Planner',
    role: 'ETA Estimation & Corridor Hazard Avoidance',
    status: 'standby',
    latencyMs: 39,
    tasksProcessed: 12,
    confidence: 93,
    currentObjective: 'Monitoring US-101 closure impact on Central Warehouse outbound routes',
  },
];

export const demoCoordinationLogs: CoordinationLog[] = [
  {
    id: 'LOG-001',
    timestamp: '19:22:14 UTC',
    agent: 'Triage & Severity Classifier',
    action: 'Prioritized EMR-2024-010 (Hospital Water Main Break)',
    targetId: 'EMR-2024-010',
    rationale: '300 patients at risk; basement flooding threatens backup power & ICU transfer.',
    priority: 'high',
  },
  {
    id: 'LOG-002',
    timestamp: '19:22:18 UTC',
    agent: 'Fleet & Dispatch Optimizer',
    action: 'Matched MEDIC-1 (VEH-002) & Pumps Manifest DLV-2024-008',
    targetId: 'DLV-2024-008',
    rationale: 'Shortest corridor (3.2 km, 13 min ETA) with EMT-P crew already staged nearby.',
    priority: 'high',
  },
  {
    id: 'LOG-003',
    timestamp: '19:15:02 UTC',
    agent: 'Inventory Allocation Agent',
    action: 'Raised Low Stock Alert on INV-MED-007',
    targetId: 'INV-MED-007',
    rationale: 'O-Negative Blood Product at 8 units (below 10-unit safety floor) after EMR-2024-005 allocation.',
    priority: 'high',
  },
  {
    id: 'LOG-004',
    timestamp: '18:50:41 UTC',
    agent: 'Logistics Routing Planner',
    action: 'Scheduled DLV-2024-007 via Southern Bypass',
    targetId: 'DLV-2024-007',
    rationale: 'Avoids Zone Alpha gridlock around Market St & 5th St collapse perimeter.',
    priority: 'medium',
  },
  {
    id: 'LOG-005',
    timestamp: '18:24:10 UTC',
    agent: 'Fleet & Dispatch Optimizer',
    action: 'Recommended SUPPLY-1 (VEH-004) for EMR-2024-008',
    targetId: 'EMR-2024-008',
    rationale: 'Pending approval: 20 trench shoring panels exceed van payload; 18,000 kg truck capacity required.',
    priority: 'medium',
  },
];