import express, { Express, Router } from 'express';
import { profilesRouter } from './modules/profiles/profilesRouter.ts';
import { farmsRouter } from './modules/farms/farmsRouter.ts';
import { fieldsRouter } from './modules/fields/fieldsRouter.ts';
import { cropsRouter } from './modules/crops/cropsRouter.ts';
import { devicesRouter } from './modules/devices/devicesRouter.ts';
import { sensorsRouter } from './modules/sensors/sensorsRouter.ts';
import { irrigationRouter } from './modules/irrigation/irrigationRouter.ts';
import { schedulesRouter } from './modules/schedules/schedulesRouter.ts';
import { commandsRouter } from './modules/commands/commandsRouter.ts';
import { financeRouter } from './modules/finance/financeRouter.ts';
import { cropHealthRouter } from './modules/cropHealth/cropHealthRouter.ts';
import { weatherRouter } from './modules/weather/weatherRouter.ts';
import { aiRouter } from './modules/ai/aiRouter.ts';
import { notificationsRouter } from './modules/notifications/notificationsRouter.ts';
import { activityRouter } from './modules/activity/activityRouter.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { envConfig, isCloudSqlConfigured } from './config/env.ts';
import { mqttService } from './services/mqttService.ts';
import { aiService } from './services/aiService.ts';
import { agriRepository, DEFAULT_DEMO_USER_UID } from './repositories/agriRepository.ts';
import { checkDatabaseHealth } from '../../src/db/index.ts';

export function buildApiV1Router(): Router {
  const apiV1 = Router();

  // OpenAPI 3.1 Specification endpoint
  apiV1.get('/openapi.json', (_req, res) => {
    res.json({
      openapi: '3.1.0',
      info: {
        title: 'AgriVerse AI — Production FarmOS, IoT, Digital Twin & Decision Backend API',
        version: '2.0.0',
        description:
          'Complete REST API for AgriVerse AI powered by Google Cloud SQL PostgreSQL (Drizzle ORM) and Firebase Authentication with Role-Based Access Control (owner, manager, operator, viewer), deterministic irrigation safety interlocks, MQTT/IoT simulator telemetry, financial ledger, and KrishiMitra AI.',
      },
      servers: [{ url: '/api/v1' }],
      paths: {
        '/auth/sync': { post: { summary: 'Synchronize Firebase authenticated user with Cloud SQL profile' } },
        '/auth/session': { get: { summary: 'Restore Firebase authenticated session' } },
        '/auth/logout': { post: { summary: 'Log out current session' } },
        '/profile': { get: { summary: 'Get authenticated farmer profile' }, patch: { summary: 'Update profile' } },
        '/farms': { get: { summary: 'List authorized farms' }, post: { summary: 'Create a farm' } },
        '/farms/{farmId}': {
          get: { summary: 'Get farm details' },
          patch: { summary: 'Update farm' },
          delete: { summary: 'Delete farm (Owner only)' },
        },
        '/farms/{farmId}/memberships': {
          get: { summary: 'List farm memberships' },
          post: { summary: 'Grant or update farm membership role (Owner only)' },
        },
        '/farms/{farmId}/fields': {
          get: { summary: 'List fields in farm' },
          post: { summary: 'Create field in farm' },
        },
        '/fields/{fieldId}': {
          get: { summary: 'Get field details' },
          patch: { summary: 'Update field' },
          delete: { summary: 'Delete field' },
        },
        '/farms/{farmId}/crops': { get: { summary: 'List crops in farm' } },
        '/fields/{fieldId}/crop-cycles': {
          get: { summary: 'List crop cycles' },
          post: { summary: 'Create crop cycle' },
        },
        '/farms/{farmId}/devices': {
          get: { summary: 'List farm devices' },
          post: { summary: 'Register farm device' },
        },
        '/devices/{deviceId}': { patch: { summary: 'Update device status or metadata' } },
        '/fields/{fieldId}/sensors/latest': { get: { summary: 'Get latest sensor reading for field' } },
        '/fields/{fieldId}/sensors/history': { get: { summary: 'Get historical sensor readings for field' } },
        '/sensors/readings': { post: { summary: 'Ingest new sensor telemetry reading' } },
        '/irrigation/validate': { post: { summary: 'Validate irrigation command against safety interlocks' } },
        '/irrigation/command': { post: { summary: 'Execute irrigation pump command' } },
        '/irrigation/emergency-stop': { post: { summary: 'Trigger or reset farm emergency stop' } },
        '/farms/{farmId}/irrigation-runs': { get: { summary: 'List irrigation execution runs' } },
        '/farms/{farmId}/schedules': {
          get: { summary: 'List irrigation schedules' },
          post: { summary: 'Create irrigation schedule' },
        },
        '/schedules/{scheduleId}': {
          patch: { summary: 'Update irrigation schedule' },
          delete: { summary: 'Delete irrigation schedule' },
        },
        '/farms/{farmId}/commands': { get: { summary: 'List device commands' } },
        '/commands/{commandId}/ack': { post: { summary: 'Record device command acknowledgment' } },
        '/farms/{farmId}/expenses': {
          get: { summary: 'List farm expenses' },
          post: { summary: 'Record farm expense' },
        },
        '/expenses/{expenseId}': {
          patch: { summary: 'Update expense' },
          delete: { summary: 'Delete expense' },
        },
        '/farms/{farmId}/incomes': {
          get: { summary: 'List farm incomes' },
          post: { summary: 'Record farm income' },
        },
        '/farms/{farmId}/finance/summary': { get: { summary: 'Get farm financial summary' } },
        '/farms/{farmId}/crop-health': {
          get: { summary: 'List crop health reports' },
          post: { summary: 'Create crop health assessment report' },
        },
        '/farms/{farmId}/weather': { get: { summary: 'Get farm weather observations' } },
        '/ai/chat': { post: { summary: 'Send prompt to KrishiMitra AI assistant' } },
        '/farms/{farmId}/ai/conversations': { get: { summary: 'List AI conversations' } },
        '/farms/{farmId}/ai/recommendations': { get: { summary: 'Get structured farm recommendations' } },
        '/notifications': { get: { summary: 'List user farm notifications' } },
        '/notifications/{notificationId}/read': { patch: { summary: 'Mark notification as read' } },
        '/farms/{farmId}/activity': { get: { summary: 'Get farm activity and safety audit logs' } },
      },
    });
  });

  apiV1.use(profilesRouter);
  apiV1.use(farmsRouter);
  apiV1.use(fieldsRouter);
  apiV1.use(cropsRouter);
  apiV1.use(devicesRouter);
  apiV1.use(sensorsRouter);
  apiV1.use(irrigationRouter);
  apiV1.use(schedulesRouter);
  apiV1.use(commandsRouter);
  apiV1.use(financeRouter);
  apiV1.use(cropHealthRouter);
  apiV1.use(weatherRouter);
  apiV1.use(aiRouter);
  apiV1.use(notificationsRouter);
  apiV1.use(activityRouter);

  apiV1.use(errorHandler);
  return apiV1;
}

export function mountAgriVerseBackend(app: Express): Express {
  app.use(express.json({ limit: '5mb' }));

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
  });

  // 1. Health & Backend Capability Status Endpoint
  app.get('/api/health', async (_req, res) => {
    const hasGeminiKey = Boolean(
      envConfig.geminiApiKey && envConfig.geminiApiKey !== 'MY_GEMINI_API_KEY'
    );
    const dbHealth = await checkDatabaseHealth();
    res.json({
      status: dbHealth.connected ? 'ok' : 'degraded',
      service: 'agriverse-ai-backend',
      version: '2.0.0',
      authProvider: 'firebase-auth',
      databaseProvider: 'google-cloud-sql-postgresql',
      databaseConfigured: isCloudSqlConfigured(),
      databaseConnected: dbHealth.connected,
      databaseLatencyMs: dbHealth.latencyMs,
      aiConfigured: hasGeminiKey,
      iotStatus: mqttService.getStatus(),
      mode: 'hybrid-simulation-and-live-api',
      timestamp: new Date().toISOString(),
    });
  });

  // 2. Legacy /api/irrigation/validate (Backward-compatible for existing frontend components)
  app.post('/api/irrigation/validate', (req, res) => {
    const {
      action,
      fieldId,
      soilMoistureVwcPct,
      reservoirLevelPct,
      deviceStatus,
      emergencyStopActive,
      requestedDurationMin,
      currentRuntimeTodayMin,
      maxSafeRuntimeMin,
    } = req.body || {};

    const commandId = `CMD-${Date.now().toString(36).toUpperCase()}`;

    if (action === 'STOP_PUMP') {
      return res.json({
        allowed: true,
        validationOutcome: 'passed',
        executionStatus: 'simulated-ack',
        commandId,
        reason: 'Fail-safe pump stop command accepted.',
      });
    }

    if (emergencyStopActive) {
      return res.status(409).json({
        allowed: false,
        validationOutcome: 'blocked-safety',
        executionStatus: 'rejected',
        commandId,
        reason: 'Emergency Stop is active on this farm.',
      });
    }

    if (typeof reservoirLevelPct === 'number' && reservoirLevelPct < 15) {
      return res.status(409).json({
        allowed: false,
        validationOutcome: 'blocked-safety',
        executionStatus: 'rejected',
        commandId,
        reason: `Reservoir level (${reservoirLevelPct}%) is below minimum 15% dry-run threshold.`,
      });
    }

    if (deviceStatus === 'offline' || deviceStatus === 'fault') {
      return res.status(409).json({
        allowed: false,
        validationOutcome: 'blocked-safety',
        executionStatus: 'rejected',
        commandId,
        reason: `Target actuator/sensor for field ${fieldId} is ${deviceStatus.toUpperCase()}.`,
      });
    }

    if (
      typeof currentRuntimeTodayMin === 'number' &&
      typeof maxSafeRuntimeMin === 'number' &&
      currentRuntimeTodayMin + (requestedDurationMin || 30) > maxSafeRuntimeMin
    ) {
      return res.status(409).json({
        allowed: false,
        validationOutcome: 'blocked-safety',
        executionStatus: 'rejected',
        commandId,
        reason: 'Requested duration exceeds daily maximum safe runtime limit.',
      });
    }

    return res.json({
      allowed: true,
      validationOutcome: soilMoistureVwcPct > 52 ? 'warning' : 'passed',
      executionStatus: 'simulated-ack',
      commandId,
      reason: 'Server-side deterministic safety interlock validation passed.',
    });
  });

  // 3. Legacy /api/krishimitra/chat (Backward-compatible for existing KrishiMitra component)
  app.post('/api/krishimitra/chat', async (req, res) => {
    const { prompt, language = 'en', farmContext } = req.body || {};
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt is required.' });
    }

    try {
      await agriRepository.ensureDemoSeedInCloudSql();
      const farmId = (farmContext?.farmId as string) || 'farm-sahyadri';
      const fieldId = (farmContext?.fieldId as string) || 'field-zone-a';
      const result = await aiService.generateKrishiMitraAdvisory(DEFAULT_DEMO_USER_UID, {
        farmId,
        fieldId,
        prompt,
        language: language === 'kn' || language === 'hi' ? language : 'en',
        farmContext,
      });
      return res.json(result);
    } catch (err) {
      console.error('Error in /api/krishimitra/chat:', err);
      return res.status(500).json({ error: 'Failed to process advisory request.' });
    }
  });

  // 4. Mount complete /api/v1 modular backend
  app.use('/api/v1', buildApiV1Router());

  return app;
}

export function createStandaloneExpressApp(): Express {
  const app = express();
  return mountAgriVerseBackend(app);
}
