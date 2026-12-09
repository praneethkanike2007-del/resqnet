-- ============================================================================
-- ResQNet AI — Autonomous Emergency Response & Supply Chain Logistics Swarm
-- Supabase PostgreSQL Schema + Row Level Security + Synthetic Seed Data
--
-- IMPORTANT:
-- Run this script in your Supabase SQL Editor.
-- This schema enables Row Level Security (RLS) on all tables with NO public
-- anonymous access policies. Access is performed exclusively via server-side
-- Next.js API routes using SUPABASE_SECRET_KEY.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. emergency_requests
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.emergency_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  description text NOT NULL CHECK (char_length(trim(description)) >= 5),
  severity text NOT NULL CHECK (severity IN ('critical', 'serious', 'warning', 'info')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'dispatched', 'in-progress', 'resolved', 'cancelled')),
  location_address text NOT NULL,
  location_zone text NOT NULL,
  location_lat double precision NOT NULL CHECK (location_lat >= -90 AND location_lat <= 90),
  location_lng double precision NOT NULL CHECK (location_lng >= -180 AND location_lng <= 180),
  affected_population integer NOT NULL DEFAULT 1 CHECK (affected_population >= 0),
  required_supplies jsonb NOT NULL DEFAULT '[]'::jsonb,
  contact_name text NOT NULL,
  contact_phone text NOT NULL,
  contact_organization text,
  assigned_vehicle_id uuid,
  reported_at timestamptz NOT NULL DEFAULT now(),
  dispatched_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. inventory_items
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku text UNIQUE NOT NULL,
  category text NOT NULL CHECK (category IN ('medical', 'food', 'water', 'shelter', 'equipment', 'fuel', 'communication')),
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  description text NOT NULL DEFAULT '',
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  unit text NOT NULL,
  min_threshold integer NOT NULL DEFAULT 0 CHECK (min_threshold >= 0),
  max_capacity integer NOT NULL CHECK (max_capacity > 0 AND max_capacity >= min_threshold),
  location text NOT NULL,
  cost_per_unit numeric(12, 2) NOT NULL DEFAULT 0 CHECK (cost_per_unit >= 0),
  last_restocked timestamptz NOT NULL DEFAULT now(),
  expiry_date timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. vehicles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  callsign text UNIQUE NOT NULL,
  type text NOT NULL CHECK (type IN ('ambulance', 'truck', 'van', 'helicopter', 'drone', 'boat')),
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'dispatched', 'in-transit', 'maintenance', 'offline')),
  capacity_weight_kg integer NOT NULL CHECK (capacity_weight_kg > 0),
  capacity_volume_m3 numeric(8, 2) NOT NULL CHECK (capacity_volume_m3 > 0),
  capacity_passengers integer NOT NULL DEFAULT 0 CHECK (capacity_passengers >= 0),
  current_load_weight_kg integer NOT NULL DEFAULT 0 CHECK (current_load_weight_kg >= 0),
  current_load_volume_m3 numeric(8, 2) NOT NULL DEFAULT 0 CHECK (current_load_volume_m3 >= 0),
  location_lat double precision NOT NULL CHECK (location_lat >= -90 AND location_lat <= 90),
  location_lng double precision NOT NULL CHECK (location_lng >= -180 AND location_lng <= 180),
  location_address text,
  assigned_emergency_id uuid REFERENCES public.emergency_requests(id) ON DELETE SET NULL,
  driver_name text NOT NULL,
  driver_contact text NOT NULL,
  driver_certifications jsonb NOT NULL DEFAULT '[]'::jsonb,
  fuel_level integer NOT NULL DEFAULT 100 CHECK (fuel_level >= 0 AND fuel_level <= 100),
  average_speed_kmh integer NOT NULL DEFAULT 50 CHECK (average_speed_kmh > 0),
  last_maintenance timestamptz NOT NULL DEFAULT now(),
  next_maintenance timestamptz NOT NULL DEFAULT (now() + interval '90 days'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Add FK from emergency_requests.assigned_vehicle_id -> vehicles.id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'emergency_requests_assigned_vehicle_fk'
  ) THEN
    ALTER TABLE public.emergency_requests
      ADD CONSTRAINT emergency_requests_assigned_vehicle_fk
      FOREIGN KEY (assigned_vehicle_id) REFERENCES public.vehicles(id) ON DELETE SET NULL;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 4. agent_runs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.agent_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  emergency_id uuid REFERENCES public.emergency_requests(id) ON DELETE SET NULL,
  model_name text NOT NULL,
  status text NOT NULL CHECK (status IN ('completed', 'failed', 'approved')),
  disaster_analyst_output jsonb,
  supply_manager_output jsonb,
  logistics_planner_output jsonb,
  safety_monitor_output jsonb,
  consolidated_plan jsonb,
  error_message text,
  duration_ms integer CHECK (duration_ms IS NULL OR duration_ms >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 5. relief_assignments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.relief_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  emergency_id uuid NOT NULL REFERENCES public.emergency_requests(id) ON DELETE CASCADE,
  vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE SET NULL,
  agent_run_id uuid REFERENCES public.agent_runs(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'en-route', 'delivered', 'failed')),
  allocated_supplies jsonb NOT NULL DEFAULT '[]'::jsonb,
  pickup_name text NOT NULL,
  pickup_lat double precision NOT NULL CHECK (pickup_lat >= -90 AND pickup_lat <= 90),
  pickup_lng double precision NOT NULL CHECK (pickup_lng >= -180 AND pickup_lng <= 180),
  dropoff_name text NOT NULL,
  dropoff_lat double precision NOT NULL CHECK (dropoff_lat >= -90 AND dropoff_lat <= 90),
  dropoff_lng double precision NOT NULL CHECK (dropoff_lng >= -180 AND dropoff_lng <= 180),
  suggested_route text,
  distance_km numeric(8, 2) NOT NULL DEFAULT 0 CHECK (distance_km >= 0),
  estimated_duration_min integer NOT NULL DEFAULT 15 CHECK (estimated_duration_min > 0),
  actual_duration_min integer CHECK (actual_duration_min IS NULL OR actual_duration_min > 0),
  scheduled_at timestamptz NOT NULL DEFAULT now(),
  picked_up_at timestamptz,
  delivered_at timestamptz,
  eta timestamptz NOT NULL DEFAULT (now() + interval '20 minutes'),
  approved_by text NOT NULL DEFAULT 'Command Operator',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_emergency_requests_status_severity ON public.emergency_requests(status, severity);
CREATE INDEX IF NOT EXISTS idx_inventory_items_category ON public.inventory_items(category);
CREATE INDEX IF NOT EXISTS idx_vehicles_status ON public.vehicles(status);
CREATE INDEX IF NOT EXISTS idx_relief_assignments_emergency ON public.relief_assignments(emergency_id);
CREATE INDEX IF NOT EXISTS idx_agent_runs_emergency ON public.agent_runs(emergency_id, created_at DESC);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_emergency_requests_updated ON public.emergency_requests;
CREATE TRIGGER trg_emergency_requests_updated
  BEFORE UPDATE ON public.emergency_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_inventory_items_updated ON public.inventory_items;
CREATE TRIGGER trg_inventory_items_updated
  BEFORE UPDATE ON public.inventory_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_vehicles_updated ON public.vehicles;
CREATE TRIGGER trg_vehicles_updated
  BEFORE UPDATE ON public.vehicles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_relief_assignments_updated ON public.relief_assignments;
CREATE TRIGGER trg_relief_assignments_updated
  BEFORE UPDATE ON public.relief_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS) — Enabled on ALL tables, NO unrestricted anon access
-- ----------------------------------------------------------------------------
ALTER TABLE public.emergency_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.relief_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_runs ENABLE ROW LEVEL SECURITY;

-- Explicitly revoke direct anon/public privileges for defense-in-depth
REVOKE ALL ON public.emergency_requests FROM anon;
REVOKE ALL ON public.inventory_items FROM anon;
REVOKE ALL ON public.vehicles FROM anon;
REVOKE ALL ON public.relief_assignments FROM anon;
REVOKE ALL ON public.agent_runs FROM anon;

-- ============================================================================
-- SYNTHETIC DEMONSTRATION SEED DATA (Idempotent)
-- Remove or replace before any real deployment; for hackathon simulation only.
-- ============================================================================

INSERT INTO public.vehicles (
  code, callsign, type, status,
  capacity_weight_kg, capacity_volume_m3, capacity_passengers,
  current_load_weight_kg, current_load_volume_m3,
  location_lat, location_lng, location_address,
  driver_name, driver_contact, driver_certifications, fuel_level, average_speed_kmh
) VALUES
  ('VEH-001', 'RESCUE-1', 'truck', 'in-transit', 15000, 45, 6, 8500, 28, 37.7949, -122.3994, 'Market St & 5th St', 'Marcus Johnson', '+1-415-555-2001', '["CDL-A","Hazmat","USAR Tech"]'::jsonb, 78, 55),
  ('VEH-002', 'MEDIC-1', 'ambulance', 'in-transit', 3000, 12, 4, 1800, 8, 37.7699, -122.4594, 'Parnassus Ave', 'Sarah Chen', '+1-415-555-2002', '["EMT-P","EVOC","AMLS"]'::jsonb, 92, 65),
  ('VEH-003', 'HEAVY-RESCUE-1', 'truck', 'in-transit', 20000, 60, 8, 14200, 42, 37.7749, -122.4194, 'US-101 Corridor', 'David Rodriguez', '+1-415-555-2003', '["CDL-A","Heavy Rescue","Confined Space"]'::jsonb, 65, 50),
  ('VEH-004', 'SUPPLY-1', 'truck', 'available', 18000, 55, 3, 0, 0, 37.7599, -122.3894, 'Central Warehouse Depot', 'Lisa Park', '+1-415-555-2004', '["CDL-B","Forklift","HAZMAT Awareness"]'::jsonb, 88, 55),
  ('VEH-005', 'MCI-UNIT-1', 'van', 'dispatched', 4000, 18, 10, 2100, 12, 37.7899, -122.3974, 'Embarcadero Station', 'James Wilson', '+1-415-555-2005', '["CDL-C","MCI Management","ICS-300"]'::jsonb, 95, 60),
  ('VEH-006', 'SUPPLY-2', 'truck', 'available', 18000, 55, 3, 0, 0, 37.7599, -122.3894, 'Central Warehouse Depot', 'Robert Kim', '+1-415-555-2006', '["CDL-B","Forklift"]'::jsonb, 72, 55),
  ('VEH-008', 'MEDIC-2', 'ambulance', 'available', 3000, 12, 4, 0, 0, 37.7649, -122.4194, 'Station 8 - SOMA', 'Kevin Murphy', '+1-415-555-2008', '["EMT-P","EVOC","PHTLS"]'::jsonb, 89, 65),
  ('VEH-010', 'DRONE-1', 'drone', 'available', 25, 0.5, 0, 0, 0, 37.7599, -122.3894, 'Central Warehouse Drone Pad', 'Tyler Brooks', '+1-415-555-2010', '["Part 107","BVLOS Waiver","Thermal Cert"]'::jsonb, 100, 72),
  ('VEH-013', 'MEDIVAC-1', 'helicopter', 'available', 1500, 6, 6, 0, 0, 37.7399, -122.4094, 'SF General Helipad', 'Capt. R. Hawkins', '+1-415-555-2013', '["ATP-Helicopter","IFR","Hoist Ops"]'::jsonb, 93, 240),
  ('VEH-014', 'SUPPLY-3', 'van', 'maintenance', 4000, 18, 10, 0, 0, 37.7599, -122.3894, 'Central Warehouse Depot - Bay 4', 'Unassigned', 'N/A', '[]'::jsonb, 45, 60)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.inventory_items (
  sku, category, name, description, quantity, unit, min_threshold, max_capacity, location, cost_per_unit
) VALUES
  ('INV-MED-001', 'medical', 'Trauma Kit (Advanced)', 'Complete trauma response kit with tourniquets, chest seals, and bandages', 45, 'kits', 20, 100, 'Warehouse A - Bay 1', 285.00),
  ('INV-MED-002', 'medical', 'IV Fluid - Normal Saline 1L', 'Sterile 0.9% sodium chloride for IV administration', 180, 'bags', 100, 500, 'Warehouse A - Bay 2', 3.50),
  ('INV-MED-003', 'medical', 'Oxygen Mask (Adult)', 'Non-rebreather oxygen masks with tubing', 85, 'units', 50, 200, 'Warehouse A - Bay 3', 4.25),
  ('INV-MED-004', 'medical', 'Burn Dressing Kit', 'Water Jel burn dressings assorted sizes', 32, 'kits', 25, 75, 'Warehouse A - Bay 3', 45.00),
  ('INV-MED-007', 'medical', 'Blood Product - O Negative', 'Universal donor packed red blood cells', 8, 'units', 10, 20, 'Cold Storage - Unit 1', 450.00),
  ('INV-FOOD-001', 'food', 'MRE Meal (Complete)', 'Meals Ready to Eat - 1200 calorie complete meal', 2500, 'meals', 1000, 5000, 'Warehouse C - Bay 1', 12.50),
  ('INV-WATER-001', 'water', 'Bottled Water (500ml)', 'Sealed spring water bottles - 24 per case', 800, 'cases', 300, 2000, 'Warehouse C - Bay 4', 4.80),
  ('INV-WATER-002', 'water', 'Water Purification Tablets', 'Chlorine dioxide tablets - 50 per bottle', 200, 'bottles', 100, 500, 'Warehouse C - Bay 5', 14.50),
  ('INV-SHELTER-001', 'shelter', 'Emergency Blanket (Mylar)', 'Heat-reflective emergency blankets - 50 per case', 60, 'cases', 30, 150, 'Warehouse D - Bay 2', 85.00),
  ('INV-SHELTER-002', 'shelter', 'Pop-Up Shelter (10-person)', 'Rapid deployment shelter with floor', 25, 'units', 15, 50, 'Warehouse D - Bay 3', 320.00),
  ('INV-EQUIP-001', 'equipment', 'Jaws of Life (Combi-tool)', 'Hydraulic spreader/cutter combination tool', 6, 'units', 4, 12, 'Warehouse B - Bay 2', 12500.00),
  ('INV-EQUIP-003', 'equipment', 'Portable Generator (20kW)', 'Diesel generator with trailer mount', 12, 'units', 8, 20, 'Warehouse E - Bay 1', 8500.00),
  ('INV-EQUIP-007', 'equipment', 'Chemical Suit (Level A)', 'Fully encapsulating vapor-protective suit', 20, 'suits', 12, 40, 'Warehouse B - Bay 1', 1850.00),
  ('INV-EQUIP-008', 'equipment', 'Submersible Pump (6")', 'High-volume dewatering pump', 10, 'units', 6, 20, 'Warehouse E - Bay 3', 3200.00),
  ('INV-FUEL-001', 'fuel', 'Diesel Fuel (Gallons)', 'Ultra-low sulfur diesel for generators and vehicles', 5000, 'gallons', 2000, 10000, 'Fuel Depot - Tank 1', 4.25),
  ('INV-COMM-001', 'communication', 'Satellite Phone', 'Iridium 9575 with solar charger', 25, 'units', 15, 40, 'Warehouse F - Bay 1', 1400.00)
ON CONFLICT (sku) DO NOTHING;

INSERT INTO public.emergency_requests (
  code, title, description, severity, status,
  location_address, location_zone, location_lat, location_lng,
  affected_population, required_supplies, contact_name, contact_phone, contact_organization
) VALUES
  (
    'EMR-2026-001',
    'Multi-vehicle collision on Highway 101',
    'Major pileup involving 6 vehicles with multiple trapped victims. Requires heavy rescue equipment and medical trauma triage.',
    'critical',
    'in-progress',
    'US-101 & Cesar Chavez St, San Francisco, CA 94103',
    'Zone Alpha - Downtown',
    37.7749, -122.4194,
    18,
    '[{"category":"medical","item":"Trauma Kit (Advanced)","quantity":12,"unit":"kits","priority":"high"},{"category":"medical","item":"IV Fluid - Normal Saline 1L","quantity":24,"unit":"bags","priority":"high"},{"category":"equipment","item":"Jaws of Life (Combi-tool)","quantity":2,"unit":"units","priority":"high"}]'::jsonb,
    'Dispatcher Maria Santos', '+1-415-555-0147', 'SF Fire Dept - Station 8'
  ),
  (
    'EMR-2026-002',
    'Chemical spill at industrial facility',
    'Tanker truck rupture releasing hydrochloric acid near Pier 94. Evacuation radius 500m. Containment and medical decon support requested.',
    'serious',
    'pending',
    'Pier 94, San Francisco, CA 94124',
    'Zone Bravo - Industrial',
    37.7349, -122.3894,
    45,
    '[{"category":"equipment","item":"Chemical Suit (Level A)","quantity":8,"unit":"suits","priority":"high"},{"category":"medical","item":"Oxygen Mask (Adult)","quantity":20,"unit":"units","priority":"high"}]'::jsonb,
    'Hazmat Officer Rodriguez', '+1-415-555-0389', 'SF Hazmat Unit'
  ),
  (
    'EMR-2026-003',
    'Trench collapse at construction site',
    'Deep excavation collapse trapping 3 workers. Shoring equipment, oxygen monitoring, and trauma support requested.',
    'serious',
    'pending',
    'Van Ness Ave & Geary Blvd, San Francisco, CA 94102',
    'Zone Alpha - Downtown',
    37.7649, -122.4294,
    12,
    '[{"category":"medical","item":"Trauma Kit (Advanced)","quantity":6,"unit":"kits","priority":"high"},{"category":"communication","item":"Satellite Phone","quantity":2,"unit":"units","priority":"medium"}]'::jsonb,
    'Squad Lead Thompson', '+1-415-555-0834', 'SF USAR Task Force'
  ),
  (
    'EMR-2026-004',
    'Power substation outage & backup failure',
    'Transformer fault affecting critical hospital feeders and neighborhood cooling centers. Portable generators and diesel fuel required.',
    'warning',
    'dispatched',
    'Hunters Point Substation, San Francisco, CA 94124',
    'Zone Bravo - Industrial',
    37.7299, -122.3994,
    450,
    '[{"category":"equipment","item":"Portable Generator (20kW)","quantity":4,"unit":"units","priority":"high"},{"category":"fuel","item":"Diesel Fuel (Gallons)","quantity":500,"unit":"gallons","priority":"high"}]'::jsonb,
    'PG&E Emergency Ops', '+1-415-555-0945', 'Pacific Gas & Electric'
  ),
  (
    'EMR-2026-005',
    'Water main break near hospital district',
    '36-inch main rupture flooding basement levels near medical campus. Dewatering pumps and potable water reserves needed.',
    'critical',
    'in-progress',
    'Parnassus Ave & 5th Ave, San Francisco, CA 94143',
    'Zone Echo - Medical',
    37.7699, -122.4594,
    300,
    '[{"category":"equipment","item":"Submersible Pump (6\")","quantity":4,"unit":"units","priority":"high"},{"category":"water","item":"Bottled Water (500ml)","quantity":120,"unit":"cases","priority":"high"}]'::jsonb,
    'Dr. Walsh', '+1-415-555-1056', 'UCSF Medical Center'
  )
ON CONFLICT (code) DO NOTHING;

-- Link sample assigned vehicles and initial simulated delivery
UPDATE public.emergency_requests e
SET assigned_vehicle_id = v.id, dispatched_at = now() - interval '25 minutes'
FROM public.vehicles v
WHERE e.code = 'EMR-2026-001' AND v.code = 'VEH-003' AND e.assigned_vehicle_id IS NULL;

UPDATE public.emergency_requests e
SET assigned_vehicle_id = v.id, dispatched_at = now() - interval '15 minutes'
FROM public.vehicles v
WHERE e.code = 'EMR-2026-005' AND v.code = 'VEH-002' AND e.assigned_vehicle_id IS NULL;

INSERT INTO public.relief_assignments (
  code, emergency_id, vehicle_id, status, allocated_supplies,
  pickup_name, pickup_lat, pickup_lng, dropoff_name, dropoff_lat, dropoff_lng,
  suggested_route, distance_km, estimated_duration_min, approved_by, notes
)
SELECT
  'DLV-2026-001',
  e.id,
  v.id,
  'en-route',
  '[{"itemName":"Trauma Kit (Advanced)","quantity":12,"unit":"kits"},{"itemName":"Jaws of Life (Combi-tool)","quantity":2,"unit":"units"}]'::jsonb,
  'Central Warehouse Depot', 37.7599, -122.3894,
  e.location_address, e.location_lat, e.location_lng,
  'SIMULATED ESTIMATE: Central Depot -> I-280 N -> US-101 Exit 431',
  8.5,
  22,
  'Command Operator (Seed)',
  'Initial synthetic seed dispatch record'
FROM public.emergency_requests e
JOIN public.vehicles v ON v.code = 'VEH-003'
WHERE e.code = 'EMR-2026-001'
ON CONFLICT (code) DO NOTHING;
