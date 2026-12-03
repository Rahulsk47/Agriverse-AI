import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { eq } from 'drizzle-orm';
import { createStandaloneExpressApp } from '../app.ts';
import { agriRepository, DEFAULT_DEMO_USER_UID } from '../repositories/agriRepository.ts';
import { createSignedTestIdToken } from '../middleware/authenticate.ts';
import { db, closeDatabasePool } from '../../../src/db/index.ts';
import * as schema from '../../../src/db/schema.ts';

process.env.NODE_ENV = 'test';

async function withTestServer(
  fn: (baseUrl: string) => Promise<void>,
  options: { resetDemo?: boolean } = { resetDemo: true }
): Promise<void> {
  if (options.resetDemo) {
    await agriRepository.resetToSeedState();
  }
  const app = createStandaloneExpressApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

async function apiCall(
  baseUrl: string,
  path: string,
  options: {
    method?: string;
    token?: string;
    demoMode?: boolean;
    body?: unknown;
  } = {}
) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  } else if (options.demoMode) {
    headers['X-AgriVerse-Demo-Mode'] = 'true';
  }
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const json = (await res.json()) as {
    success: boolean;
    data?: any;
    error?: { code: string; message: string };
  };
  return { status: res.status, json };
}

test('1. Firebase ID Token Verification, Cloud SQL User/Profile Sync, Expired & Invalid Token Rejection', async () => {
  await withTestServer(async (baseUrl) => {
    const kaveriUid = `fb-kaveri-${Date.now()}`;
    const validToken = createSignedTestIdToken({
      uid: kaveriUid,
      email: 'kaveri.patil@agriverse.in',
      name: 'Kaveri Patil',
    });

    // 1a. Missing token -> 401
    const noTokenRes = await apiCall(baseUrl, '/profile');
    assert.equal(noTokenRes.status, 401);

    // 1b. Invalid signature token -> 401
    const tamperedToken = `${validToken}tampered`;
    const badSigRes = await apiCall(baseUrl, '/profile', { token: tamperedToken });
    assert.equal(badSigRes.status, 401);

    // 1c. Expired Firebase token -> 401 TOKEN_EXPIRED
    const expiredToken = createSignedTestIdToken({
      uid: kaveriUid,
      email: 'kaveri.patil@agriverse.in',
      exp: Math.floor(Date.now() / 1000) - 120,
    });
    const expiredRes = await apiCall(baseUrl, '/profile', { token: expiredToken });
    assert.equal(expiredRes.status, 401);
    assert.equal(expiredRes.json.error?.code, 'TOKEN_EXPIRED');

    // 1d. Valid token synchronizes user & profile in Cloud SQL
    const syncRes = await apiCall(baseUrl, '/auth/sync', {
      method: 'POST',
      token: validToken,
      body: {
        fullName: 'Kaveri Patil',
        phone: '+91 99001 11223',
        district: 'Mysuru',
        state: 'Karnataka',
      },
    });
    assert.equal(syncRes.status, 200);
    assert.equal(syncRes.json.data.authProvider, 'firebase');
    assert.equal(syncRes.json.data.profile.email, 'kaveri.patil@agriverse.in');
    assert.equal(syncRes.json.data.profile.district, 'Mysuru');

    // Verify row exists in Cloud SQL `users` and `profiles` tables directly
    const [dbUser] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.uid, kaveriUid));
    assert.ok(dbUser);
    assert.equal(dbUser.email, 'kaveri.patil@agriverse.in');

    // 1e. Update profile in Cloud SQL
    const patchRes = await apiCall(baseUrl, '/profile', {
      method: 'PATCH',
      token: validToken,
      body: { preferredLanguage: 'kn', roleTitle: 'Organic Orchardist' },
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.json.data.preferredLanguage, 'kn');
    assert.equal(patchRes.json.data.roleTitle, 'Organic Orchardist');
  });
});

test('2. Cloud SQL Persistence Across Server Restarts, Demo Mode Isolation, Sensor Ingestion & Irrigation Safety Lifecycle', async () => {
  const farmerUid = `fb-farmer-${Date.now()}`;
  const farmerToken = createSignedTestIdToken({
    uid: farmerUid,
    email: 'nandi.grower@agriverse.in',
    name: 'Nandi Hills Grower',
  });

  let createdFarmId = '';
  let createdFieldId = '';

  // Server Session 1: Create Farm, Field, Expense, Sensor Reading, Irrigation Command & Ack
  await withTestServer(async (baseUrl) => {
    const farmRes = await apiCall(baseUrl, '/farms', {
      method: 'POST',
      token: farmerToken,
      body: {
        name: 'Nandi Hills Drip Vineyard',
        location: 'Chikkaballapur Road',
        district: 'Chikkaballapur',
        state: 'Karnataka',
        totalAreaAcres: 14.0,
        cultivatedAreaAcres: 12.5,
        soilType: 'Red Loamy Soil',
        waterSource: 'Rainwater Harvesting Pond',
        reservoirLevelPct: 84,
      },
    });
    assert.equal(farmRes.status, 201);
    createdFarmId = farmRes.json.data.id as string;

    const fieldRes = await apiCall(baseUrl, `/farms/${createdFarmId}/fields`, {
      method: 'POST',
      token: farmerToken,
      body: {
        name: 'Block V1 — Export Grapes',
        zoneCode: 'Zone V1',
        sizeAcres: 4.5,
        cropType: 'Grapes (Thompson Seedless)',
        variety: 'Thompson Seedless',
        irrigationMethod: 'drip',
        soilMoistureVwcPct: 23.0,
        moistureThresholdLowPct: 26,
        moistureThresholdHighPct: 50,
        ambientTempC: 29.0,
        humidityPct: 55,
      },
    });
    assert.equal(fieldRes.status, 201);
    createdFieldId = fieldRes.json.data.id as string;

    // Expense persistence
    const expRes = await apiCall(baseUrl, `/farms/${createdFarmId}/expenses`, {
      method: 'POST',
      token: farmerToken,
      body: {
        fieldId: createdFieldId,
        cropName: 'Grapes (Thompson Seedless)',
        category: 'Fertilizer',
        description: 'Water-soluble NPK 19:19:19 drip fertigation',
        estimatedAmountInr: 12000,
        actualAmountInr: 11500,
        date: '2026-10-30',
      },
    });
    assert.equal(expRes.status, 201);

    // Sensor reading ingestion
    const ingestRes = await apiCall(baseUrl, '/sensors/readings', {
      method: 'POST',
      token: farmerToken,
      body: {
        farmId: createdFarmId,
        fieldId: createdFieldId,
        soilMoistureVwcPct: 21.5,
        temperatureC: 30.4,
        humidityPct: 52,
        waterLevelPct: 83,
        source: 'simulated',
      },
    });
    assert.equal(ingestRes.status, 201);

    // Irrigation command execution & acknowledgement
    const cmdRes = await apiCall(baseUrl, '/irrigation/command', {
      method: 'POST',
      token: farmerToken,
      body: {
        fieldId: createdFieldId,
        action: 'START_PUMP',
        durationMinutes: 30,
      },
    });
    assert.equal(cmdRes.status, 200);
    assert.equal(cmdRes.json.data.allowed, true);
    assert.equal(cmdRes.json.data.executionState, 'running');
    const commandId = cmdRes.json.data.command.id as string;

    const ackRes = await apiCall(baseUrl, `/commands/${commandId}/ack`, {
      method: 'POST',
      token: farmerToken,
      body: {
        ackStatus: 'acknowledged',
        details: 'Valve solenoid confirmed open at 2.1 bar',
      },
    });
    assert.equal(ackRes.status, 200);
    assert.equal(ackRes.json.data.ackStatus, 'acknowledged');

    // Verify command acknowledgement persisted in Cloud SQL `command_acknowledgements` table
    const ackRows = await db
      .select()
      .from(schema.commandAcknowledgements)
      .where(eq(schema.commandAcknowledgements.commandId, commandId));
    assert.ok(ackRows.length >= 1);
  });

  // Server Session 2 (Simulated Restart + Demo Reset):
  // Verify real farmer's data survives server restart AND survives Demo Mode reset!
  await withTestServer(
    async (baseUrl) => {
      // Demo Mode cannot access real farmer's farm
      const demoCrossAccess = await apiCall(baseUrl, `/farms/${createdFarmId}`, {
        demoMode: true,
      });
      assert.equal(demoCrossAccess.status, 403);

      // Real farmer still retrieves their persisted farm, field, expense, and sensor history from Cloud SQL
      const farmCheck = await apiCall(baseUrl, `/farms/${createdFarmId}`, {
        token: farmerToken,
      });
      assert.equal(farmCheck.status, 200);
      assert.equal(farmCheck.json.data.name, 'Nandi Hills Drip Vineyard');

      const summaryRes = await apiCall(baseUrl, `/farms/${createdFarmId}/finance/summary`, {
        token: farmerToken,
      });
      assert.equal(summaryRes.status, 200);
      assert.equal(summaryRes.json.data.totalActualExpensesInr, 11500);

      const histRes = await apiCall(baseUrl, `/fields/${createdFieldId}/sensors/history`, {
        token: farmerToken,
      });
      assert.equal(histRes.status, 200);
      assert.ok(histRes.json.data.length >= 2);

      // Offline device safety refusal persisted in Cloud SQL
      const devicesRes = await apiCall(baseUrl, `/farms/${createdFarmId}/devices`, {
        token: farmerToken,
      });
      const deviceId = devicesRes.json.data[0].id as string;

      await apiCall(baseUrl, `/devices/${deviceId}`, {
        method: 'PATCH',
        token: farmerToken,
        body: { status: 'offline' },
      });

      const blockedCmd = await apiCall(baseUrl, '/irrigation/command', {
        method: 'POST',
        token: farmerToken,
        body: {
          fieldId: createdFieldId,
          action: 'START_PUMP',
          durationMinutes: 25,
        },
      });
      assert.equal(blockedCmd.status, 200);
      assert.equal(blockedCmd.json.data.allowed, false);
      assert.equal(blockedCmd.json.data.executionState, 'device-not-connected');

      // Clean up test farmer's farm
      const delRes = await apiCall(baseUrl, `/farms/${createdFarmId}`, {
        method: 'DELETE',
        token: farmerToken,
      });
      assert.equal(delRes.status, 200);
    },
    { resetDemo: true }
  );
});

test('3. Cross-Farm Access Denial, RBAC Role Enforcement (Owner/Manager/Operator/Viewer), AI Persistence & Storage Security', async () => {
  await withTestServer(async (baseUrl) => {
    const ownerToken = createSignedTestIdToken({
      uid: DEFAULT_DEMO_USER_UID,
      email: 'ramesh.gowda@sahyadriagro.in',
      name: 'Ramesh Gowda',
    });

    const outsiderUid = `fb-outsider-${Date.now()}`;
    const outsiderToken = createSignedTestIdToken({
      uid: outsiderUid,
      email: 'outsider@otherfarm.in',
      name: 'Outsider Farmer',
    });

    // Cross-farm isolation: Outsider cannot view, edit, or command Farmer A's farm ('farm-sahyadri')
    const crossRead = await apiCall(baseUrl, '/farms/farm-sahyadri', { token: outsiderToken });
    assert.equal(crossRead.status, 403);

    const crossFields = await apiCall(baseUrl, '/farms/farm-sahyadri/fields', {
      token: outsiderToken,
    });
    assert.equal(crossFields.status, 403);

    const crossCmd = await apiCall(baseUrl, '/irrigation/command', {
      method: 'POST',
      token: outsiderToken,
      body: { fieldId: 'field-zone-a', action: 'START_PUMP', durationMinutes: 20 },
    });
    assert.equal(crossCmd.status, 403);

    // Create Viewer, Operator & Manager tokens and grant roles on 'farm-sahyadri'
    const viewerUid = `fb-viewer-${Date.now()}`;
    const viewerToken = createSignedTestIdToken({
      uid: viewerUid,
      email: 'viewer@sahyadriagro.in',
    });

    const operatorUid = `fb-operator-${Date.now()}`;
    const operatorToken = createSignedTestIdToken({
      uid: operatorUid,
      email: 'operator@sahyadriagro.in',
    });

    const grantViewer = await apiCall(baseUrl, '/farms/farm-sahyadri/memberships', {
      method: 'POST',
      token: ownerToken,
      body: { targetUserId: viewerUid, role: 'viewer' },
    });
    assert.equal(grantViewer.status, 201);

    const grantOperator = await apiCall(baseUrl, '/farms/farm-sahyadri/memberships', {
      method: 'POST',
      token: ownerToken,
      body: { targetUserId: operatorUid, role: 'operator' },
    });
    assert.equal(grantOperator.status, 201);

    // Viewer CAN read farm and fields
    const viewerRead = await apiCall(baseUrl, '/farms/farm-sahyadri', { token: viewerToken });
    assert.equal(viewerRead.status, 200);

    // Viewer CANNOT control equipment (403 Forbidden)
    const viewerCmd = await apiCall(baseUrl, '/irrigation/command', {
      method: 'POST',
      token: viewerToken,
      body: { fieldId: 'field-zone-a', action: 'START_PUMP', durationMinutes: 20 },
    });
    assert.equal(viewerCmd.status, 403);

    // Operator CAN control equipment (200 OK)
    const operatorCmd = await apiCall(baseUrl, '/irrigation/command', {
      method: 'POST',
      token: operatorToken,
      body: { fieldId: 'field-zone-a', action: 'START_PUMP', durationMinutes: 20 },
    });
    assert.equal(operatorCmd.status, 200);
    assert.equal(operatorCmd.json.data.allowed, true);

    // Operator CANNOT change farm memberships or delete the farm (403 Forbidden)
    const operatorMutateMembership = await apiCall(baseUrl, '/farms/farm-sahyadri/memberships', {
      method: 'POST',
      token: operatorToken,
      body: { targetUserId: viewerUid, role: 'manager' },
    });
    assert.equal(operatorMutateMembership.status, 403);

    const operatorDeleteFarm = await apiCall(baseUrl, '/farms/farm-sahyadri', {
      method: 'DELETE',
      token: operatorToken,
    });
    assert.equal(operatorDeleteFarm.status, 403);

    // AI Conversation Persistence in Cloud SQL
    const aiRes = await apiCall(baseUrl, '/ai/chat', {
      method: 'POST',
      token: ownerToken,
      body: {
        farmId: 'farm-sahyadri',
        fieldId: 'field-zone-a',
        prompt: 'Should I water my tomato field today?',
        language: 'en',
      },
    });
    assert.equal(aiRes.status, 200);
    assert.ok(aiRes.json.data.reply.length > 20);
    assert.ok(aiRes.json.data.conversationId);

    const convList = await apiCall(baseUrl, '/farms/farm-sahyadri/ai/conversations', {
      token: ownerToken,
    });
    assert.equal(convList.status, 200);
    assert.ok(convList.json.data.length >= 1);

    // Private Storage Upload & Cross-Farm Isolation in Cloud SQL
    const uploadRes = await apiCall(baseUrl, '/storage/upload', {
      method: 'POST',
      token: ownerToken,
      body: {
        bucketId: 'crop-images',
        farmId: 'farm-sahyadri',
        originalFilename: 'leaf_blight_sample.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 24500,
      },
    });
    assert.equal(uploadRes.status, 201);
    const fileId = uploadRes.json.data.id as string;

    // Outsider cannot read Farmer A's private storage file
    const outsiderFileRead = await apiCall(baseUrl, `/storage/${fileId}`, {
      token: outsiderToken,
    });
    assert.equal(outsiderFileRead.status, 403);

    // Authorized member (Viewer) can read the farm's storage file
    const viewerFileRead = await apiCall(baseUrl, `/storage/${fileId}`, {
      token: viewerToken,
    });
    assert.equal(viewerFileRead.status, 200);
  });

  await closeDatabasePool();
});
