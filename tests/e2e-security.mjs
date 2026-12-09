/**
 * ResQNet AI — End-to-End Security, Atomic Transaction & Workflow Test Suite
 *
 * Safe isolated test harness:
 * - Spawns a temporary local production Next.js server on port 3098.
 * - Creates strictly isolated TEST-* records and removes them in finally {}.
 * - Never modifies existing demonstration rows.
 * - Never prints secret values.
 */

import fs from 'fs';
import crypto from 'crypto';
import { spawn } from 'child_process';
import { createClient } from '@supabase/supabase-js';

const PORT = 3098;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const TEST_PREFIX = `TEST-${Date.now()}`;

function loadEnvLocal() {
  const env = {};
  if (!fs.existsSync('.env.local')) return env;
  const raw = fs.readFileSync('.env.local', 'utf8').replace(/^\uFEFF/, '');
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=(.*)$/);
    if (m) env[m[1]] = m[2].trim();
  }
  return env;
}

const fileEnv = loadEnvLocal();
const testAccessCode =
  fileEnv.OPERATOR_ACCESS_CODE || `TEST-OP-${crypto.randomBytes(8).toString('hex')}`;
const testSessionSecret =
  fileEnv.AUTH_SESSION_SECRET || crypto.randomBytes(24).toString('hex');

const results = [];
function record(name, passed, detail) {
  results.push({ name, passed, detail });
  const tag = passed ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${name}${detail ? ` — ${detail}` : ''}`);
}

async function waitForServer() {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch(`${BASE_URL}/api/auth/session`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('Test server failed to start on port ' + PORT);
}

async function main() {
  if (!fs.existsSync('.next')) {
    throw new Error('Missing .next build output. Run "npm run build" before running E2E tests.');
  }

  const srv = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], {
    stdio: 'ignore',
    env: {
      ...process.env,
      ...fileEnv,
      OPERATOR_ACCESS_CODE: testAccessCode,
      AUTH_SESSION_SECRET: testSessionSecret,
    },
  });

  const supabase =
    fileEnv.SUPABASE_URL && fileEnv.SUPABASE_SECRET_KEY
      ? createClient(fileEnv.SUPABASE_URL, fileEnv.SUPABASE_SECRET_KEY, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null;

  const createdEmergencyIds = [];
  const createdInventoryIds = [];
  const createdVehicleIds = [];
  const createdAssignmentIds = [];
  const createdAgentRunIds = [];

  try {
    await waitForServer();

    // 1. Unauthorized API checks (expect 401)
    const unauthTargets = [
      ['POST', '/api/emergencies', { title: 'x' }],
      ['PATCH', '/api/inventory', { id: 'x', quantity: 1 }],
      ['POST', '/api/assignments', { emergencyId: 'x', allocations: [] }],
      ['POST', '/api/ai/coordinate', { emergencyId: 'x' }],
      ['GET', '/api/assignments', null],
      ['GET', '/api/ai/coordinate', null],
    ];

    for (const [method, path, body] of unauthTargets) {
      const r = await fetch(`${BASE_URL}${path}`, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      record(
        `Unauthorized ${method} ${path} -> 401`,
        r.status === 401,
        `status=${r.status}`
      );
    }

    // 2. Wrong operator access code -> 401
    const badLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessCode: 'WRONG-CODE-000', operatorName: 'Tester' }),
    });
    record('Invalid access code -> 401', badLogin.status === 401, `status=${badLogin.status}`);

    // 3. Valid operator login -> 200 + HttpOnly cookie
    const goodLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessCode: testAccessCode, operatorName: 'E2E Test Operator' }),
    });
    const setCookieHeader = goodLogin.headers.get('set-cookie') || '';
    const cookiePair = setCookieHeader.split(';')[0];
    record(
      'Valid operator login -> 200 + HttpOnly cookie',
      goodLogin.status === 200 &&
        setCookieHeader.toLowerCase().includes('httponly') &&
        cookiePair.startsWith('resqnet_operator_session='),
      `status=${goodLogin.status}`
    );

    // 4. Cross-origin cookie request -> 403 Forbidden
    const csrfRes = await fetch(`${BASE_URL}/api/emergencies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookiePair,
        Origin: 'https://untrusted.example.com',
      },
      body: JSON.stringify({ title: 'Cross-origin test' }),
    });
    record(
      'Cross-origin state-changing request -> 403',
      csrfRes.status === 403,
      `status=${csrfRes.status}`
    );

    if (!supabase) {
      record('Supabase credentials available for DB tests', false, 'Missing env vars');
      return;
    }

    // 5. Emergency creation & retrieval using isolated TEST record
    const createEmrRes = await fetch(`${BASE_URL}/api/emergencies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookiePair,
      },
      body: JSON.stringify({
        title: `${TEST_PREFIX} Substation Coolant Leak`,
        description: 'Isolated automated E2E test emergency scenario for verification.',
        severity: 'serious',
        locationAddress: '999 Test Corridor, San Francisco, CA 94107',
        locationZone: 'Zone Bravo - Industrial',
        locationLat: 37.75,
        locationLng: -122.39,
        affectedPopulation: 15,
        requiredSupplies: [
          {
            category: 'equipment',
            item: `${TEST_PREFIX} Test Pump`,
            quantity: 3,
            unit: 'units',
            priority: 'high',
          },
          {
            category: 'medical',
            item: `${TEST_PREFIX} Test Kit`,
            quantity: 4,
            unit: 'kits',
            priority: 'high',
          },
        ],
        contactName: 'E2E Harness',
        contactPhone: '+1-415-555-0000',
      }),
    });
    const createEmrJson = await createEmrRes.json();
    const emr1 = createEmrJson.emergency;
    if (emr1?.id) createdEmergencyIds.push(emr1.id);

    const listEmrRes = await fetch(`${BASE_URL}/api/emergencies`);
    const listEmrJson = await listEmrRes.json();
    const foundEmr1 = Array.isArray(listEmrJson.emergencies)
      ? listEmrJson.emergencies.some((e) => e.id === emr1?.id)
      : false;
    record(
      'Emergency creation & retrieval',
      createEmrRes.status === 201 && foundEmr1,
      `create=${createEmrRes.status}, retrieved=${foundEmr1}`
    );

    // Seed isolated TEST inventory items & TEST vehicles directly for non-destructive testing
    const { data: testInvRows, error: testInvErr } = await supabase
      .from('inventory_items')
      .insert([
        {
          sku: `${TEST_PREFIX}-INV-A`,
          category: 'equipment',
          name: `${TEST_PREFIX} Test Pump`,
          description: 'Isolated E2E test item A',
          quantity: 10,
          unit: 'units',
          min_threshold: 2,
          max_capacity: 50,
          location: 'Test Bay 1',
          cost_per_unit: 100,
        },
        {
          sku: `${TEST_PREFIX}-INV-B`,
          category: 'medical',
          name: `${TEST_PREFIX} Test Kit`,
          description: 'Isolated E2E test item B',
          quantity: 6,
          unit: 'kits',
          min_threshold: 1,
          max_capacity: 30,
          location: 'Test Bay 2',
          cost_per_unit: 50,
        },
      ])
      .select('*');

    if (testInvErr || !testInvRows || testInvRows.length !== 2) {
      throw new Error(`Failed to create isolated test inventory: ${testInvErr?.message}`);
    }
    const itemA = testInvRows[0];
    const itemB = testInvRows[1];
    createdInventoryIds.push(itemA.id, itemB.id);

    const { data: testVehRows, error: testVehErr } = await supabase
      .from('vehicles')
      .insert([
        {
          code: `${TEST_PREFIX}-VEH-1`,
          callsign: `${TEST_PREFIX}-UNIT-1`,
          type: 'truck',
          status: 'available',
          capacity_weight_kg: 10000,
          capacity_volume_m3: 30,
          capacity_passengers: 4,
          location_lat: 37.76,
          location_lng: -122.39,
          location_address: 'Test Depot',
          driver_name: 'Test Driver',
          driver_contact: '+1-415-555-0001',
          fuel_level: 95,
          average_speed_kmh: 55,
        },
      ])
      .select('*');

    if (testVehErr || !testVehRows?.[0]) {
      throw new Error(`Failed to create isolated test vehicle: ${testVehErr?.message}`);
    }
    const veh1 = testVehRows[0];
    createdVehicleIds.push(veh1.id);

    // 6. Inventory update via PATCH /api/inventory
    const patchInvRes = await fetch(`${BASE_URL}/api/inventory`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookiePair,
      },
      body: JSON.stringify({ id: itemA.id, quantity: 12 }),
    });
    const patchInvJson = await patchInvRes.json();
    record(
      'Inventory update via PATCH /api/inventory',
      patchInvRes.status === 200 && patchInvJson.item?.quantity === 12,
      `status=${patchInvRes.status}, newQty=${patchInvJson.item?.quantity}`
    );

    // 7. Gemini 4-agent coordination workflow
    const aiRes = await fetch(`${BASE_URL}/api/ai/coordinate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookiePair,
      },
      body: JSON.stringify({ emergencyId: emr1.id }),
    });
    const aiJson = await aiRes.json();
    const run = aiJson.agentRun;
    if (run?.id) createdAgentRunIds.push(run.id);

    const hasAllFourAgents = Boolean(
      run?.disasterAnalystOutput &&
        run?.supplyManagerOutput &&
        run?.logisticsPlannerOutput &&
        run?.safetyMonitorOutput &&
        run?.consolidatedPlan?.requiresHumanApproval === true
    );
    record(
      'Gemini 4-agent coordination workflow',
      aiRes.status === 200 && hasAllFourAgents,
      aiRes.ok ? `runId=${run?.id}, model=${run?.modelName}` : `status=${aiRes.status} ${aiJson.error}`
    );

    // 8. Multi-item rollback test (Item A valid=2, Item B over-allocated=99 -> must fail & roll back Item A!)
    const { data: rbEmr } = await supabase
      .from('emergency_requests')
      .insert({
        code: `${TEST_PREFIX}-EMR-RB`,
        title: `${TEST_PREFIX} Rollback Verification Incident`,
        description: 'Tests atomic rollback when second item has insufficient stock.',
        severity: 'warning',
        status: 'pending',
        location_address: '100 Rollback Way, San Francisco, CA',
        location_zone: 'Zone Alpha - Downtown',
        location_lat: 37.77,
        location_lng: -122.41,
        affected_population: 5,
        contact_name: 'E2E Harness',
        contact_phone: '+1-415-555-0002',
      })
      .select('*')
      .single();
    if (rbEmr?.id) createdEmergencyIds.push(rbEmr.id);

    const rollbackRes = await fetch(`${BASE_URL}/api/assignments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookiePair,
      },
      body: JSON.stringify({
        emergencyId: rbEmr.id,
        vehicleId: null,
        allocations: [
          { inventoryItemId: itemA.id, quantity: 2 },
          { inventoryItemId: itemB.id, quantity: 99 },
        ],
        pickupName: 'Test Depot',
        distanceKm: 4,
        estimatedDurationMin: 15,
      }),
    });
    const rollbackJson = await rollbackRes.json();

    const { data: postRbInv } = await supabase
      .from('inventory_items')
      .select('id, quantity')
      .in('id', [itemA.id, itemB.id]);
    const qtyAAfterRb = postRbInv?.find((r) => r.id === itemA.id)?.quantity;
    const qtyBAfterRb = postRbInv?.find((r) => r.id === itemB.id)?.quantity;

    record(
      'Failure & atomic rollback on insufficient stock',
      rollbackRes.status === 400 && qtyAAfterRb === 12 && qtyBAfterRb === 6,
      `status=${rollbackRes.status}, qtyA=${qtyAAfterRb} (expected 12), qtyB=${qtyBAfterRb} (expected 6), err=${rollbackJson.error}`
    );

    // 9. Multi-item atomic approval & stock deduction (Item A: 12->9, Item B: 6->4)
    const approveRes = await fetch(`${BASE_URL}/api/assignments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookiePair,
      },
      body: JSON.stringify({
        emergencyId: emr1.id,
        vehicleId: veh1.id,
        agentRunId: run?.id ?? null,
        allocations: [
          { inventoryItemId: itemA.id, quantity: 3 },
          { inventoryItemId: itemB.id, quantity: 2 },
        ],
        pickupName: 'Test Depot',
        suggestedRoute: 'SIMULATED ESTIMATE: Test Route',
        distanceKm: 5.2,
        estimatedDurationMin: 14,
      }),
    });
    const approveJson = await approveRes.json();
    if (approveJson.assignment?.id) createdAssignmentIds.push(approveJson.assignment.id);

    const { data: postAppInv } = await supabase
      .from('inventory_items')
      .select('id, quantity')
      .in('id', [itemA.id, itemB.id]);
    const qtyAAfterApp = postAppInv?.find((r) => r.id === itemA.id)?.quantity;
    const qtyBAfterApp = postAppInv?.find((r) => r.id === itemB.id)?.quantity;

    record(
      'Assignment approval & atomic multi-item stock deduction',
      approveRes.status === 201 && qtyAAfterApp === 9 && qtyBAfterApp === 4,
      `status=${approveRes.status}, qtyA=${qtyAAfterApp} (expected 9), qtyB=${qtyBAfterApp} (expected 4)`
    );

    // 10. Duplicate approval prevention -> 409
    const dupRes = await fetch(`${BASE_URL}/api/assignments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookiePair,
      },
      body: JSON.stringify({
        emergencyId: emr1.id,
        vehicleId: null,
        agentRunId: run?.id ?? null,
        allocations: [{ inventoryItemId: itemA.id, quantity: 1 }],
        pickupName: 'Test Depot',
        distanceKm: 5.2,
        estimatedDurationMin: 14,
      }),
    });
    const { data: postDupInv } = await supabase
      .from('inventory_items')
      .select('quantity')
      .eq('id', itemA.id)
      .single();
    record(
      'Duplicate approval prevention -> 409 & zero deduction',
      dupRes.status === 409 && postDupInv?.quantity === 9,
      `status=${dupRes.status}, qtyA=${postDupInv?.quantity}`
    );

    // 11. Concurrent approval attempts on rbEmr -> exactly 1 succeeds, 1 conflicts
    const [c1, c2] = await Promise.all([
      fetch(`${BASE_URL}/api/assignments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookiePair },
        body: JSON.stringify({
          emergencyId: rbEmr.id,
          vehicleId: null,
          allocations: [{ inventoryItemId: itemA.id, quantity: 1 }],
          pickupName: 'Test Depot',
          distanceKm: 2,
          estimatedDurationMin: 10,
        }),
      }),
      fetch(`${BASE_URL}/api/assignments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookiePair },
        body: JSON.stringify({
          emergencyId: rbEmr.id,
          vehicleId: null,
          allocations: [{ inventoryItemId: itemA.id, quantity: 1 }],
          pickupName: 'Test Depot',
          distanceKm: 2,
          estimatedDurationMin: 10,
        }),
      }),
    ]);
    const c1Json = await c1.json();
    const c2Json = await c2.json();
    if (c1Json.assignment?.id) createdAssignmentIds.push(c1Json.assignment.id);
    if (c2Json.assignment?.id) createdAssignmentIds.push(c2Json.assignment.id);
    const statuses = [c1.status, c2.status].sort();
    record(
      'Concurrent approval locking (1x 201, 1x 409)',
      statuses[0] === 201 && statuses[1] === 409,
      `statuses=${statuses.join(',')}`
    );

    // 12. Rate-limiting check on auth-login (exceed 10 requests in window -> 429)
    let got429 = false;
    for (let i = 0; i < 12; i++) {
      const rlRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessCode: 'WRONG', operatorName: 'RateTest' }),
      });
      if (rlRes.status === 429) {
        got429 = true;
        break;
      }
    }
    record('Rate-limited API requests -> 429', got429, `triggered429=${got429}`);
  } finally {
    // Cleanup strictly only TEST-created records
    if (supabase) {
      if (createdAssignmentIds.length > 0) {
        await supabase.from('relief_assignments').delete().in('id', createdAssignmentIds);
      }
      if (createdAgentRunIds.length > 0) {
        await supabase.from('agent_runs').delete().in('id', createdAgentRunIds);
      }
      if (createdEmergencyIds.length > 0) {
        await supabase.from('emergency_requests').delete().in('id', createdEmergencyIds);
      }
      if (createdVehicleIds.length > 0) {
        await supabase.from('vehicles').delete().in('id', createdVehicleIds);
      }
      if (createdInventoryIds.length > 0) {
        await supabase.from('inventory_items').delete().in('id', createdInventoryIds);
      }
    }
    srv.kill('SIGTERM');
  }

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.filter((r) => !r.passed).length;
  console.log(`\nSUMMARY: ${passedCount} passed, ${failedCount} failed`);
  if (failedCount > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('TEST RUNNER FATAL ERROR:', err.message);
  process.exit(1);
});
