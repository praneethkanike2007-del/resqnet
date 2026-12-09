-- ============================================================================
-- Migration 002: Atomic Relief Assignment & Inventory Deduction RPC
--
-- Purpose:
-- 1. Guarantees single-transaction atomicity across:
--    - Row-level locking (FOR UPDATE) on emergency_requests, agent_runs,
--      vehicles, and inventory_items (locked in sorted UUID order to prevent
--      deadlocks under concurrent approvals).
--    - Negative-stock prevention (raises INSUFFICIENT_STOCK and rolls back).
--    - Duplicate approval prevention (unique partial index on agent_run_id
--      plus status guards on emergency_requests, vehicles, and agent_runs).
-- 2. Preserves all existing schema tables, constraints, and seeded data.
--
-- Run this migration in your Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. Prevent duplicate relief_assignments for the same AI agent run
CREATE UNIQUE INDEX IF NOT EXISTS idx_relief_assignments_unique_agent_run
  ON public.relief_assignments(agent_run_id)
  WHERE agent_run_id IS NOT NULL;

-- 2. Atomic approval RPC
CREATE OR REPLACE FUNCTION public.approve_relief_assignment(
  p_emergency_id uuid,
  p_vehicle_id uuid DEFAULT NULL,
  p_agent_run_id uuid DEFAULT NULL,
  p_allocations jsonb DEFAULT '[]'::jsonb,
  p_pickup_name text DEFAULT 'Central Warehouse Depot',
  p_pickup_lat double precision DEFAULT 37.7599,
  p_pickup_lng double precision DEFAULT -122.3894,
  p_suggested_route text DEFAULT NULL,
  p_distance_km numeric DEFAULT 5,
  p_estimated_duration_min integer DEFAULT 20,
  p_approved_by text DEFAULT 'Command Operator',
  p_notes text DEFAULT 'Approved via ResQNet AI Coordination Workflow (Simulated Logistics)'
)
RETURNS public.relief_assignments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_emergency public.emergency_requests%ROWTYPE;
  v_vehicle public.vehicles%ROWTYPE;
  v_agent_run public.agent_runs%ROWTYPE;
  v_inv public.inventory_items%ROWTYPE;
  v_assignment public.relief_assignments%ROWTYPE;
  v_req record;
  v_allocated_supplies jsonb := '[]'::jsonb;
  v_now timestamptz := now();
  v_eta timestamptz;
  v_code text;
  v_item_count integer := 0;
BEGIN
  -- Validate allocations array
  IF p_allocations IS NULL OR jsonb_typeof(p_allocations) <> 'array' OR jsonb_array_length(p_allocations) = 0 THEN
    RAISE EXCEPTION 'VALIDATION: At least one supply allocation is required.';
  END IF;

  -- Lock emergency row to prevent concurrent duplicate dispatch
  SELECT * INTO v_emergency
  FROM public.emergency_requests
  WHERE id = p_emergency_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: Emergency request % was not found.', p_emergency_id;
  END IF;

  IF v_emergency.status IN ('dispatched', 'resolved', 'cancelled') THEN
    RAISE EXCEPTION 'DUPLICATE_APPROVAL: Emergency % is already "%" and cannot be re-dispatched.', v_emergency.code, v_emergency.status;
  END IF;

  -- Lock and check agent_run if provided
  IF p_agent_run_id IS NOT NULL THEN
    SELECT * INTO v_agent_run
    FROM public.agent_runs
    WHERE id = p_agent_run_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'NOT_FOUND: Agent run % was not found.', p_agent_run_id;
    END IF;

    IF v_agent_run.status = 'approved' THEN
      RAISE EXCEPTION 'DUPLICATE_APPROVAL: AI coordination run % has already been approved.', p_agent_run_id;
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.relief_assignments WHERE agent_run_id = p_agent_run_id
    ) THEN
      RAISE EXCEPTION 'DUPLICATE_APPROVAL: A relief assignment already exists for AI run %.', p_agent_run_id;
    END IF;
  END IF;

  -- Lock and verify vehicle if provided
  IF p_vehicle_id IS NOT NULL THEN
    SELECT * INTO v_vehicle
    FROM public.vehicles
    WHERE id = p_vehicle_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'NOT_FOUND: Vehicle % was not found.', p_vehicle_id;
    END IF;

    IF v_vehicle.status <> 'available' THEN
      RAISE EXCEPTION 'CONFLICT: Vehicle % is currently "%" and cannot be dispatched.', v_vehicle.callsign, v_vehicle.status;
    END IF;
  END IF;

  -- Lock & deduct inventory items in deterministic UUID order to prevent deadlocks
  FOR v_req IN
    SELECT
      (elem->>'inventoryItemId')::uuid AS item_id,
      SUM((elem->>'quantity')::integer) AS total_qty,
      MIN((elem->>'quantity')::integer) AS min_qty,
      COUNT(*) AS dup_count
    FROM jsonb_array_elements(p_allocations) AS elem
    GROUP BY (elem->>'inventoryItemId')::uuid
    ORDER BY (elem->>'inventoryItemId')::uuid ASC
  LOOP
    v_item_count := v_item_count + 1;

    IF v_req.dup_count > 1 THEN
      RAISE EXCEPTION 'VALIDATION: Duplicate inventory item % in allocation request.', v_req.item_id;
    END IF;

    IF v_req.min_qty IS NULL OR v_req.total_qty IS NULL OR v_req.total_qty <= 0 THEN
      RAISE EXCEPTION 'VALIDATION: Allocation quantities must be positive integers.';
    END IF;

    SELECT * INTO v_inv
    FROM public.inventory_items
    WHERE id = v_req.item_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'NOT_FOUND: Inventory item % was not found.', v_req.item_id;
    END IF;

    IF v_inv.quantity < v_req.total_qty THEN
      RAISE EXCEPTION 'INSUFFICIENT_STOCK: Insufficient stock for % (requested %, available %).', v_inv.name, v_req.total_qty, v_inv.quantity;
    END IF;

    UPDATE public.inventory_items
    SET quantity = quantity - v_req.total_qty
    WHERE id = v_inv.id;

    v_allocated_supplies := v_allocated_supplies || jsonb_build_array(
      jsonb_build_object(
        'inventoryItemId', v_inv.id,
        'sku', v_inv.sku,
        'category', v_inv.category,
        'itemName', v_inv.name,
        'quantity', v_req.total_qty,
        'unit', v_inv.unit,
        'priority', 'high'
      )
    );
  END LOOP;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION 'VALIDATION: At least one valid supply allocation is required.';
  END IF;

  v_eta := v_now + make_interval(mins => GREATEST(1, COALESCE(p_estimated_duration_min, 20)));
  v_code := 'DLV-' || to_char(v_now AT TIME ZONE 'UTC', 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.relief_assignments (
    code,
    emergency_id,
    vehicle_id,
    agent_run_id,
    status,
    allocated_supplies,
    pickup_name,
    pickup_lat,
    pickup_lng,
    dropoff_name,
    dropoff_lat,
    dropoff_lng,
    suggested_route,
    distance_km,
    estimated_duration_min,
    scheduled_at,
    picked_up_at,
    eta,
    approved_by,
    notes
  ) VALUES (
    v_code,
    v_emergency.id,
    CASE WHEN p_vehicle_id IS NOT NULL THEN v_vehicle.id ELSE NULL END,
    p_agent_run_id,
    'en-route',
    v_allocated_supplies,
    COALESCE(NULLIF(trim(p_pickup_name), ''), 'Central Warehouse Depot'),
    COALESCE(p_pickup_lat, 37.7599),
    COALESCE(p_pickup_lng, -122.3894),
    v_emergency.location_address,
    v_emergency.location_lat,
    v_emergency.location_lng,
    p_suggested_route,
    GREATEST(0, COALESCE(p_distance_km, 5)),
    GREATEST(1, COALESCE(p_estimated_duration_min, 20)),
    v_now,
    v_now,
    v_eta,
    COALESCE(NULLIF(trim(p_approved_by), ''), 'Command Operator'),
    COALESCE(NULLIF(trim(p_notes), ''), 'Approved via ResQNet AI Coordination Workflow (Simulated Logistics)')
  )
  RETURNING * INTO v_assignment;

  UPDATE public.emergency_requests
  SET
    status = 'dispatched',
    assigned_vehicle_id = CASE WHEN p_vehicle_id IS NOT NULL THEN v_vehicle.id ELSE assigned_vehicle_id END,
    dispatched_at = v_now
  WHERE id = v_emergency.id;

  IF p_vehicle_id IS NOT NULL THEN
    UPDATE public.vehicles
    SET
      status = 'dispatched',
      assigned_emergency_id = v_emergency.id
    WHERE id = v_vehicle.id;
  END IF;

  IF p_agent_run_id IS NOT NULL THEN
    UPDATE public.agent_runs
    SET status = 'approved'
    WHERE id = p_agent_run_id;
  END IF;

  RETURN v_assignment;
END;
$$;

-- Restrict RPC execution strictly to privileged server role (no anon execution)
REVOKE ALL ON FUNCTION public.approve_relief_assignment(
  uuid, uuid, uuid, jsonb, text, double precision, double precision, text, numeric, integer, text, text
) FROM PUBLIC, anon;
