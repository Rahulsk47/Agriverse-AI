import crypto from 'node:crypto';
import { eq, and, desc, asc, inArray } from 'drizzle-orm';
import {
  Farm,
  Field,
  Device,
  DeviceStatus,
  IrrigationSchedule,
  AuditEvent,
  FarmNotification,
  ExpenseRecord,
  IncomeRecord,
  SensorReadingPoint,
  ChatMessage,
} from '../../../src/types/agriverse.ts';
import {
  INITIAL_FARMS,
  INITIAL_FIELDS,
  INITIAL_DEVICES,
  INITIAL_SCHEDULES,
  INITIAL_AUDIT_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_EXPENSES,
  INITIAL_INCOMES,
  INITIAL_SENSOR_HISTORY,
} from '../../../src/data/demoSeedData.ts';
import {
  validateIrrigationCommand,
  calculateFinancialSummary,
  buildTodaysFarmSuggestions,
} from '../../../src/utils/farmLogic.ts';
import { db } from '../../../src/db/index.ts';
import * as schema from '../../../src/db/schema.ts';

export type FarmRole = 'owner' | 'manager' | 'operator' | 'viewer';

export interface ProfileRecord {
  id: string;
  userUid: string;
  email: string;
  fullName: string;
  phone: string;
  roleTitle: string;
  preferredLanguage: 'en' | 'kn' | 'hi';
  experienceMode: 'farmer' | 'advanced';
  district: string;
  state: string;
  avatarUrl?: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FarmMembershipRecord {
  id: string;
  farmId: string;
  userId: string;
  role: FarmRole;
  canControlEquipment: boolean;
  canManageFinance: boolean;
  canManageMembers: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CropRecord {
  id: string;
  farmId: string;
  fieldId?: string;
  name: string;
  variety: string;
  scientificName: string;
  idealMoistureMinPct: number;
  idealMoistureMaxPct: number;
  seasonDurationDays: number;
  createdAt: string;
}

export interface CropCycleRecord {
  id: string;
  farmId: string;
  fieldId: string;
  cropId?: string;
  cropName: string;
  variety: string;
  seasonName: string;
  plantingDate: string;
  expectedHarvestDate: string;
  actualHarvestDate?: string;
  growthStage: string;
  status: 'active' | 'harvested' | 'planned';
  expectedYieldQuintals: number;
  actualYieldQuintals?: number;
  notes: string;
  createdAt: string;
}

export interface DeviceEventRecord {
  id: string;
  farmId: string;
  fieldId?: string;
  deviceId: string;
  eventType: 'heartbeat' | 'status_change' | 'fault' | 'telemetry';
  previousStatus?: string;
  newStatus: string;
  details: string;
  createdAt: string;
}

export interface IrrigationRunRecord {
  id: string;
  farmId: string;
  fieldId: string;
  scheduleId?: string;
  commandCode: string;
  triggeredByUserId: string;
  triggerSource: 'manual' | 'schedule' | 'emergency-stop';
  action: 'START_PUMP' | 'STOP_PUMP';
  requestedDurationMin: number;
  actualDurationMin: number;
  estimatedWaterLiters: number;
  status: 'running' | 'completed' | 'stopped' | 'blocked-safety' | 'failed';
  startedAt: string;
  endedAt?: string;
}

export interface DeviceCommandRecord {
  id: string;
  commandCode: string;
  farmId: string;
  fieldId: string;
  deviceId?: string;
  issuedByUserId: string;
  actorLabel: string;
  action: 'START_PUMP' | 'STOP_PUMP';
  durationMinutes: number;
  transportMode: 'mqtt-tls' | 'simulator';
  validationOutcome: 'passed' | 'blocked-safety' | 'warning';
  executionStatus:
    | 'simulated-ack'
    | 'executed'
    | 'rejected'
    | 'failed'
    | 'waiting-for-device';
  ackStatus: 'pending' | 'acknowledged' | 'timeout' | 'rejected';
  reason: string;
  payload: Record<string, unknown>;
  issuedAt: string;
  acknowledgedAt?: string;
  completedAt?: string;
}

export interface SafetyEventRecord {
  id: string;
  farmId: string;
  fieldId?: string;
  deviceId?: string;
  commandCode: string;
  eventType:
    | 'emergency-stop'
    | 'low-reservoir'
    | 'device-offline'
    | 'max-runtime-exceeded'
    | 'invalid-telemetry';
  severity: 'warning' | 'critical';
  blockedReason: string;
  reservoirLevelPct: number;
  soilMoistureVwcPct: number;
  emergencyStopActive: boolean;
  resolved: boolean;
  createdAt: string;
}

export interface CropHealthReportRecord {
  id: string;
  farmId: string;
  fieldId?: string;
  reportedByUserId: string;
  specimenName: string;
  fieldLabel: string;
  cropLabel: string;
  imageStoragePath?: string;
  possibleProblem: string;
  visibleSymptoms: string;
  possibleCauses: string;
  recommendedNextSteps: string[];
  confidenceOrUncertainty: string;
  whenExpertVerificationNeeded: string;
  createdAt: string;
}

export interface WeatherObservationRecord {
  id: string;
  farmId: string;
  district: string;
  temperatureC: number;
  humidityPct: number;
  rainfallMm: number;
  rainProbabilityPct: number;
  windSpeedKmh: number;
  conditionLabel: string;
  advisoryText: string;
  observedAt: string;
}

export interface AiConversationRecord {
  id: string;
  farmId: string;
  fieldId?: string;
  userId: string;
  title: string;
  language: 'en' | 'kn' | 'hi';
  createdAt: string;
  updatedAt: string;
}

export interface StorageFileRecord {
  id: string;
  bucketId: 'crop-images' | 'farm-documents' | 'generated-reports' | 'user-avatars';
  farmId?: string;
  ownerUserId: string;
  objectPath: string;
  mimeType: string;
  sizeBytes: number;
  originalFilename: string;
  contentBase64?: string;
  createdAt: string;
}

const DEFAULT_DEMO_USER_UID = 'usr-demo-ramesh';
const DEFAULT_DEMO_EMAIL = 'ramesh.gowda@sahyadriagro.in';

/**
 * Pure Google Cloud SQL PostgreSQL Repository via Drizzle ORM.
 * Zero in-memory Map stores for business records.
 */
class AgriRepository {
  private demoSeedPromise: Promise<void> | null = null;

  private mapProfileRow(row: typeof schema.profiles.$inferSelect): ProfileRecord {
    return {
      id: row.id,
      userUid: row.userUid,
      email: row.email,
      fullName: row.fullName,
      phone: row.phone,
      roleTitle: row.roleTitle,
      preferredLanguage: (row.preferredLanguage as 'en' | 'kn' | 'hi') || 'en',
      experienceMode: (row.experienceMode as 'farmer' | 'advanced') || 'farmer',
      district: row.district,
      state: row.state,
      avatarUrl: row.avatarUrl || undefined,
      emailVerified: true,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private mapFarmRow(row: typeof schema.farms.$inferSelect): Farm {
    return {
      id: row.id,
      name: row.name,
      location: row.location,
      district: row.district,
      state: row.state,
      totalAreaAcres: Number(row.totalAreaAcres),
      cultivatedAreaAcres: Number(row.cultivatedAreaAcres),
      soilType: row.soilType,
      waterSource: row.waterSource,
      reservoirLevelPct: Number(row.reservoirLevelPct),
      emergencyStopActive: Boolean(row.emergencyStopActive),
      createdAt: row.createdAt.toISOString().split('T')[0],
    };
  }

  private mapFieldRow(row: typeof schema.fields.$inferSelect): Field {
    let coords: [number, number, number] = [0, 0, 0];
    try {
      const parsed = JSON.parse(row.coordinates3DJson);
      if (Array.isArray(parsed) && parsed.length === 3) {
        coords = [Number(parsed[0]), Number(parsed[1]), Number(parsed[2])];
      }
    } catch {
      coords = [0, 0, 0];
    }

    return {
      id: row.id,
      farmId: row.farmId,
      name: row.name,
      zoneCode: row.zoneCode,
      sizeAcres: Number(row.sizeAcres),
      cropType: row.cropType,
      variety: row.variety,
      plantingDate: row.plantingDate,
      growthStage: row.growthStage,
      irrigationMethod: row.irrigationMethod as Field['irrigationMethod'],
      soilMoistureVwcPct: Number(row.soilMoistureVwcPct),
      moistureThresholdLowPct: Number(row.moistureThresholdLowPct),
      moistureThresholdHighPct: Number(row.moistureThresholdHighPct),
      ambientTempC: Number(row.ambientTempC),
      humidityPct: Number(row.humidityPct),
      nitrogenIndex: Number(row.nitrogenIndex),
      ndviScore: Number(row.ndviScore),
      pumpActive: Boolean(row.pumpActive),
      irrigationMode: (row.irrigationMode as 'manual' | 'auto') || 'auto',
      pumpRuntimeTodayMin: Number(row.pumpRuntimeTodayMin),
      maxSafeRuntimeMin: Number(row.maxSafeRuntimeMin),
      coordinates3D: coords,
      lastUpdated: row.lastUpdated,
    };
  }

  private mapDeviceRow(row: typeof schema.devices.$inferSelect): Device {
    return {
      id: row.id,
      farmId: row.farmId,
      fieldId: row.fieldId,
      name: row.name,
      type: row.type as Device['type'],
      status: row.status as DeviceStatus,
      batteryPct: Number(row.batteryPct),
      signalRssiDbm: Number(row.signalRssiDbm),
      firmwareVersion: row.firmwareVersion,
      lastSeen: row.lastSeen,
      lastMeasurement: row.lastMeasurement,
      mqttTopic: row.mqttTopic,
    };
  }

  private mapScheduleRow(row: typeof schema.irrigationSchedules.$inferSelect): IrrigationSchedule {
    let daysOfWeek: string[] = ['Mon', 'Wed', 'Fri'];
    try {
      const parsed = JSON.parse(row.daysOfWeekJson);
      if (Array.isArray(parsed)) {
        daysOfWeek = parsed.map(String);
      }
    } catch {
      daysOfWeek = ['Mon', 'Wed', 'Fri'];
    }
    return {
      id: row.id,
      farmId: row.farmId,
      fieldId: row.fieldId,
      fieldName: row.fieldName,
      startTime: row.startTime,
      durationMinutes: Number(row.durationMinutes),
      daysOfWeek,
      mode: (row.mode as 'manual' | 'auto') || 'auto',
      moistureTriggerBelowPct: Number(row.moistureTriggerBelowPct),
      enabled: Boolean(row.enabled),
      lastRunStatus: row.lastRunStatus as IrrigationSchedule['lastRunStatus'],
    };
  }

  /**
   * Ensures the isolated Demo Mode sandbox (`usr-demo-ramesh`, `farm-sahyadri`, `farm-cauvery`)
   * is seeded in Cloud SQL without touching any real farmer accounts.
   */
  public async ensureDemoSeedInCloudSql(): Promise<void> {
    if (this.demoSeedPromise) {
      return this.demoSeedPromise;
    }
    this.demoSeedPromise = this._seedDemoDataIfMissing().finally(() => {
      this.demoSeedPromise = null;
    });
    return this.demoSeedPromise;
  }

  private async _seedDemoDataIfMissing(): Promise<void> {
    const existingDemoFarm = await db
      .select({ id: schema.farms.id })
      .from(schema.farms)
      .where(eq(schema.farms.id, INITIAL_FARMS[0].id))
      .limit(1);

    if (existingDemoFarm.length > 0) {
      return;
    }

    await this.seedDemoRecordsToCloudSql();
  }

  /**
   * Resets ONLY the Demo Mode sandbox in Cloud SQL (`usr-demo-ramesh`, `farm-sahyadri`, `farm-cauvery`).
   * Never deletes or modifies real farmer records in Cloud SQL.
   */
  public async resetToSeedState(): Promise<void> {
    const demoFarmIds = INITIAL_FARMS.map((f) => f.id);
    // Delete demo farms (cascades to demo fields, devices, schedules, readings, expenses, etc.)
    await db.delete(schema.farms).where(inArray(schema.farms.id, demoFarmIds));
    await db
      .delete(schema.storageFiles)
      .where(eq(schema.storageFiles.ownerUserId, DEFAULT_DEMO_USER_UID));

    await this.seedDemoRecordsToCloudSql();
  }

  private async seedDemoRecordsToCloudSql(): Promise<void> {
    // 1. Demo User & Profile
    await db
      .insert(schema.users)
      .values({
        uid: DEFAULT_DEMO_USER_UID,
        email: DEFAULT_DEMO_EMAIL,
      })
      .onConflictDoNothing();

    await db
      .insert(schema.profiles)
      .values({
        id: DEFAULT_DEMO_USER_UID,
        userUid: DEFAULT_DEMO_USER_UID,
        email: DEFAULT_DEMO_EMAIL,
        fullName: 'Ramesh Gowda',
        phone: '+91 98450 77420',
        roleTitle: 'Progressive Horticulturist & Farm Owner',
        preferredLanguage: 'en',
        experienceMode: 'farmer',
        district: 'Bengaluru Rural',
        state: 'Karnataka',
      })
      .onConflictDoNothing();

    // 2. Demo Farms & Owner Memberships
    for (const f of INITIAL_FARMS) {
      await db
        .insert(schema.farms)
        .values({
          id: f.id,
          ownerId: DEFAULT_DEMO_USER_UID,
          name: f.name,
          location: f.location,
          district: f.district,
          state: f.state,
          totalAreaAcres: f.totalAreaAcres,
          cultivatedAreaAcres: f.cultivatedAreaAcres,
          soilType: f.soilType,
          waterSource: f.waterSource,
          reservoirLevelPct: f.reservoirLevelPct,
          emergencyStopActive: f.emergencyStopActive,
        })
        .onConflictDoNothing();

      await db
        .insert(schema.farmMemberships)
        .values({
          id: `mem-${f.id}-${DEFAULT_DEMO_USER_UID}`,
          farmId: f.id,
          userId: DEFAULT_DEMO_USER_UID,
          role: 'owner',
          canControlEquipment: true,
          canManageFinance: true,
          canManageMembers: true,
        })
        .onConflictDoNothing();
    }

    // 3. Demo Fields, Crops, Crop Cycles & Irrigation Zones
    for (const fl of INITIAL_FIELDS) {
      await db
        .insert(schema.fields)
        .values({
          id: fl.id,
          farmId: fl.farmId,
          name: fl.name,
          zoneCode: fl.zoneCode,
          sizeAcres: fl.sizeAcres,
          cropType: fl.cropType,
          variety: fl.variety,
          plantingDate: fl.plantingDate,
          growthStage: fl.growthStage,
          irrigationMethod: fl.irrigationMethod,
          soilMoistureVwcPct: fl.soilMoistureVwcPct,
          moistureThresholdLowPct: fl.moistureThresholdLowPct,
          moistureThresholdHighPct: fl.moistureThresholdHighPct,
          ambientTempC: fl.ambientTempC,
          humidityPct: fl.humidityPct,
          nitrogenIndex: fl.nitrogenIndex,
          ndviScore: fl.ndviScore,
          pumpActive: fl.pumpActive,
          irrigationMode: fl.irrigationMode,
          pumpRuntimeTodayMin: fl.pumpRuntimeTodayMin,
          maxSafeRuntimeMin: fl.maxSafeRuntimeMin,
          coordinates3DJson: JSON.stringify(fl.coordinates3D),
          lastUpdated: fl.lastUpdated,
        })
        .onConflictDoNothing();

      const cropId = `crop-${fl.id}`;
      await db
        .insert(schema.crops)
        .values({
          id: cropId,
          farmId: fl.farmId,
          fieldId: fl.id,
          name: fl.cropType,
          variety: fl.variety,
          scientificName: fl.cropType.includes('Tomato')
            ? 'Solanum lycopersicum'
            : fl.cropType.includes('Paddy')
              ? 'Oryza sativa'
              : fl.cropType.includes('Ragi')
                ? 'Eleusine coracana'
                : 'Capsicum annuum',
          idealMoistureMinPct: fl.moistureThresholdLowPct,
          idealMoistureMaxPct: fl.moistureThresholdHighPct,
          seasonDurationDays: 115,
        })
        .onConflictDoNothing();

      await db
        .insert(schema.cropCycles)
        .values({
          id: `cycle-${fl.id}`,
          farmId: fl.farmId,
          fieldId: fl.id,
          cropId,
          cropName: fl.cropType,
          variety: fl.variety,
          seasonName: 'Kharif-Rabi 2026',
          plantingDate: fl.plantingDate,
          expectedHarvestDate: '2026-12-18',
          growthStage: fl.growthStage,
          status: 'active',
          expectedYieldQuintals: Number((fl.sizeAcres * 24).toFixed(1)),
          notes: `Standard precision ${fl.irrigationMethod} schedule active.`,
        })
        .onConflictDoNothing();

      await db
        .insert(schema.irrigationZones)
        .values({
          id: `izone-${fl.id}`,
          farmId: fl.farmId,
          fieldId: fl.id,
          zoneCode: fl.zoneCode,
          irrigationMethod: fl.irrigationMethod,
          flowRateLpm: 45.0,
          pressureBar: 2.1,
          valveOpen: fl.pumpActive,
        })
        .onConflictDoNothing();
    }

    // 4. Demo Devices
    for (const dev of INITIAL_DEVICES) {
      await db
        .insert(schema.devices)
        .values({
          id: dev.id,
          farmId: dev.farmId,
          fieldId: dev.fieldId,
          name: dev.name,
          type: dev.type,
          status: dev.status,
          batteryPct: dev.batteryPct,
          signalRssiDbm: dev.signalRssiDbm,
          firmwareVersion: dev.firmwareVersion,
          lastSeen: dev.lastSeen,
          lastMeasurement: dev.lastMeasurement,
          mqttTopic: dev.mqttTopic,
          isSimulated: true,
        })
        .onConflictDoNothing();
    }

    // 5. Demo Sensor Readings
    for (const [fieldId, points] of Object.entries(INITIAL_SENSOR_HISTORY)) {
      const fl = INITIAL_FIELDS.find((f) => f.id === fieldId);
      const farmId = fl?.farmId || INITIAL_FARMS[0].id;
      for (let idx = 0; idx < points.length; idx++) {
        const pt = points[idx];
        await db
          .insert(schema.sensorReadings)
          .values({
            id: `sr-${fieldId}-${idx + 1}`,
            farmId,
            fieldId,
            timestampLabel: pt.timestamp,
            soilMoistureVwcPct: pt.soilMoistureVwcPct,
            temperatureC: pt.temperatureC,
            humidityPct: pt.humidityPct,
            waterLevelPct: pt.waterLevelPct,
            source: 'simulated',
          })
          .onConflictDoNothing();
      }
    }

    // 6. Demo Schedules
    for (const sch of INITIAL_SCHEDULES) {
      await db
        .insert(schema.irrigationSchedules)
        .values({
          id: sch.id,
          farmId: sch.farmId,
          fieldId: sch.fieldId,
          fieldName: sch.fieldName,
          startTime: sch.startTime,
          durationMinutes: sch.durationMinutes,
          daysOfWeekJson: JSON.stringify(sch.daysOfWeek),
          mode: sch.mode,
          moistureTriggerBelowPct: sch.moistureTriggerBelowPct,
          enabled: sch.enabled,
          lastRunStatus: sch.lastRunStatus,
        })
        .onConflictDoNothing();
    }

    // 7. Demo Expenses & Incomes
    for (const exp of INITIAL_EXPENSES) {
      await db
        .insert(schema.expenses)
        .values({
          id: exp.id,
          farmId: exp.farmId,
          fieldId: exp.fieldId,
          cropName: exp.cropName,
          category: exp.category,
          description: exp.description,
          estimatedAmountInr: exp.estimatedAmountInr,
          actualAmountInr: exp.actualAmountInr,
          date: exp.date,
          createdByUserId: DEFAULT_DEMO_USER_UID,
        })
        .onConflictDoNothing();
    }

    for (const inc of INITIAL_INCOMES) {
      await db
        .insert(schema.incomes)
        .values({
          id: inc.id,
          farmId: inc.farmId,
          cropName: inc.cropName,
          buyerOrMandi: inc.buyerOrMandi,
          quantityQuintals: inc.quantityQuintals,
          pricePerQuintalInr: inc.pricePerQuintalInr,
          totalAmountInr: inc.totalAmountInr,
          date: inc.date,
          status: inc.status,
          createdByUserId: DEFAULT_DEMO_USER_UID,
        })
        .onConflictDoNothing();
    }

    // 8. Demo Notifications & Activity Logs
    for (const n of INITIAL_NOTIFICATIONS) {
      await db
        .insert(schema.notifications)
        .values({
          id: n.id,
          farmId: n.farmId,
          userId: DEFAULT_DEMO_USER_UID,
          title: n.title,
          message: n.message,
          category: n.category,
          severity: n.severity,
          timestamp: n.timestamp,
          read: n.read,
          linkedModule: n.linkedModule,
          linkedRecordId: n.linkedRecordId || null,
        })
        .onConflictDoNothing();
    }

    for (const log of INITIAL_AUDIT_LOGS) {
      await db
        .insert(schema.farmActivityLogs)
        .values({
          id: log.id,
          farmId: INITIAL_FARMS[0].id,
          actorUserId: DEFAULT_DEMO_USER_UID,
          actor: log.actor,
          action: log.action,
          targetResource: log.targetResource,
          validationOutcome: log.validationOutcome,
          executionStatus: log.executionStatus,
          commandId: log.commandId,
          details: log.details,
          timestamp: log.timestamp,
        })
        .onConflictDoNothing();
    }

    // 9. Demo Crop Health & Weather Observations
    await db
      .insert(schema.cropHealthReports)
      .values({
        id: 'chr-seed-1',
        farmId: INITIAL_FARMS[0].id,
        fieldId: INITIAL_FIELDS[0].id,
        reportedByUserId: DEFAULT_DEMO_USER_UID,
        specimenName: 'Tomato — Early Blight & Lower Leaf Chlorosis',
        fieldLabel: 'Zone A — North Block',
        cropLabel: 'Tomato (Arka Rakshak F1)',
        possibleProblem: 'Suspected Early Blight (Alternaria solani) with minor basal nitrogen stress',
        visibleSymptoms:
          'Concentric brown target-like rings on older lower leaves with surrounding yellow halo.',
        possibleCauses:
          'Warm daytime temperatures (29–32°C) combined with high morning canopy humidity (>68%).',
        recommendedNextStepsJson: JSON.stringify([
          'Inspect 10 random plants across Zone A to confirm whether lesions are restricted to lower senescing leaves.',
          'Avoid overhead foliage wetting during evening hours; rely on root-zone drip lines only.',
          'Prune heavily affected basal leaves and dispose outside the field perimeter.',
        ]),
        confidenceOrUncertainty:
          'Preliminary Visual Pattern Match — Laboratory or KVK Plant Clinic confirmation required before chemical fungicide application.',
        whenExpertVerificationNeeded:
          'Consult an ICAR / KVK plant protection specialist immediately if stem lesions appear.',
      })
      .onConflictDoNothing();

    for (const f of INITIAL_FARMS) {
      await db
        .insert(schema.weatherObservations)
        .values({
          id: `wobs-${f.id}-1`,
          farmId: f.id,
          district: f.district,
          temperatureC: 30.8,
          humidityPct: 64,
          rainfallMm: 12.5,
          rainProbabilityPct: 68,
          windSpeedKmh: 14.2,
          conditionLabel: 'Monsoon Trough Building (48h Window)',
          advisoryText:
            'Moderate rainfall probability (68%) expected within 36 hours. Delay top-dressing urea and pause afternoon irrigation cycles.',
        })
        .onConflictDoNothing();
    }
  }

  // ===========================================================================
  // AUTHENTICATED USER & PROFILE SYNCHRONIZATION (CLOUD SQL)
  // ===========================================================================

  public async ensureUserProfile(
    userUid: string,
    email: string,
    fullName?: string,
    extra?: {
      phone?: string;
      district?: string;
      state?: string;
    }
  ): Promise<ProfileRecord> {
    if (userUid === DEFAULT_DEMO_USER_UID) {
      await this.ensureDemoSeedInCloudSql();
    }

    const normalizedEmail = email.trim().toLowerCase();

    await db
      .insert(schema.users)
      .values({
        uid: userUid,
        email: normalizedEmail,
      })
      .onConflictDoNothing();

    const existing = await db
      .select()
      .from(schema.profiles)
      .where(eq(schema.profiles.userUid, userUid))
      .limit(1);

    if (existing.length > 0) {
      return this.mapProfileRow(existing[0]);
    }

    const derivedName =
      fullName ||
      normalizedEmail
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    const [inserted] = await db
      .insert(schema.profiles)
      .values({
        id: userUid,
        userUid,
        email: normalizedEmail,
        fullName: derivedName,
        phone: extra?.phone || '+91 98450 00000',
        roleTitle: 'Farm Owner',
        preferredLanguage: 'en',
        experienceMode: 'farmer',
        district: extra?.district || 'Bengaluru Rural',
        state: extra?.state || 'Karnataka',
      })
      .onConflictDoUpdate({
        target: schema.profiles.userUid,
        set: { updatedAt: new Date() },
      })
      .returning();

    return this.mapProfileRow(inserted);
  }

  public async getProfileByUid(userUid: string): Promise<ProfileRecord | null> {
    if (userUid === DEFAULT_DEMO_USER_UID) {
      await this.ensureDemoSeedInCloudSql();
    }
    const rows = await db
      .select()
      .from(schema.profiles)
      .where(eq(schema.profiles.userUid, userUid))
      .limit(1);
    return rows.length > 0 ? this.mapProfileRow(rows[0]) : null;
  }

  public async updateProfile(
    userUid: string,
    patch: Partial<
      Pick<
        ProfileRecord,
        | 'fullName'
        | 'phone'
        | 'roleTitle'
        | 'preferredLanguage'
        | 'experienceMode'
        | 'district'
        | 'state'
        | 'avatarUrl'
      >
    >
  ): Promise<ProfileRecord> {
    const existing = await this.getProfileByUid(userUid);
    if (!existing) {
      throw new Error('NOT_FOUND: User profile not found.');
    }

    const [updated] = await db
      .update(schema.profiles)
      .set({
        fullName: patch.fullName ?? existing.fullName,
        phone: patch.phone ?? existing.phone,
        roleTitle: patch.roleTitle ?? existing.roleTitle,
        preferredLanguage: patch.preferredLanguage ?? existing.preferredLanguage,
        experienceMode: patch.experienceMode ?? existing.experienceMode,
        district: patch.district ?? existing.district,
        state: patch.state ?? existing.state,
        avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : existing.avatarUrl,
        updatedAt: new Date(),
      })
      .where(eq(schema.profiles.userUid, userUid))
      .returning();

    return this.mapProfileRow(updated);
  }

  // ===========================================================================
  // RBAC & FARM AUTHORIZATION (CLOUD SQL)
  // ===========================================================================

  public async getUserFarmRole(userUid: string, farmId: string): Promise<FarmRole | null> {
    if (farmId === 'farm-sahyadri' || farmId === 'farm-cauvery') {
      await this.ensureDemoSeedInCloudSql();
    }

    const [farmRow] = await db
      .select()
      .from(schema.farms)
      .where(eq(schema.farms.id, farmId))
      .limit(1);

    if (!farmRow) {
      return null;
    }

    // Strict Demo Mode isolation: Demo user can NEVER access a real farmer's farm
    if (userUid === DEFAULT_DEMO_USER_UID && farmRow.ownerId !== DEFAULT_DEMO_USER_UID) {
      return null;
    }

    if (farmRow.ownerId === userUid) {
      return 'owner';
    }

    const [membership] = await db
      .select()
      .from(schema.farmMemberships)
      .where(
        and(eq(schema.farmMemberships.farmId, farmId), eq(schema.farmMemberships.userId, userUid))
      )
      .limit(1);

    return membership ? (membership.role as FarmRole) : null;
  }

  public async assertFarmRole(
    userUid: string,
    farmId: string,
    allowedRoles: FarmRole[]
  ): Promise<FarmRole> {
    if (farmId === 'farm-sahyadri' || farmId === 'farm-cauvery') {
      await this.ensureDemoSeedInCloudSql();
    }

    const [farmRow] = await db
      .select({ id: schema.farms.id })
      .from(schema.farms)
      .where(eq(schema.farms.id, farmId))
      .limit(1);

    if (!farmRow) {
      throw new Error(`NOT_FOUND: Farm "${farmId}" does not exist.`);
    }

    const role = await this.getUserFarmRole(userUid, farmId);
    if (!role) {
      throw new Error('FORBIDDEN: You do not have membership access to this farm.');
    }
    if (!allowedRoles.includes(role)) {
      throw new Error(
        `FORBIDDEN: Role "${role}" is not permitted for this operation. Required: ${allowedRoles.join(', ')}.`
      );
    }
    return role;
  }

  public async listFarmMemberships(
    userUid: string,
    farmId: string
  ): Promise<FarmMembershipRecord[]> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.farmMemberships)
      .where(eq(schema.farmMemberships.farmId, farmId));

    return rows.map((r) => ({
      id: r.id,
      farmId: r.farmId,
      userId: r.userId,
      role: r.role as FarmRole,
      canControlEquipment: Boolean(r.canControlEquipment),
      canManageFinance: Boolean(r.canManageFinance),
      canManageMembers: Boolean(r.canManageMembers),
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  public async addOrUpdateFarmMembership(
    actorUid: string,
    params: {
      farmId: string;
      targetUserId: string;
      role: FarmRole;
    }
  ): Promise<FarmMembershipRecord> {
    await this.assertFarmRole(actorUid, params.farmId, ['owner']);
    const id = `mem-${params.farmId}-${params.targetUserId}`;
    const canControlEquipment =
      params.role === 'owner' || params.role === 'manager' || params.role === 'operator';
    const canManageFinance = params.role === 'owner' || params.role === 'manager';
    const canManageMembers = params.role === 'owner';

    const existing = await db
      .select()
      .from(schema.farmMemberships)
      .where(
        and(
          eq(schema.farmMemberships.farmId, params.farmId),
          eq(schema.farmMemberships.userId, params.targetUserId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db
        .update(schema.farmMemberships)
        .set({
          role: params.role,
          canControlEquipment,
          canManageFinance,
          canManageMembers,
          updatedAt: new Date(),
        })
        .where(eq(schema.farmMemberships.id, existing[0].id))
        .returning();

      return {
        id: updated.id,
        farmId: updated.farmId,
        userId: updated.userId,
        role: updated.role as FarmRole,
        canControlEquipment: Boolean(updated.canControlEquipment),
        canManageFinance: Boolean(updated.canManageFinance),
        canManageMembers: Boolean(updated.canManageMembers),
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      };
    }

    const [inserted] = await db
      .insert(schema.farmMemberships)
      .values({
        id,
        farmId: params.farmId,
        userId: params.targetUserId,
        role: params.role,
        canControlEquipment,
        canManageFinance,
        canManageMembers,
      })
      .returning();

    return {
      id: inserted.id,
      farmId: inserted.farmId,
      userId: inserted.userId,
      role: inserted.role as FarmRole,
      canControlEquipment: Boolean(inserted.canControlEquipment),
      canManageFinance: Boolean(inserted.canManageFinance),
      canManageMembers: Boolean(inserted.canManageMembers),
      createdAt: inserted.createdAt.toISOString(),
      updatedAt: inserted.updatedAt.toISOString(),
    };
  }

  // ===========================================================================
  // FARMS & FIELDS CRUD (CLOUD SQL)
  // ===========================================================================

  public async listFarmsForUser(userUid: string): Promise<Farm[]> {
    if (userUid === DEFAULT_DEMO_USER_UID) {
      await this.ensureDemoSeedInCloudSql();
    }

    const membershipRows = await db
      .select({ farmId: schema.farmMemberships.farmId })
      .from(schema.farmMemberships)
      .where(eq(schema.farmMemberships.userId, userUid));

    const ownedRows = await db
      .select()
      .from(schema.farms)
      .where(eq(schema.farms.ownerId, userUid))
      .orderBy(asc(schema.farms.createdAt));

    const farmIds = new Set<string>([
      ...ownedRows.map((f) => f.id),
      ...membershipRows.map((m) => m.farmId),
    ]);

    if (farmIds.size === 0) {
      return [];
    }

    const allAccessibleFarms = await db
      .select()
      .from(schema.farms)
      .where(inArray(schema.farms.id, Array.from(farmIds)))
      .orderBy(asc(schema.farms.createdAt));

    // Enforce Demo Mode isolation
    const filtered =
      userUid === DEFAULT_DEMO_USER_UID
        ? allAccessibleFarms.filter((f) => f.ownerId === DEFAULT_DEMO_USER_UID)
        : allAccessibleFarms;

    return filtered.map((r) => this.mapFarmRow(r));
  }

  public async getFarmById(userUid: string, farmId: string): Promise<Farm> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const [row] = await db
      .select()
      .from(schema.farms)
      .where(eq(schema.farms.id, farmId))
      .limit(1);

    if (!row) {
      throw new Error(`NOT_FOUND: Farm "${farmId}" not found.`);
    }
    return this.mapFarmRow(row);
  }

  public async createFarm(
    userUid: string,
    input: Omit<Farm, 'id' | 'createdAt' | 'emergencyStopActive'>
  ): Promise<Farm> {
    const id = `farm-${crypto.randomUUID()}`;
    const cmdCode = `CMD-FRM-${Date.now().toString(36).toUpperCase()}`;

    const createdRow = await db.transaction(async (tx) => {
      const [insertedFarm] = await tx
        .insert(schema.farms)
        .values({
          id,
          ownerId: userUid,
          name: input.name,
          location: input.location,
          district: input.district,
          state: input.state,
          totalAreaAcres: Number(input.totalAreaAcres),
          cultivatedAreaAcres: Number(input.cultivatedAreaAcres),
          soilType: input.soilType,
          waterSource: input.waterSource,
          reservoirLevelPct: Number(input.reservoirLevelPct ?? 80),
          emergencyStopActive: false,
        })
        .returning();

      await tx.insert(schema.farmMemberships).values({
        id: `mem-${id}-${userUid}`,
        farmId: id,
        userId: userUid,
        role: 'owner',
        canControlEquipment: true,
        canManageFinance: true,
        canManageMembers: true,
      });

      await tx.insert(schema.farmActivityLogs).values({
        id: `AUD-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
        farmId: id,
        actorUserId: userUid,
        actor: `Farmer (${userUid})`,
        action: `CREATE_FARM (${input.name})`,
        targetResource: input.name,
        validationOutcome: 'passed',
        executionStatus: 'executed',
        commandId: cmdCode,
        details: `Registered ${input.totalAreaAcres} acres in ${input.district}, ${input.state}.`,
        timestamp: new Date().toISOString(),
      });

      return insertedFarm;
    });

    return this.mapFarmRow(createdRow);
  }

  public async updateFarm(
    userUid: string,
    farmId: string,
    patch: Partial<Omit<Farm, 'id' | 'createdAt'>>
  ): Promise<Farm> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager']);
    const [existing] = await db
      .select()
      .from(schema.farms)
      .where(eq(schema.farms.id, farmId))
      .limit(1);

    if (!existing) {
      throw new Error(`NOT_FOUND: Farm "${farmId}" not found.`);
    }

    const [updated] = await db
      .update(schema.farms)
      .set({
        name: patch.name ?? existing.name,
        location: patch.location ?? existing.location,
        district: patch.district ?? existing.district,
        state: patch.state ?? existing.state,
        totalAreaAcres:
          patch.totalAreaAcres !== undefined ? Number(patch.totalAreaAcres) : existing.totalAreaAcres,
        cultivatedAreaAcres:
          patch.cultivatedAreaAcres !== undefined
            ? Number(patch.cultivatedAreaAcres)
            : existing.cultivatedAreaAcres,
        soilType: patch.soilType ?? existing.soilType,
        waterSource: patch.waterSource ?? existing.waterSource,
        reservoirLevelPct:
          patch.reservoirLevelPct !== undefined
            ? Number(patch.reservoirLevelPct)
            : existing.reservoirLevelPct,
        emergencyStopActive:
          patch.emergencyStopActive !== undefined
            ? Boolean(patch.emergencyStopActive)
            : existing.emergencyStopActive,
        updatedAt: new Date(),
      })
      .where(eq(schema.farms.id, farmId))
      .returning();

    return this.mapFarmRow(updated);
  }

  public async deleteFarm(userUid: string, farmId: string): Promise<boolean> {
    await this.assertFarmRole(userUid, farmId, ['owner']);
    await db.delete(schema.farms).where(eq(schema.farms.id, farmId));
    return true;
  }

  public async listFieldsByFarm(userUid: string, farmId: string): Promise<Field[]> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.fields)
      .where(eq(schema.fields.farmId, farmId))
      .orderBy(asc(schema.fields.createdAt));

    return rows.map((r) => this.mapFieldRow(r));
  }

  public async getFieldById(userUid: string, fieldId: string): Promise<Field> {
    if (fieldId.startsWith('field-zone-')) {
      await this.ensureDemoSeedInCloudSql();
    }
    const [row] = await db
      .select()
      .from(schema.fields)
      .where(eq(schema.fields.id, fieldId))
      .limit(1);

    if (!row) {
      throw new Error(`NOT_FOUND: Field "${fieldId}" not found.`);
    }
    await this.assertFarmRole(userUid, row.farmId, ['owner', 'manager', 'operator', 'viewer']);
    return this.mapFieldRow(row);
  }

  public async createField(
    userUid: string,
    farmId: string,
    input: Omit<Field, 'id' | 'farmId' | 'lastUpdated' | 'pumpRuntimeTodayMin'>
  ): Promise<Field> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager']);
    const id = `field-${crypto.randomUUID()}`;
    const devId = `dev-${crypto.randomUUID()}`;
    const coordinates = input.coordinates3D || [0, 0, 0];

    const insertedField = await db.transaction(async (tx) => {
      const [fieldRow] = await tx
        .insert(schema.fields)
        .values({
          id,
          farmId,
          name: input.name,
          zoneCode: input.zoneCode,
          sizeAcres: Number(input.sizeAcres),
          cropType: input.cropType,
          variety: input.variety,
          plantingDate: input.plantingDate,
          growthStage: input.growthStage,
          irrigationMethod: input.irrigationMethod,
          soilMoistureVwcPct: Number(input.soilMoistureVwcPct),
          moistureThresholdLowPct: Number(input.moistureThresholdLowPct),
          moistureThresholdHighPct: Number(input.moistureThresholdHighPct),
          ambientTempC: Number(input.ambientTempC),
          humidityPct: Number(input.humidityPct),
          nitrogenIndex: Number(input.nitrogenIndex ?? 75),
          ndviScore: Number(input.ndviScore ?? 0.78),
          pumpActive: Boolean(input.pumpActive ?? false),
          irrigationMode: input.irrigationMode || 'auto',
          pumpRuntimeTodayMin: 0,
          maxSafeRuntimeMin: Number(input.maxSafeRuntimeMin ?? 180),
          coordinates3DJson: JSON.stringify(coordinates),
          lastUpdated: 'Just now',
        })
        .returning();

      // Default telemetry & valve device for the new field
      await tx.insert(schema.devices).values({
        id: devId,
        farmId,
        fieldId: id,
        name: `${input.zoneCode} Soil & Valve Node`,
        type: 'soil-sensor',
        status: 'online',
        batteryPct: 100,
        signalRssiDbm: -61,
        firmwareVersion: 'v3.2.0-tls',
        lastSeen: 'Just now',
        lastMeasurement: `${input.soilMoistureVwcPct}% VWC · ${input.ambientTempC}°C`,
        mqttTopic: `agriverse/farms/${farmId}/fields/${id}/devices/${devId}/telemetry`,
        isSimulated: true,
      });

      // Default irrigation zone
      await tx.insert(schema.irrigationZones).values({
        id: `izone-${id}`,
        farmId,
        fieldId: id,
        zoneCode: input.zoneCode,
        valveDeviceId: devId,
        irrigationMethod: input.irrigationMethod,
        flowRateLpm: 45.0,
        pressureBar: 2.1,
        valveOpen: Boolean(input.pumpActive),
      });

      // Initial baseline sensor reading
      await tx.insert(schema.sensorReadings).values({
        id: `sr-${crypto.randomUUID()}`,
        farmId,
        fieldId: id,
        deviceId: devId,
        timestampLabel: '06:00',
        soilMoistureVwcPct: Number(input.soilMoistureVwcPct),
        temperatureC: Number(input.ambientTempC),
        humidityPct: Number(input.humidityPct),
        waterLevelPct: 80,
        source: 'simulated',
      });

      await tx.insert(schema.farmActivityLogs).values({
        id: `AUD-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
        farmId,
        fieldId: id,
        actorUserId: userUid,
        actor: `Farmer (${userUid})`,
        action: `CREATE_FIELD (${input.name})`,
        targetResource: input.zoneCode,
        validationOutcome: 'passed',
        executionStatus: 'executed',
        commandId: `CMD-FLD-${Date.now().toString(36).toUpperCase()}`,
        details: `Created ${input.sizeAcres} acre plot for ${input.cropType} (${input.irrigationMethod}).`,
        timestamp: new Date().toISOString(),
      });

      return fieldRow;
    });

    return this.mapFieldRow(insertedField);
  }

  public async updateField(
    userUid: string,
    fieldId: string,
    patch: Partial<Omit<Field, 'id' | 'farmId'>>
  ): Promise<Field> {
    const existing = await this.getFieldById(userUid, fieldId);
    await this.assertFarmRole(userUid, existing.farmId, ['owner', 'manager', 'operator']);

    const [updated] = await db
      .update(schema.fields)
      .set({
        name: patch.name ?? existing.name,
        zoneCode: patch.zoneCode ?? existing.zoneCode,
        sizeAcres: patch.sizeAcres !== undefined ? Number(patch.sizeAcres) : existing.sizeAcres,
        cropType: patch.cropType ?? existing.cropType,
        variety: patch.variety ?? existing.variety,
        plantingDate: patch.plantingDate ?? existing.plantingDate,
        growthStage: patch.growthStage ?? existing.growthStage,
        irrigationMethod: patch.irrigationMethod ?? existing.irrigationMethod,
        soilMoistureVwcPct:
          patch.soilMoistureVwcPct !== undefined
            ? Number(patch.soilMoistureVwcPct)
            : existing.soilMoistureVwcPct,
        moistureThresholdLowPct:
          patch.moistureThresholdLowPct !== undefined
            ? Number(patch.moistureThresholdLowPct)
            : existing.moistureThresholdLowPct,
        moistureThresholdHighPct:
          patch.moistureThresholdHighPct !== undefined
            ? Number(patch.moistureThresholdHighPct)
            : existing.moistureThresholdHighPct,
        ambientTempC:
          patch.ambientTempC !== undefined ? Number(patch.ambientTempC) : existing.ambientTempC,
        humidityPct:
          patch.humidityPct !== undefined ? Number(patch.humidityPct) : existing.humidityPct,
        nitrogenIndex:
          patch.nitrogenIndex !== undefined ? Number(patch.nitrogenIndex) : existing.nitrogenIndex,
        ndviScore: patch.ndviScore !== undefined ? Number(patch.ndviScore) : existing.ndviScore,
        pumpActive:
          patch.pumpActive !== undefined ? Boolean(patch.pumpActive) : existing.pumpActive,
        irrigationMode: patch.irrigationMode ?? existing.irrigationMode,
        pumpRuntimeTodayMin:
          patch.pumpRuntimeTodayMin !== undefined
            ? Number(patch.pumpRuntimeTodayMin)
            : existing.pumpRuntimeTodayMin,
        maxSafeRuntimeMin:
          patch.maxSafeRuntimeMin !== undefined
            ? Number(patch.maxSafeRuntimeMin)
            : existing.maxSafeRuntimeMin,
        coordinates3DJson: patch.coordinates3D
          ? JSON.stringify(patch.coordinates3D)
          : JSON.stringify(existing.coordinates3D),
        lastUpdated: new Date().toISOString(),
        updatedAt: new Date(),
      })
      .where(eq(schema.fields.id, fieldId))
      .returning();

    return this.mapFieldRow(updated);
  }

  public async deleteField(userUid: string, fieldId: string): Promise<boolean> {
    const existing = await this.getFieldById(userUid, fieldId);
    await this.assertFarmRole(userUid, existing.farmId, ['owner', 'manager']);
    await db.delete(schema.fields).where(eq(schema.fields.id, fieldId));
    return true;
  }

  // ===========================================================================
  // CROPS & CROP CYCLES (CLOUD SQL)
  // ===========================================================================

  public async listCropsByFarm(userUid: string, farmId: string): Promise<CropRecord[]> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.crops)
      .where(eq(schema.crops.farmId, farmId))
      .orderBy(asc(schema.crops.createdAt));

    return rows.map((r) => ({
      id: r.id,
      farmId: r.farmId,
      fieldId: r.fieldId || undefined,
      name: r.name,
      variety: r.variety,
      scientificName: r.scientificName,
      idealMoistureMinPct: Number(r.idealMoistureMinPct),
      idealMoistureMaxPct: Number(r.idealMoistureMaxPct),
      seasonDurationDays: Number(r.seasonDurationDays),
      createdAt: r.createdAt.toISOString(),
    }));
  }

  public async listCropCyclesByField(userUid: string, fieldId: string): Promise<CropCycleRecord[]> {
    const field = await this.getFieldById(userUid, fieldId);
    await this.assertFarmRole(userUid, field.farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.cropCycles)
      .where(eq(schema.cropCycles.fieldId, fieldId))
      .orderBy(desc(schema.cropCycles.createdAt));

    return rows.map((r) => ({
      id: r.id,
      farmId: r.farmId,
      fieldId: r.fieldId,
      cropId: r.cropId || undefined,
      cropName: r.cropName,
      variety: r.variety,
      seasonName: r.seasonName,
      plantingDate: r.plantingDate,
      expectedHarvestDate: r.expectedHarvestDate,
      actualHarvestDate: r.actualHarvestDate || undefined,
      growthStage: r.growthStage,
      status: (r.status as CropCycleRecord['status']) || 'active',
      expectedYieldQuintals: Number(r.expectedYieldQuintals),
      actualYieldQuintals:
        r.actualYieldQuintals !== null && r.actualYieldQuintals !== undefined
          ? Number(r.actualYieldQuintals)
          : undefined,
      notes: r.notes,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  public async createCropCycle(
    userUid: string,
    fieldId: string,
    input: Omit<CropCycleRecord, 'id' | 'farmId' | 'fieldId' | 'createdAt'>
  ): Promise<CropCycleRecord> {
    const field = await this.getFieldById(userUid, fieldId);
    await this.assertFarmRole(userUid, field.farmId, ['owner', 'manager']);

    const id = `cycle-${crypto.randomUUID()}`;
    const [inserted] = await db
      .insert(schema.cropCycles)
      .values({
        id,
        farmId: field.farmId,
        fieldId,
        cropId: input.cropId || null,
        cropName: input.cropName,
        variety: input.variety,
        seasonName: input.seasonName || 'Kharif / Rabi',
        plantingDate: input.plantingDate,
        expectedHarvestDate: input.expectedHarvestDate,
        actualHarvestDate: input.actualHarvestDate || null,
        growthStage: input.growthStage,
        status: input.status || 'active',
        expectedYieldQuintals: Number(input.expectedYieldQuintals ?? 0),
        actualYieldQuintals:
          input.actualYieldQuintals !== undefined ? Number(input.actualYieldQuintals) : null,
        notes: input.notes || '',
      })
      .returning();

    return {
      id: inserted.id,
      farmId: inserted.farmId,
      fieldId: inserted.fieldId,
      cropId: inserted.cropId || undefined,
      cropName: inserted.cropName,
      variety: inserted.variety,
      seasonName: inserted.seasonName,
      plantingDate: inserted.plantingDate,
      expectedHarvestDate: inserted.expectedHarvestDate,
      actualHarvestDate: inserted.actualHarvestDate || undefined,
      growthStage: inserted.growthStage,
      status: inserted.status as CropCycleRecord['status'],
      expectedYieldQuintals: Number(inserted.expectedYieldQuintals),
      actualYieldQuintals:
        inserted.actualYieldQuintals !== null ? Number(inserted.actualYieldQuintals) : undefined,
      notes: inserted.notes,
      createdAt: inserted.createdAt.toISOString(),
    };
  }

  // ===========================================================================
  // DEVICES & SENSOR TELEMETRY (CLOUD SQL)
  // ===========================================================================

  public async listDevicesByFarm(userUid: string, farmId: string): Promise<Device[]> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.devices)
      .where(eq(schema.devices.farmId, farmId))
      .orderBy(asc(schema.devices.createdAt));

    return rows.map((r) => this.mapDeviceRow(r));
  }

  public async createDevice(
    userUid: string,
    farmId: string,
    input: Omit<Device, 'id' | 'farmId' | 'lastSeen' | 'lastMeasurement' | 'mqttTopic'> & {
      lastMeasurement?: string;
      mqttTopic?: string;
    }
  ): Promise<Device> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager']);
    const id = `dev-${crypto.randomUUID()}`;
    const mqttTopic =
      input.mqttTopic ||
      `agriverse/farms/${farmId}/fields/${input.fieldId}/devices/${id}/telemetry`;

    const [inserted] = await db
      .insert(schema.devices)
      .values({
        id,
        farmId,
        fieldId: input.fieldId,
        name: input.name,
        type: input.type,
        status: input.status || 'online',
        batteryPct: Number(input.batteryPct ?? 100),
        signalRssiDbm: Number(input.signalRssiDbm ?? -62),
        firmwareVersion: input.firmwareVersion || 'v3.2.0-tls',
        lastSeen: 'Just now',
        lastMeasurement: input.lastMeasurement || 'Initialized',
        mqttTopic,
        isSimulated: true,
      })
      .returning();

    return this.mapDeviceRow(inserted);
  }

  public async updateDevice(
    userUid: string,
    deviceId: string,
    patch: Partial<
      Pick<Device, 'name' | 'status' | 'batteryPct' | 'signalRssiDbm' | 'firmwareVersion'>
    >
  ): Promise<Device> {
    if (deviceId.startsWith('dev-')) {
      await this.ensureDemoSeedInCloudSql();
    }

    const [existing] = await db
      .select()
      .from(schema.devices)
      .where(eq(schema.devices.id, deviceId))
      .limit(1);

    if (!existing) {
      throw new Error('NOT_FOUND: Device not found.');
    }

    // Viewers cannot control or alter equipment state
    await this.assertFarmRole(userUid, existing.farmId, ['owner', 'manager', 'operator']);

    const previousStatus = existing.status;
    const nextStatus = (patch.status || existing.status) as DeviceStatus;
    const lastSeen = nextStatus === 'online' ? 'Just now' : `Not Connected (${nextStatus})`;

    const [updated] = await db
      .update(schema.devices)
      .set({
        name: patch.name ?? existing.name,
        status: nextStatus,
        batteryPct:
          patch.batteryPct !== undefined ? Number(patch.batteryPct) : existing.batteryPct,
        signalRssiDbm:
          patch.signalRssiDbm !== undefined ? Number(patch.signalRssiDbm) : existing.signalRssiDbm,
        firmwareVersion: patch.firmwareVersion ?? existing.firmwareVersion,
        lastSeen,
        updatedAt: new Date(),
      })
      .where(eq(schema.devices.id, deviceId))
      .returning();

    await db.insert(schema.deviceEvents).values({
      id: `dev-evt-${crypto.randomUUID()}`,
      farmId: existing.farmId,
      fieldId: existing.fieldId,
      deviceId,
      eventType: 'status_change',
      previousStatus,
      newStatus: nextStatus,
      details: `Device "${existing.name}" transitioned from ${previousStatus} to ${nextStatus}.`,
    });

    // Fail-safe: If device goes offline or fault, stop active pump on that field
    if (nextStatus === 'offline' || nextStatus === 'fault') {
      await db
        .update(schema.fields)
        .set({ pumpActive: false, updatedAt: new Date() })
        .where(eq(schema.fields.id, existing.fieldId));

      await this.createNotification({
        farmId: existing.farmId,
        userId: userUid,
        title: `Sensor Not Connected: ${existing.name}`,
        message: `${existing.name} reported ${nextStatus.toUpperCase()}. Safety interlock paused automatic watering for ${existing.fieldId}.`,
        category: 'device-offline',
        severity: 'critical',
        linkedModule: 'devices',
        linkedRecordId: deviceId,
      });
    }

    await this.recordActivityLog({
      farmId: existing.farmId,
      fieldId: existing.fieldId,
      actorUserId: userUid,
      actor: `User (${userUid})`,
      action: `SET_DEVICE_STATE_${nextStatus.toUpperCase()}`,
      targetResource: existing.name,
      validationOutcome: nextStatus === 'online' ? 'passed' : 'warning',
      executionStatus: 'simulated-ack',
      commandId: `CMD-DEV-${Date.now().toString(36).toUpperCase()}`,
      details: `Device "${existing.name}" transitioned to ${nextStatus.toUpperCase()}.`,
    });

    return this.mapDeviceRow(updated);
  }

  public async ingestSensorReading(
    userUid: string,
    input: {
      farmId: string;
      fieldId: string;
      deviceId?: string;
      soilMoistureVwcPct: number;
      temperatureC: number;
      humidityPct: number;
      waterLevelPct?: number;
      source?: 'mqtt-device' | 'simulated' | 'manual';
      timestampLabel?: string;
    }
  ) {
    await this.assertFarmRole(userUid, input.farmId, ['owner', 'manager', 'operator']);
    const field = await this.getFieldById(userUid, input.fieldId);
    const farm = await this.getFarmById(userUid, input.farmId);

    const nowIso = new Date().toISOString();
    const timestamp =
      input.timestampLabel ||
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const waterLevelPct = input.waterLevelPct ?? farm.reservoirLevelPct;

    const readingId = `sr-${crypto.randomUUID()}`;
    const soilMoistureVwcPct = Number(input.soilMoistureVwcPct);
    const temperatureC = Number(input.temperatureC);
    const humidityPct = Number(input.humidityPct);
    const waterLevel = Number(waterLevelPct);
    const source = input.source || 'simulated';

    await db.transaction(async (tx) => {
      await tx.insert(schema.sensorReadings).values({
        id: readingId,
        farmId: input.farmId,
        fieldId: input.fieldId,
        deviceId: input.deviceId || null,
        timestampLabel: timestamp,
        soilMoistureVwcPct,
        temperatureC,
        humidityPct,
        waterLevelPct: waterLevel,
        source,
      });

      await tx
        .update(schema.fields)
        .set({
          soilMoistureVwcPct,
          ambientTempC: temperatureC,
          humidityPct,
          lastUpdated: nowIso,
          updatedAt: new Date(),
        })
        .where(eq(schema.fields.id, field.id));

      if (typeof input.waterLevelPct === 'number') {
        await tx
          .update(schema.farms)
          .set({
            reservoirLevelPct: Number(input.waterLevelPct),
            updatedAt: new Date(),
          })
          .where(eq(schema.farms.id, farm.id));
      }
    });

    if (soilMoistureVwcPct < field.moistureThresholdLowPct) {
      await this.createNotification({
        farmId: input.farmId,
        userId: userUid,
        title: `Low Soil Moisture Alert: ${field.zoneCode}`,
        message: `Soil moisture in ${field.name} dropped to ${soilMoistureVwcPct}% (threshold: ${field.moistureThresholdLowPct}%).`,
        category: 'moisture',
        severity: 'warning',
        linkedModule: 'irrigation',
        linkedRecordId: field.id,
      });
    }

    return {
      id: readingId,
      farmId: input.farmId,
      fieldId: input.fieldId,
      deviceId: input.deviceId,
      timestamp,
      soilMoistureVwcPct,
      temperatureC,
      humidityPct,
      waterLevelPct: waterLevel,
      source,
      recordedAt: nowIso,
    };
  }

  public async getSensorHistory(userUid: string, fieldId: string): Promise<SensorReadingPoint[]> {
    const field = await this.getFieldById(userUid, fieldId);
    await this.assertFarmRole(userUid, field.farmId, ['owner', 'manager', 'operator', 'viewer']);

    const rows = await db
      .select()
      .from(schema.sensorReadings)
      .where(eq(schema.sensorReadings.fieldId, fieldId))
      .orderBy(asc(schema.sensorReadings.createdAt));

    return rows.map((r) => ({
      timestamp: r.timestampLabel,
      soilMoistureVwcPct: Number(r.soilMoistureVwcPct),
      temperatureC: Number(r.temperatureC),
      humidityPct: Number(r.humidityPct),
      waterLevelPct: Number(r.waterLevelPct),
    }));
  }

  public async getLatestSensorReading(
    userUid: string,
    fieldId: string
  ): Promise<SensorReadingPoint | null> {
    const history = await this.getSensorHistory(userUid, fieldId);
    return history.length > 0 ? history[history.length - 1] : null;
  }

  // ===========================================================================
  // IRRIGATION SAFETY, COMMANDS, SCHEDULES & EMERGENCY STOP (CLOUD SQL)
  // ===========================================================================

  public async validateIrrigation(
    userUid: string,
    params: {
      fieldId: string;
      action: 'START_PUMP' | 'STOP_PUMP';
      durationMinutes?: number;
    }
  ) {
    const field = await this.getFieldById(userUid, params.fieldId);
    await this.assertFarmRole(userUid, field.farmId, ['owner', 'manager', 'operator', 'viewer']);
    const farm = await this.getFarmById(userUid, field.farmId);
    const allDevices = await this.listDevicesByFarm(userUid, field.farmId);
    const fieldDevices = allDevices.filter((d) => d.fieldId === field.id);

    return validateIrrigationCommand({
      action: params.action,
      farm,
      field,
      fieldDevices,
      requestedDurationMin: params.durationMinutes || 30,
    });
  }

  public async executeIrrigationCommand(
    userUid: string,
    params: {
      fieldId: string;
      action: 'START_PUMP' | 'STOP_PUMP';
      durationMinutes?: number;
      actorLabel?: string;
      transportMode?: 'mqtt-tls' | 'simulator';
    }
  ) {
    const field = await this.getFieldById(userUid, params.fieldId);
    // Viewers are strictly forbidden from controlling equipment
    await this.assertFarmRole(userUid, field.farmId, ['owner', 'manager', 'operator']);

    const farm = await this.getFarmById(userUid, field.farmId);
    const allDevices = await this.listDevicesByFarm(userUid, field.farmId);
    const fieldDevices = allDevices.filter((d) => d.fieldId === field.id);
    const requestedDurationMin = params.durationMinutes || 30;

    const validation = validateIrrigationCommand({
      action: params.action,
      farm,
      field,
      fieldDevices,
      requestedDurationMin,
    });

    const now = new Date();
    const nowIso = now.toISOString();
    // Demo user always runs in simulator mode so Demo Mode never triggers physical hardware
    const transportMode =
      userUid === DEFAULT_DEMO_USER_UID ? 'simulator' : params.transportMode || 'simulator';
    const hasOfflineDevice = fieldDevices.some(
      (d) => d.status === 'offline' || d.status === 'fault'
    );

    const executionStatus: DeviceCommandRecord['executionStatus'] = validation.allowed
      ? transportMode === 'simulator'
        ? 'simulated-ack'
        : 'executed'
      : 'rejected';

    const ackStatus: DeviceCommandRecord['ackStatus'] = validation.allowed
      ? 'acknowledged'
      : 'rejected';

    const commandRecord: DeviceCommandRecord = {
      id: `cmd-${crypto.randomUUID()}`,
      commandCode: validation.commandId,
      farmId: farm.id,
      fieldId: field.id,
      deviceId: fieldDevices[0]?.id,
      issuedByUserId: userUid,
      actorLabel: params.actorLabel || `Operator (${userUid})`,
      action: params.action,
      durationMinutes: requestedDurationMin,
      transportMode,
      validationOutcome: validation.validationOutcome,
      executionStatus,
      ackStatus,
      reason: validation.reason,
      payload: {
        action: params.action,
        durationMinutes: requestedDurationMin,
        fieldId: field.id,
        zoneCode: field.zoneCode,
      },
      issuedAt: nowIso,
      acknowledgedAt: validation.allowed ? nowIso : undefined,
      completedAt: validation.allowed ? nowIso : undefined,
    };

    let updatedField: Field = field;

    await db.transaction(async (tx) => {
      await tx.insert(schema.deviceCommands).values({
        id: commandRecord.id,
        commandCode: commandRecord.commandCode,
        farmId: commandRecord.farmId,
        fieldId: commandRecord.fieldId,
        deviceId: commandRecord.deviceId || null,
        issuedByUserId: commandRecord.issuedByUserId,
        actorLabel: commandRecord.actorLabel,
        action: commandRecord.action,
        durationMinutes: commandRecord.durationMinutes,
        transportMode: commandRecord.transportMode,
        validationOutcome: commandRecord.validationOutcome,
        executionStatus: commandRecord.executionStatus,
        ackStatus: commandRecord.ackStatus,
        reason: commandRecord.reason,
        payloadJson: JSON.stringify(commandRecord.payload),
        issuedAt: now,
        acknowledgedAt: validation.allowed ? now : null,
        completedAt: validation.allowed ? now : null,
      });

      if (!validation.allowed) {
        let eventType: SafetyEventRecord['eventType'] = 'invalid-telemetry';
        if (farm.emergencyStopActive) eventType = 'emergency-stop';
        else if (farm.reservoirLevelPct < 15) eventType = 'low-reservoir';
        else if (hasOfflineDevice) eventType = 'device-offline';
        else if (field.pumpRuntimeTodayMin + requestedDurationMin > field.maxSafeRuntimeMin) {
          eventType = 'max-runtime-exceeded';
        }

        await tx.insert(schema.equipmentSafetyEvents).values({
          id: `safe-${crypto.randomUUID()}`,
          farmId: farm.id,
          fieldId: field.id,
          deviceId: fieldDevices[0]?.id || null,
          commandCode: validation.commandId,
          eventType,
          severity: 'critical',
          blockedReason: validation.reason,
          reservoirLevelPct: farm.reservoirLevelPct,
          soilMoistureVwcPct: field.soilMoistureVwcPct,
          emergencyStopActive: farm.emergencyStopActive,
          resolved: false,
        });
      } else {
        const isStarting = params.action === 'START_PUMP';
        const nextVwc = isStarting
          ? Math.min(62, Number((field.soilMoistureVwcPct + 4.5).toFixed(1)))
          : field.soilMoistureVwcPct;
        const nextRuntime = isStarting
          ? field.pumpRuntimeTodayMin + requestedDurationMin
          : field.pumpRuntimeTodayMin;
        const lastUpdatedLabel = `Just now (${
          transportMode === 'simulator' ? 'Simulated Command' : 'MQTT Command'
        })`;

        const [updatedFieldRow] = await tx
          .update(schema.fields)
          .set({
            pumpActive: isStarting,
            soilMoistureVwcPct: nextVwc,
            pumpRuntimeTodayMin: nextRuntime,
            lastUpdated: lastUpdatedLabel,
            updatedAt: now,
          })
          .where(eq(schema.fields.id, field.id))
          .returning();

        updatedField = this.mapFieldRow(updatedFieldRow);

        await tx.insert(schema.irrigationRuns).values({
          id: `run-${crypto.randomUUID()}`,
          farmId: farm.id,
          fieldId: field.id,
          commandCode: validation.commandId,
          triggeredByUserId: userUid,
          triggerSource: 'manual',
          action: params.action,
          requestedDurationMin,
          actualDurationMin: isStarting ? requestedDurationMin : 0,
          estimatedWaterLiters: isStarting ? requestedDurationMin * 45 : 0,
          status: isStarting ? 'running' : 'stopped',
          startedAt: now,
          endedAt: isStarting ? null : now,
        });

        await tx.insert(schema.commandAcknowledgements).values({
          id: `ack-${crypto.randomUUID()}`,
          commandId: commandRecord.id,
          commandCode: commandRecord.commandCode,
          farmId: farm.id,
          fieldId: field.id,
          deviceId: commandRecord.deviceId || null,
          ackStatus: 'acknowledged',
          details:
            transportMode === 'simulator'
              ? 'Simulated actuator acknowledgement received.'
              : 'MQTT TLS actuator acknowledgement received.',
          transportMode,
          acknowledgedByUserId: userUid,
          acknowledgedAt: now,
        });
      }
    });

    if (validation.allowed) {
      const isStarting = params.action === 'START_PUMP';
      await this.createNotification({
        farmId: farm.id,
        userId: userUid,
        title: isStarting
          ? `Watering Started (${transportMode === 'simulator' ? 'Simulated' : 'Verified'}): ${field.zoneCode}`
          : `Watering Stopped (${transportMode === 'simulator' ? 'Simulated' : 'Verified'}): ${field.zoneCode}`,
        message: `${validation.commandId}: ${validation.reason}`,
        category: 'irrigation',
        severity: 'info',
        linkedModule: 'irrigation',
        linkedRecordId: field.id,
      });
    }

    await this.recordActivityLog({
      farmId: farm.id,
      fieldId: field.id,
      actorUserId: userUid,
      actor: commandRecord.actorLabel,
      action: `${params.action === 'START_PUMP' ? 'Start Watering' : 'Stop Watering'} (${field.zoneCode})`,
      targetResource: `${field.name} Pump`,
      validationOutcome: validation.validationOutcome,
      executionStatus: validation.allowed ? 'simulated-ack' : 'rejected',
      commandId: validation.commandId,
      details: `[${transportMode.toUpperCase()}] ${validation.reason}`,
    });

    return {
      allowed: validation.allowed,
      validationOutcome: validation.validationOutcome,
      reason: validation.reason,
      commandId: validation.commandId,
      executionState: !validation.allowed
        ? hasOfflineDevice
          ? ('device-not-connected' as const)
          : ('failed' as const)
        : params.action === 'START_PUMP'
          ? ('running' as const)
          : ('stopped' as const),
      command: commandRecord,
      updatedField,
    };
  }

  public async acknowledgeDeviceCommand(
    userUid: string,
    commandIdOrCode: string,
    ackStatus: 'acknowledged' | 'timeout' | 'rejected',
    details?: string
  ): Promise<DeviceCommandRecord> {
    let rows = await db
      .select()
      .from(schema.deviceCommands)
      .where(eq(schema.deviceCommands.id, commandIdOrCode))
      .limit(1);

    if (rows.length === 0) {
      rows = await db
        .select()
        .from(schema.deviceCommands)
        .where(eq(schema.deviceCommands.commandCode, commandIdOrCode))
        .limit(1);
    }

    if (rows.length === 0) {
      throw new Error('NOT_FOUND: Command record not found.');
    }

    const target = rows[0];
    await this.assertFarmRole(userUid, target.farmId, ['owner', 'manager', 'operator']);

    const now = new Date();
    const nextExecStatus =
      ackStatus === 'timeout' || ackStatus === 'rejected' ? 'failed' : target.executionStatus;
    const nextReason = details ? `${target.reason} (${details})` : target.reason;

    const [updated] = await db
      .update(schema.deviceCommands)
      .set({
        ackStatus,
        executionStatus: nextExecStatus,
        reason: nextReason,
        acknowledgedAt: now,
        completedAt: ackStatus === 'acknowledged' ? now : target.completedAt,
      })
      .where(eq(schema.deviceCommands.id, target.id))
      .returning();

    await db.insert(schema.commandAcknowledgements).values({
      id: `ack-${crypto.randomUUID()}`,
      commandId: updated.id,
      commandCode: updated.commandCode,
      farmId: updated.farmId,
      fieldId: updated.fieldId,
      deviceId: updated.deviceId || null,
      ackStatus,
      details: details || `Command ${ackStatus}`,
      transportMode: updated.transportMode,
      acknowledgedByUserId: userUid,
      acknowledgedAt: now,
    });

    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(updated.payloadJson);
    } catch {
      payload = {};
    }

    return {
      id: updated.id,
      commandCode: updated.commandCode,
      farmId: updated.farmId,
      fieldId: updated.fieldId,
      deviceId: updated.deviceId || undefined,
      issuedByUserId: updated.issuedByUserId,
      actorLabel: updated.actorLabel,
      action: updated.action as 'START_PUMP' | 'STOP_PUMP',
      durationMinutes: Number(updated.durationMinutes),
      transportMode: updated.transportMode as 'mqtt-tls' | 'simulator',
      validationOutcome: updated.validationOutcome as DeviceCommandRecord['validationOutcome'],
      executionStatus: updated.executionStatus as DeviceCommandRecord['executionStatus'],
      ackStatus: updated.ackStatus as DeviceCommandRecord['ackStatus'],
      reason: updated.reason,
      payload,
      issuedAt: updated.issuedAt.toISOString(),
      acknowledgedAt: updated.acknowledgedAt?.toISOString(),
      completedAt: updated.completedAt?.toISOString(),
    };
  }

  public async toggleEmergencyStop(userUid: string, farmId: string, active?: boolean): Promise<Farm> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator']);
    const farm = await this.getFarmById(userUid, farmId);
    const nextState = typeof active === 'boolean' ? active : !farm.emergencyStopActive;

    const [updatedFarmRow] = await db
      .update(schema.farms)
      .set({
        emergencyStopActive: nextState,
        updatedAt: new Date(),
      })
      .where(eq(schema.farms.id, farmId))
      .returning();

    if (nextState) {
      await db
        .update(schema.fields)
        .set({ pumpActive: false, updatedAt: new Date() })
        .where(eq(schema.fields.farmId, farmId));
    }

    const cmdCode = `CMD-ESTOP-${Date.now().toString(36).toUpperCase()}`;
    await this.recordActivityLog({
      farmId,
      actorUserId: userUid,
      actor: `Safety Override (${userUid})`,
      action: nextState ? 'ACTIVATE_EMERGENCY_STOP' : 'RESET_EMERGENCY_STOP',
      targetResource: farm.name,
      validationOutcome: 'passed',
      executionStatus: 'simulated-ack',
      commandId: cmdCode,
      details: nextState
        ? 'All farm pumps stopped immediately via fail-safe emergency stop.'
        : 'Emergency stop cleared; normal safety interlocks resumed.',
    });

    return this.mapFarmRow(updatedFarmRow);
  }

  public async listIrrigationRuns(userUid: string, farmId: string): Promise<IrrigationRunRecord[]> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.irrigationRuns)
      .where(eq(schema.irrigationRuns.farmId, farmId))
      .orderBy(desc(schema.irrigationRuns.startedAt));

    return rows.map((r) => ({
      id: r.id,
      farmId: r.farmId,
      fieldId: r.fieldId,
      scheduleId: r.scheduleId || undefined,
      commandCode: r.commandCode,
      triggeredByUserId: r.triggeredByUserId,
      triggerSource: r.triggerSource as IrrigationRunRecord['triggerSource'],
      action: r.action as 'START_PUMP' | 'STOP_PUMP',
      requestedDurationMin: Number(r.requestedDurationMin),
      actualDurationMin: Number(r.actualDurationMin),
      estimatedWaterLiters: Number(r.estimatedWaterLiters),
      status: r.status as IrrigationRunRecord['status'],
      startedAt: r.startedAt.toISOString(),
      endedAt: r.endedAt?.toISOString(),
    }));
  }

  public async listDeviceCommands(userUid: string, farmId: string): Promise<DeviceCommandRecord[]> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.deviceCommands)
      .where(eq(schema.deviceCommands.farmId, farmId))
      .orderBy(desc(schema.deviceCommands.issuedAt));

    return rows.map((r) => {
      let payload: Record<string, unknown> = {};
      try {
        payload = JSON.parse(r.payloadJson);
      } catch {
        payload = {};
      }
      return {
        id: r.id,
        commandCode: r.commandCode,
        farmId: r.farmId,
        fieldId: r.fieldId,
        deviceId: r.deviceId || undefined,
        issuedByUserId: r.issuedByUserId,
        actorLabel: r.actorLabel,
        action: r.action as 'START_PUMP' | 'STOP_PUMP',
        durationMinutes: Number(r.durationMinutes),
        transportMode: r.transportMode as 'mqtt-tls' | 'simulator',
        validationOutcome: r.validationOutcome as DeviceCommandRecord['validationOutcome'],
        executionStatus: r.executionStatus as DeviceCommandRecord['executionStatus'],
        ackStatus: r.ackStatus as DeviceCommandRecord['ackStatus'],
        reason: r.reason,
        payload,
        issuedAt: r.issuedAt.toISOString(),
        acknowledgedAt: r.acknowledgedAt?.toISOString(),
        completedAt: r.completedAt?.toISOString(),
      };
    });
  }

  public async listSchedulesByFarm(userUid: string, farmId: string): Promise<IrrigationSchedule[]> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.irrigationSchedules)
      .where(eq(schema.irrigationSchedules.farmId, farmId))
      .orderBy(desc(schema.irrigationSchedules.createdAt));

    return rows.map((r) => this.mapScheduleRow(r));
  }

  public async createSchedule(
    userUid: string,
    farmId: string,
    input: Omit<IrrigationSchedule, 'id' | 'farmId' | 'lastRunStatus'>
  ): Promise<IrrigationSchedule> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator']);
    const id = `sched-${crypto.randomUUID()}`;

    const [inserted] = await db
      .insert(schema.irrigationSchedules)
      .values({
        id,
        farmId,
        fieldId: input.fieldId,
        fieldName: input.fieldName,
        startTime: input.startTime,
        durationMinutes: Number(input.durationMinutes),
        daysOfWeekJson: JSON.stringify(input.daysOfWeek),
        mode: input.mode || 'auto',
        moistureTriggerBelowPct: Number(input.moistureTriggerBelowPct),
        enabled: Boolean(input.enabled ?? true),
        lastRunStatus: 'pending',
      })
      .returning();

    await this.recordActivityLog({
      farmId,
      fieldId: input.fieldId,
      actorUserId: userUid,
      actor: `User (${userUid})`,
      action: `CREATE_IRRIGATION_SCHEDULE (${input.fieldName})`,
      targetResource: input.fieldName,
      validationOutcome: 'passed',
      executionStatus: 'simulated-ack',
      commandId: `CMD-SCH-${Date.now().toString(36).toUpperCase()}`,
      details: `Scheduled ${input.durationMinutes} min at ${input.startTime} on ${input.daysOfWeek.join(', ')}.`,
    });

    return this.mapScheduleRow(inserted);
  }

  public async updateSchedule(
    userUid: string,
    scheduleId: string,
    patch: Partial<Omit<IrrigationSchedule, 'id' | 'farmId'>>
  ): Promise<IrrigationSchedule> {
    const [existing] = await db
      .select()
      .from(schema.irrigationSchedules)
      .where(eq(schema.irrigationSchedules.id, scheduleId))
      .limit(1);

    if (!existing) {
      throw new Error('NOT_FOUND: Schedule not found.');
    }

    await this.assertFarmRole(userUid, existing.farmId, ['owner', 'manager', 'operator']);

    const [updated] = await db
      .update(schema.irrigationSchedules)
      .set({
        fieldId: patch.fieldId ?? existing.fieldId,
        fieldName: patch.fieldName ?? existing.fieldName,
        startTime: patch.startTime ?? existing.startTime,
        durationMinutes:
          patch.durationMinutes !== undefined
            ? Number(patch.durationMinutes)
            : existing.durationMinutes,
        daysOfWeekJson: patch.daysOfWeek
          ? JSON.stringify(patch.daysOfWeek)
          : existing.daysOfWeekJson,
        mode: patch.mode ?? existing.mode,
        moistureTriggerBelowPct:
          patch.moistureTriggerBelowPct !== undefined
            ? Number(patch.moistureTriggerBelowPct)
            : existing.moistureTriggerBelowPct,
        enabled: patch.enabled !== undefined ? Boolean(patch.enabled) : existing.enabled,
        lastRunStatus: patch.lastRunStatus ?? existing.lastRunStatus,
        updatedAt: new Date(),
      })
      .where(eq(schema.irrigationSchedules.id, scheduleId))
      .returning();

    return this.mapScheduleRow(updated);
  }

  public async deleteSchedule(userUid: string, scheduleId: string): Promise<boolean> {
    const [existing] = await db
      .select()
      .from(schema.irrigationSchedules)
      .where(eq(schema.irrigationSchedules.id, scheduleId))
      .limit(1);

    if (!existing) {
      throw new Error('NOT_FOUND: Schedule not found.');
    }

    await this.assertFarmRole(userUid, existing.farmId, ['owner', 'manager']);
    await db
      .delete(schema.irrigationSchedules)
      .where(eq(schema.irrigationSchedules.id, scheduleId));
    return true;
  }

  // ===========================================================================
  // FINANCE (EXPENSES, INCOMES & SUMMARY — CLOUD SQL)
  // ===========================================================================

  public async listExpenses(userUid: string, farmId: string): Promise<ExpenseRecord[]> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.expenses)
      .where(eq(schema.expenses.farmId, farmId))
      .orderBy(desc(schema.expenses.createdAt));

    return rows.map((r) => ({
      id: r.id,
      farmId: r.farmId,
      fieldId: r.fieldId,
      cropName: r.cropName,
      category: r.category as ExpenseRecord['category'],
      description: r.description,
      estimatedAmountInr: Number(r.estimatedAmountInr),
      actualAmountInr: Number(r.actualAmountInr),
      date: r.date,
    }));
  }

  public async createExpense(
    userUid: string,
    farmId: string,
    input: Omit<ExpenseRecord, 'id' | 'farmId'>
  ): Promise<ExpenseRecord> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager']);
    const id = `exp-${crypto.randomUUID()}`;

    const [inserted] = await db
      .insert(schema.expenses)
      .values({
        id,
        farmId,
        fieldId: input.fieldId,
        cropName: input.cropName,
        category: input.category,
        description: input.description,
        estimatedAmountInr: Number(input.estimatedAmountInr ?? 0),
        actualAmountInr: Number(input.actualAmountInr),
        date: input.date,
        createdByUserId: userUid,
      })
      .returning();

    return {
      id: inserted.id,
      farmId: inserted.farmId,
      fieldId: inserted.fieldId,
      cropName: inserted.cropName,
      category: inserted.category as ExpenseRecord['category'],
      description: inserted.description,
      estimatedAmountInr: Number(inserted.estimatedAmountInr),
      actualAmountInr: Number(inserted.actualAmountInr),
      date: inserted.date,
    };
  }

  public async updateExpense(
    userUid: string,
    expenseId: string,
    patch: Partial<Omit<ExpenseRecord, 'id' | 'farmId'>>
  ): Promise<ExpenseRecord> {
    const [existing] = await db
      .select()
      .from(schema.expenses)
      .where(eq(schema.expenses.id, expenseId))
      .limit(1);

    if (!existing) {
      throw new Error('NOT_FOUND: Expense not found.');
    }

    await this.assertFarmRole(userUid, existing.farmId, ['owner', 'manager']);

    const [updated] = await db
      .update(schema.expenses)
      .set({
        fieldId: patch.fieldId ?? existing.fieldId,
        cropName: patch.cropName ?? existing.cropName,
        category: patch.category ?? existing.category,
        description: patch.description ?? existing.description,
        estimatedAmountInr:
          patch.estimatedAmountInr !== undefined
            ? Number(patch.estimatedAmountInr)
            : existing.estimatedAmountInr,
        actualAmountInr:
          patch.actualAmountInr !== undefined
            ? Number(patch.actualAmountInr)
            : existing.actualAmountInr,
        date: patch.date ?? existing.date,
        updatedAt: new Date(),
      })
      .where(eq(schema.expenses.id, expenseId))
      .returning();

    return {
      id: updated.id,
      farmId: updated.farmId,
      fieldId: updated.fieldId,
      cropName: updated.cropName,
      category: updated.category as ExpenseRecord['category'],
      description: updated.description,
      estimatedAmountInr: Number(updated.estimatedAmountInr),
      actualAmountInr: Number(updated.actualAmountInr),
      date: updated.date,
    };
  }

  public async deleteExpense(userUid: string, expenseId: string): Promise<boolean> {
    const [existing] = await db
      .select()
      .from(schema.expenses)
      .where(eq(schema.expenses.id, expenseId))
      .limit(1);

    if (!existing) {
      throw new Error('NOT_FOUND: Expense not found.');
    }

    await this.assertFarmRole(userUid, existing.farmId, ['owner', 'manager']);
    await db.delete(schema.expenses).where(eq(schema.expenses.id, expenseId));
    return true;
  }

  public async listIncomes(userUid: string, farmId: string): Promise<IncomeRecord[]> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.incomes)
      .where(eq(schema.incomes.farmId, farmId))
      .orderBy(desc(schema.incomes.createdAt));

    return rows.map((r) => ({
      id: r.id,
      farmId: r.farmId,
      cropName: r.cropName,
      buyerOrMandi: r.buyerOrMandi,
      quantityQuintals: Number(r.quantityQuintals),
      pricePerQuintalInr: Number(r.pricePerQuintalInr),
      totalAmountInr: Number(r.totalAmountInr),
      date: r.date,
      status: r.status as IncomeRecord['status'],
    }));
  }

  public async createIncome(
    userUid: string,
    farmId: string,
    input: Omit<IncomeRecord, 'id' | 'farmId'>
  ): Promise<IncomeRecord> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager']);
    const id = `inc-${crypto.randomUUID()}`;

    const [inserted] = await db
      .insert(schema.incomes)
      .values({
        id,
        farmId,
        cropName: input.cropName,
        buyerOrMandi: input.buyerOrMandi,
        quantityQuintals: Number(input.quantityQuintals),
        pricePerQuintalInr: Number(input.pricePerQuintalInr),
        totalAmountInr: Number(input.totalAmountInr),
        date: input.date,
        status: input.status || 'Recorded Sale',
        createdByUserId: userUid,
      })
      .returning();

    return {
      id: inserted.id,
      farmId: inserted.farmId,
      cropName: inserted.cropName,
      buyerOrMandi: inserted.buyerOrMandi,
      quantityQuintals: Number(inserted.quantityQuintals),
      pricePerQuintalInr: Number(inserted.pricePerQuintalInr),
      totalAmountInr: Number(inserted.totalAmountInr),
      date: inserted.date,
      status: inserted.status as IncomeRecord['status'],
    };
  }

  public async getFinanceSummary(userUid: string, farmId: string) {
    const farm = await this.getFarmById(userUid, farmId);
    const farmExpenses = await this.listExpenses(userUid, farmId);
    const farmIncomes = await this.listIncomes(userUid, farmId);
    return calculateFinancialSummary(farmExpenses, farmIncomes, farm.cultivatedAreaAcres);
  }

  // ===========================================================================
  // CROP HEALTH & WEATHER OBSERVATIONS (CLOUD SQL)
  // ===========================================================================

  public async listCropHealthReports(
    userUid: string,
    farmId: string
  ): Promise<CropHealthReportRecord[]> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.cropHealthReports)
      .where(eq(schema.cropHealthReports.farmId, farmId))
      .orderBy(desc(schema.cropHealthReports.createdAt));

    return rows.map((r) => {
      let steps: string[] = [];
      try {
        steps = JSON.parse(r.recommendedNextStepsJson);
      } catch {
        steps = [];
      }
      return {
        id: r.id,
        farmId: r.farmId,
        fieldId: r.fieldId || undefined,
        reportedByUserId: r.reportedByUserId,
        specimenName: r.specimenName,
        fieldLabel: r.fieldLabel,
        cropLabel: r.cropLabel,
        imageStoragePath: r.imageStoragePath || undefined,
        possibleProblem: r.possibleProblem,
        visibleSymptoms: r.visibleSymptoms,
        possibleCauses: r.possibleCauses,
        recommendedNextSteps: steps,
        confidenceOrUncertainty: r.confidenceOrUncertainty,
        whenExpertVerificationNeeded: r.whenExpertVerificationNeeded,
        createdAt: r.createdAt.toISOString(),
      };
    });
  }

  public async createCropHealthReport(
    userUid: string,
    farmId: string,
    input: Omit<CropHealthReportRecord, 'id' | 'farmId' | 'reportedByUserId' | 'createdAt'>
  ): Promise<CropHealthReportRecord> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator']);
    const id = `chr-${crypto.randomUUID()}`;

    const [inserted] = await db
      .insert(schema.cropHealthReports)
      .values({
        id,
        farmId,
        fieldId: input.fieldId || null,
        reportedByUserId: userUid,
        specimenName: input.specimenName,
        fieldLabel: input.fieldLabel,
        cropLabel: input.cropLabel,
        imageStoragePath: input.imageStoragePath || null,
        possibleProblem: input.possibleProblem,
        visibleSymptoms: input.visibleSymptoms,
        possibleCauses: input.possibleCauses,
        recommendedNextStepsJson: JSON.stringify(input.recommendedNextSteps || []),
        confidenceOrUncertainty: input.confidenceOrUncertainty,
        whenExpertVerificationNeeded: input.whenExpertVerificationNeeded,
      })
      .returning();

    return {
      id: inserted.id,
      farmId: inserted.farmId,
      fieldId: inserted.fieldId || undefined,
      reportedByUserId: inserted.reportedByUserId,
      specimenName: inserted.specimenName,
      fieldLabel: inserted.fieldLabel,
      cropLabel: inserted.cropLabel,
      imageStoragePath: inserted.imageStoragePath || undefined,
      possibleProblem: inserted.possibleProblem,
      visibleSymptoms: inserted.visibleSymptoms,
      possibleCauses: inserted.possibleCauses,
      recommendedNextSteps: input.recommendedNextSteps || [],
      confidenceOrUncertainty: inserted.confidenceOrUncertainty,
      whenExpertVerificationNeeded: inserted.whenExpertVerificationNeeded,
      createdAt: inserted.createdAt.toISOString(),
    };
  }

  public async getWeatherObservations(
    userUid: string,
    farmId: string
  ): Promise<WeatherObservationRecord[]> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.weatherObservations)
      .where(eq(schema.weatherObservations.farmId, farmId))
      .orderBy(desc(schema.weatherObservations.observedAt));

    return rows.map((r) => ({
      id: r.id,
      farmId: r.farmId,
      district: r.district,
      temperatureC: Number(r.temperatureC),
      humidityPct: Number(r.humidityPct),
      rainfallMm: Number(r.rainfallMm),
      rainProbabilityPct: Number(r.rainProbabilityPct),
      windSpeedKmh: Number(r.windSpeedKmh),
      conditionLabel: r.conditionLabel,
      advisoryText: r.advisoryText,
      observedAt: r.observedAt.toISOString(),
    }));
  }

  // ===========================================================================
  // AI CONVERSATIONS, MESSAGES & RECOMMENDATIONS (CLOUD SQL)
  // ===========================================================================

  public async listAiConversations(
    userUid: string,
    farmId: string
  ): Promise<AiConversationRecord[]> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.aiConversations)
      .where(eq(schema.aiConversations.farmId, farmId))
      .orderBy(desc(schema.aiConversations.updatedAt));

    return rows.map((r) => ({
      id: r.id,
      farmId: r.farmId,
      fieldId: r.fieldId || undefined,
      userId: r.userId,
      title: r.title,
      language: (r.language as 'en' | 'kn' | 'hi') || 'en',
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  public async appendAiExchange(
    userUid: string,
    params: {
      farmId: string;
      fieldId?: string;
      conversationId?: string;
      userPrompt: string;
      assistantReply: string;
      language: 'en' | 'kn' | 'hi';
      citations: string[];
      safetyDisclaimer: string;
      isSimulatedDemo: boolean;
    }
  ) {
    await this.assertFarmRole(userUid, params.farmId, ['owner', 'manager', 'operator', 'viewer']);
    let convId = params.conversationId;

    if (convId) {
      const existing = await db
        .select({ id: schema.aiConversations.id })
        .from(schema.aiConversations)
        .where(eq(schema.aiConversations.id, convId))
        .limit(1);
      if (existing.length === 0) {
        convId = undefined;
      }
    }

    if (!convId) {
      convId = `conv-${crypto.randomUUID()}`;
      await db.insert(schema.aiConversations).values({
        id: convId,
        farmId: params.farmId,
        fieldId: params.fieldId || null,
        userId: userUid,
        title: params.userPrompt.slice(0, 60),
        language: params.language,
      });
    } else {
      await db
        .update(schema.aiConversations)
        .set({ updatedAt: new Date() })
        .where(eq(schema.aiConversations.id, convId));
    }

    const userMsgId = `msg-${crypto.randomUUID()}`;
    const assistantMsgId = `msg-${crypto.randomUUID()}`;
    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    await db.insert(schema.aiMessages).values([
      {
        id: userMsgId,
        conversationId: convId,
        farmId: params.farmId,
        userId: userUid,
        role: 'user',
        content: params.userPrompt,
        language: params.language,
        citationsJson: '[]',
        isSimulatedDemo: params.isSimulatedDemo,
      },
      {
        id: assistantMsgId,
        conversationId: convId,
        farmId: params.farmId,
        userId: userUid,
        role: 'assistant',
        content: params.assistantReply,
        language: params.language,
        citationsJson: JSON.stringify(params.citations),
        safetyDisclaimer: params.safetyDisclaimer,
        isSimulatedDemo: params.isSimulatedDemo,
      },
    ]);

    const userMsg: ChatMessage & { conversationId: string; farmId: string; userId: string } = {
      id: userMsgId,
      conversationId: convId,
      farmId: params.farmId,
      userId: userUid,
      role: 'user',
      content: params.userPrompt,
      timestamp: timeLabel,
      language: params.language,
    };

    const assistantMsg: ChatMessage & { conversationId: string; farmId: string; userId: string } = {
      id: assistantMsgId,
      conversationId: convId,
      farmId: params.farmId,
      userId: userUid,
      role: 'assistant',
      content: params.assistantReply,
      timestamp: timeLabel,
      language: params.language,
      citations: params.citations,
      safetyDisclaimer: params.safetyDisclaimer,
      isSimulatedDemo: params.isSimulatedDemo,
    };

    return {
      conversationId: convId,
      userMessage: userMsg,
      assistantMessage: assistantMsg,
    };
  }

  public async getAiRecommendations(userUid: string, farmId: string) {
    const farm = await this.getFarmById(userUid, farmId);
    const farmFields = await this.listFieldsByFarm(userUid, farmId);
    const farmDevices = await this.listDevicesByFarm(userUid, farmId);
    return buildTodaysFarmSuggestions({
      farm,
      fields: farmFields,
      devices: farmDevices,
    });
  }

  // ===========================================================================
  // NOTIFICATIONS & ACTIVITY LOGS (CLOUD SQL)
  // ===========================================================================

  public async listNotifications(userUid: string, farmId?: string): Promise<FarmNotification[]> {
    if (farmId) {
      await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
      const rows = await db
        .select()
        .from(schema.notifications)
        .where(eq(schema.notifications.farmId, farmId))
        .orderBy(desc(schema.notifications.createdAt));

      return rows.map((r) => ({
        id: r.id,
        farmId: r.farmId,
        title: r.title,
        message: r.message,
        category: r.category as FarmNotification['category'],
        severity: r.severity as FarmNotification['severity'],
        timestamp: r.timestamp,
        read: Boolean(r.read),
        linkedModule: r.linkedModule as FarmNotification['linkedModule'],
        linkedRecordId: r.linkedRecordId || undefined,
      }));
    }

    const accessibleFarms = await this.listFarmsForUser(userUid);
    const farmIds = accessibleFarms.map((f) => f.id);
    if (farmIds.length === 0) {
      return [];
    }

    const rows = await db
      .select()
      .from(schema.notifications)
      .where(inArray(schema.notifications.farmId, farmIds))
      .orderBy(desc(schema.notifications.createdAt));

    return rows.map((r) => ({
      id: r.id,
      farmId: r.farmId,
      title: r.title,
      message: r.message,
      category: r.category as FarmNotification['category'],
      severity: r.severity as FarmNotification['severity'],
      timestamp: r.timestamp,
      read: Boolean(r.read),
      linkedModule: r.linkedModule as FarmNotification['linkedModule'],
      linkedRecordId: r.linkedRecordId || undefined,
    }));
  }

  public async createNotification(params: {
    farmId: string;
    userId?: string;
    title: string;
    message: string;
    category: FarmNotification['category'];
    severity: FarmNotification['severity'];
    linkedModule: FarmNotification['linkedModule'];
    linkedRecordId?: string;
  }): Promise<FarmNotification> {
    const id = `notif-${crypto.randomUUID()}`;
    const [inserted] = await db
      .insert(schema.notifications)
      .values({
        id,
        farmId: params.farmId,
        userId: params.userId || null,
        title: params.title,
        message: params.message,
        category: params.category,
        severity: params.severity,
        timestamp: 'Just now',
        read: false,
        linkedModule: params.linkedModule,
        linkedRecordId: params.linkedRecordId || null,
      })
      .returning();

    return {
      id: inserted.id,
      farmId: inserted.farmId,
      title: inserted.title,
      message: inserted.message,
      category: inserted.category as FarmNotification['category'],
      severity: inserted.severity as FarmNotification['severity'],
      timestamp: inserted.timestamp,
      read: Boolean(inserted.read),
      linkedModule: inserted.linkedModule as FarmNotification['linkedModule'],
      linkedRecordId: inserted.linkedRecordId || undefined,
    };
  }

  public async markNotificationRead(
    userUid: string,
    notificationId: string
  ): Promise<FarmNotification> {
    const [existing] = await db
      .select()
      .from(schema.notifications)
      .where(eq(schema.notifications.id, notificationId))
      .limit(1);

    if (!existing) {
      throw new Error('NOT_FOUND: Notification not found.');
    }

    await this.assertFarmRole(userUid, existing.farmId, ['owner', 'manager', 'operator', 'viewer']);

    const [updated] = await db
      .update(schema.notifications)
      .set({ read: true })
      .where(eq(schema.notifications.id, notificationId))
      .returning();

    return {
      id: updated.id,
      farmId: updated.farmId,
      title: updated.title,
      message: updated.message,
      category: updated.category as FarmNotification['category'],
      severity: updated.severity as FarmNotification['severity'],
      timestamp: updated.timestamp,
      read: Boolean(updated.read),
      linkedModule: updated.linkedModule as FarmNotification['linkedModule'],
      linkedRecordId: updated.linkedRecordId || undefined,
    };
  }

  public async listActivityLogs(userUid: string, farmId: string): Promise<AuditEvent[]> {
    await this.assertFarmRole(userUid, farmId, ['owner', 'manager', 'operator', 'viewer']);
    const rows = await db
      .select()
      .from(schema.farmActivityLogs)
      .where(eq(schema.farmActivityLogs.farmId, farmId))
      .orderBy(desc(schema.farmActivityLogs.createdAt));

    return rows.map((r) => ({
      id: r.id,
      timestamp: r.timestamp,
      actor: r.actor,
      action: r.action,
      targetResource: r.targetResource,
      validationOutcome: r.validationOutcome as AuditEvent['validationOutcome'],
      executionStatus: r.executionStatus as AuditEvent['executionStatus'],
      commandId: r.commandId,
      details: r.details,
    }));
  }

  public async recordActivityLog(params: {
    farmId: string;
    fieldId?: string;
    actorUserId?: string;
    actor: string;
    action: string;
    targetResource: string;
    validationOutcome: AuditEvent['validationOutcome'];
    executionStatus: AuditEvent['executionStatus'];
    commandId: string;
    details: string;
  }): Promise<AuditEvent> {
    const id = `AUD-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;
    const timestamp = new Date().toISOString();

    await db.insert(schema.farmActivityLogs).values({
      id,
      farmId: params.farmId,
      fieldId: params.fieldId || null,
      actorUserId: params.actorUserId || 'system',
      actor: params.actor,
      action: params.action,
      targetResource: params.targetResource,
      validationOutcome: params.validationOutcome,
      executionStatus: params.executionStatus,
      commandId: params.commandId,
      details: params.details,
      timestamp,
    });

    return {
      id,
      timestamp,
      actor: params.actor,
      action: params.action,
      targetResource: params.targetResource,
      validationOutcome: params.validationOutcome,
      executionStatus: params.executionStatus,
      commandId: params.commandId,
      details: params.details,
    };
  }

  // ===========================================================================
  // PRIVATE STORAGE BUCKETS (CLOUD SQL)
  // ===========================================================================

  public async uploadStorageFile(
    userUid: string,
    input: {
      bucketId: StorageFileRecord['bucketId'];
      farmId?: string;
      originalFilename: string;
      mimeType: string;
      sizeBytes: number;
      contentBase64?: string;
    }
  ): Promise<StorageFileRecord> {
    const allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
      'text/csv',
      'application/json',
    ];
    if (!allowedMimeTypes.includes(input.mimeType)) {
      throw new Error(`VALIDATION_ERROR: Unsupported file MIME type "${input.mimeType}".`);
    }
    if (input.sizeBytes <= 0 || input.sizeBytes > 10 * 1024 * 1024) {
      throw new Error('VALIDATION_ERROR: File size must be between 1 byte and 10 MB.');
    }

    if (input.farmId) {
      await this.assertFarmRole(userUid, input.farmId, ['owner', 'manager', 'operator']);
    }

    const id = `file-${crypto.randomUUID()}`;
    const safeFilename = input.originalFilename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectPath = `${input.bucketId}/${input.farmId || userUid}/${id}_${safeFilename}`;

    const [inserted] = await db
      .insert(schema.storageFiles)
      .values({
        id,
        bucketId: input.bucketId,
        farmId: input.farmId || null,
        ownerUserId: userUid,
        objectPath,
        mimeType: input.mimeType,
        sizeBytes: Number(input.sizeBytes),
        originalFilename: safeFilename,
        contentBase64: input.contentBase64 || null,
      })
      .returning();

    return {
      id: inserted.id,
      bucketId: inserted.bucketId as StorageFileRecord['bucketId'],
      farmId: inserted.farmId || undefined,
      ownerUserId: inserted.ownerUserId,
      objectPath: inserted.objectPath,
      mimeType: inserted.mimeType,
      sizeBytes: Number(inserted.sizeBytes),
      originalFilename: inserted.originalFilename,
      contentBase64: inserted.contentBase64 || undefined,
      createdAt: inserted.createdAt.toISOString(),
    };
  }

  public async getStorageFile(userUid: string, fileId: string): Promise<StorageFileRecord> {
    const [file] = await db
      .select()
      .from(schema.storageFiles)
      .where(eq(schema.storageFiles.id, fileId))
      .limit(1);

    if (!file) {
      throw new Error('NOT_FOUND: Storage object not found.');
    }

    if (file.farmId) {
      await this.assertFarmRole(userUid, file.farmId, ['owner', 'manager', 'operator', 'viewer']);
    } else if (file.ownerUserId !== userUid) {
      throw new Error('FORBIDDEN: You do not have permission to access this file.');
    }

    return {
      id: file.id,
      bucketId: file.bucketId as StorageFileRecord['bucketId'],
      farmId: file.farmId || undefined,
      ownerUserId: file.ownerUserId,
      objectPath: file.objectPath,
      mimeType: file.mimeType,
      sizeBytes: Number(file.sizeBytes),
      originalFilename: file.originalFilename,
      contentBase64: file.contentBase64 || undefined,
      createdAt: file.createdAt.toISOString(),
    };
  }
}

export const agriRepository = new AgriRepository();
export { DEFAULT_DEMO_USER_UID, DEFAULT_DEMO_EMAIL };
