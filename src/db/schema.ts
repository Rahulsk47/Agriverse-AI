import { relations } from 'drizzle-orm';
import {
  pgTable,
  serial,
  text,
  timestamp,
  doublePrecision,
  integer,
  boolean,
  index,
} from 'drizzle-orm/pg-core';

// 1. Firebase / Auth Users table (Mandatory Cloud SQL Auth linkage)
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_users_uid').on(table.uid), index('idx_users_email').on(table.email)]
);

// 2. Profiles table
export const profiles = pgTable(
  'profiles',
  {
    id: text('id').primaryKey(), // Matches user uid or UUID
    userUid: text('user_uid')
      .notNull()
      .unique(),
    email: text('email').notNull(),
    fullName: text('full_name').notNull(),
    phone: text('phone').default('').notNull(),
    roleTitle: text('role_title').default('Farm Owner').notNull(),
    preferredLanguage: text('preferred_language').default('en').notNull(),
    experienceMode: text('experience_mode').default('farmer').notNull(),
    district: text('district').default('Bengaluru Rural').notNull(),
    state: text('state').default('Karnataka').notNull(),
    avatarUrl: text('avatar_url'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_profiles_user_uid').on(table.userUid)]
);

// 3. Farms table
export const farms = pgTable(
  'farms',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id').notNull(),
    name: text('name').notNull(),
    location: text('location').notNull(),
    district: text('district').notNull(),
    state: text('state').notNull(),
    totalAreaAcres: doublePrecision('total_area_acres').notNull(),
    cultivatedAreaAcres: doublePrecision('cultivated_area_acres').notNull(),
    soilType: text('soil_type').notNull(),
    waterSource: text('water_source').notNull(),
    reservoirLevelPct: doublePrecision('reservoir_level_pct').default(80).notNull(),
    emergencyStopActive: boolean('emergency_stop_active').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_farms_owner_id').on(table.ownerId)]
);

// 4. Farm Memberships table (RBAC: owner, manager, operator, viewer)
export const farmMemberships = pgTable(
  'farm_memberships',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    userId: text('user_id').notNull(),
    role: text('role').notNull(), // 'owner' | 'manager' | 'operator' | 'viewer'
    canControlEquipment: boolean('can_control_equipment').default(false).notNull(),
    canManageFinance: boolean('can_manage_finance').default(false).notNull(),
    canManageMembers: boolean('can_manage_members').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_farm_memberships_farm_user').on(table.farmId, table.userId),
    index('idx_farm_memberships_user_id').on(table.userId),
  ]
);

// 5. Fields table
export const fields = pgTable(
  'fields',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    zoneCode: text('zone_code').notNull(),
    sizeAcres: doublePrecision('size_acres').notNull(),
    cropType: text('crop_type').notNull(),
    variety: text('variety').notNull(),
    plantingDate: text('planting_date').notNull(),
    growthStage: text('growth_stage').notNull(),
    irrigationMethod: text('irrigation_method').notNull(),
    soilMoistureVwcPct: doublePrecision('soil_moisture_vwc_pct').notNull(),
    moistureThresholdLowPct: doublePrecision('moisture_threshold_low_pct').notNull(),
    moistureThresholdHighPct: doublePrecision('moisture_threshold_high_pct').notNull(),
    ambientTempC: doublePrecision('ambient_temp_c').notNull(),
    humidityPct: doublePrecision('humidity_pct').notNull(),
    nitrogenIndex: integer('nitrogen_index').default(75).notNull(),
    ndviScore: doublePrecision('ndvi_score').default(0.75).notNull(),
    pumpActive: boolean('pump_active').default(false).notNull(),
    irrigationMode: text('irrigation_mode').default('auto').notNull(),
    pumpRuntimeTodayMin: integer('pump_runtime_today_min').default(0).notNull(),
    maxSafeRuntimeMin: integer('max_safe_runtime_min').default(180).notNull(),
    coordinates3DJson: text('coordinates_3d_json').default('[0,0,0]').notNull(),
    lastUpdated: text('last_updated').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_fields_farm_id').on(table.farmId)]
);

// 6. Crops catalog table
export const crops = pgTable(
  'crops',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id').references(() => fields.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    variety: text('variety').notNull(),
    scientificName: text('scientific_name').default('').notNull(),
    idealMoistureMinPct: doublePrecision('ideal_moisture_min_pct').default(25).notNull(),
    idealMoistureMaxPct: doublePrecision('ideal_moisture_max_pct').default(55).notNull(),
    seasonDurationDays: integer('season_duration_days').default(110).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_crops_farm_id').on(table.farmId)]
);

// 7. Crop Cycles table
export const cropCycles = pgTable(
  'crop_cycles',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id')
      .references(() => fields.id, { onDelete: 'cascade' })
      .notNull(),
    cropId: text('crop_id').references(() => crops.id, { onDelete: 'set null' }),
    cropName: text('crop_name').notNull(),
    variety: text('variety').notNull(),
    seasonName: text('season_name').default('Kharif / Rabi').notNull(),
    plantingDate: text('planting_date').notNull(),
    expectedHarvestDate: text('expected_harvest_date').notNull(),
    actualHarvestDate: text('actual_harvest_date'),
    growthStage: text('growth_stage').notNull(),
    status: text('status').default('active').notNull(), // 'active' | 'harvested' | 'planned'
    expectedYieldQuintals: doublePrecision('expected_yield_quintals').default(0).notNull(),
    actualYieldQuintals: doublePrecision('actual_yield_quintals'),
    notes: text('notes').default('').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_crop_cycles_farm_id').on(table.farmId),
    index('idx_crop_cycles_field_id').on(table.fieldId),
  ]
);

// 8. Devices table
export const devices = pgTable(
  'devices',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id')
      .references(() => fields.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    type: text('type').notNull(), // 'soil-sensor' | 'pump-controller' | 'weather-station' | 'water-level' | 'autonomous-drone' | 'electric-tractor'
    status: text('status').default('online').notNull(), // 'online' | 'offline' | 'stale' | 'fault'
    batteryPct: integer('battery_pct').default(100).notNull(),
    signalRssiDbm: integer('signal_rssi_dbm').default(-62).notNull(),
    firmwareVersion: text('firmware_version').default('v3.2.0-tls').notNull(),
    lastSeen: text('last_seen').notNull(),
    lastMeasurement: text('last_measurement').notNull(),
    mqttTopic: text('mqtt_topic').notNull(),
    isSimulated: boolean('is_simulated').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_devices_farm_id').on(table.farmId),
    index('idx_devices_field_id').on(table.fieldId),
  ]
);

// 9. Sensor Readings table
export const sensorReadings = pgTable(
  'sensor_readings',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id')
      .references(() => fields.id, { onDelete: 'cascade' })
      .notNull(),
    deviceId: text('device_id').references(() => devices.id, { onDelete: 'set null' }),
    timestampLabel: text('timestamp_label').notNull(),
    soilMoistureVwcPct: doublePrecision('soil_moisture_vwc_pct').notNull(),
    temperatureC: doublePrecision('temperature_c').notNull(),
    humidityPct: doublePrecision('humidity_pct').notNull(),
    waterLevelPct: doublePrecision('water_level_pct').notNull(),
    nitrogenIndex: integer('nitrogen_index').default(75).notNull(),
    recordedAt: timestamp('recorded_at').defaultNow().notNull(),
    source: text('source').default('simulated').notNull(), // 'mqtt-device' | 'simulated' | 'manual'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_sensor_readings_field_recorded').on(table.fieldId, table.recordedAt),
    index('idx_sensor_readings_farm_id').on(table.farmId),
  ]
);

// 10. Device Events table
export const deviceEvents = pgTable(
  'device_events',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id').references(() => fields.id, { onDelete: 'cascade' }),
    deviceId: text('device_id')
      .references(() => devices.id, { onDelete: 'cascade' })
      .notNull(),
    eventType: text('event_type').notNull(), // 'heartbeat' | 'status_change' | 'fault' | 'telemetry'
    previousStatus: text('previous_status'),
    newStatus: text('new_status').notNull(),
    details: text('details').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_device_events_device_id').on(table.deviceId)]
);

// 11. Irrigation Zones table
export const irrigationZones = pgTable(
  'irrigation_zones',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id')
      .references(() => fields.id, { onDelete: 'cascade' })
      .notNull(),
    zoneCode: text('zone_code').notNull(),
    valveDeviceId: text('valve_device_id').references(() => devices.id, { onDelete: 'set null' }),
    irrigationMethod: text('irrigation_method').notNull(),
    flowRateLpm: doublePrecision('flow_rate_lpm').default(45.0).notNull(),
    pressureBar: doublePrecision('pressure_bar').default(2.1).notNull(),
    valveOpen: boolean('valve_open').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_irrigation_zones_farm_id').on(table.farmId)]
);

// 12. Irrigation Schedules table
export const irrigationSchedules = pgTable(
  'irrigation_schedules',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id')
      .references(() => fields.id, { onDelete: 'cascade' })
      .notNull(),
    fieldName: text('field_name').notNull(),
    startTime: text('start_time').notNull(),
    durationMinutes: integer('duration_minutes').notNull(),
    daysOfWeekJson: text('days_of_week_json').notNull(),
    mode: text('mode').default('auto').notNull(),
    moistureTriggerBelowPct: doublePrecision('moisture_trigger_below_pct').notNull(),
    enabled: boolean('enabled').default(true).notNull(),
    lastRunStatus: text('last_run_status').default('pending').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_irrigation_schedules_farm_id').on(table.farmId),
    index('idx_irrigation_schedules_field_id').on(table.fieldId),
  ]
);

// 13. Irrigation Runs table
export const irrigationRuns = pgTable(
  'irrigation_runs',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id')
      .references(() => fields.id, { onDelete: 'cascade' })
      .notNull(),
    scheduleId: text('schedule_id').references(() => irrigationSchedules.id, {
      onDelete: 'set null',
    }),
    commandCode: text('command_code').notNull(),
    triggeredByUserId: text('triggered_by_user_id').notNull(),
    triggerSource: text('trigger_source').default('manual').notNull(), // 'manual' | 'schedule' | 'emergency-stop'
    action: text('action').notNull(), // 'START_PUMP' | 'STOP_PUMP'
    requestedDurationMin: integer('requested_duration_min').notNull(),
    actualDurationMin: integer('actual_duration_min').default(0).notNull(),
    estimatedWaterLiters: doublePrecision('estimated_water_liters').default(0).notNull(),
    status: text('status').notNull(), // 'running' | 'completed' | 'stopped' | 'blocked-safety' | 'failed'
    startedAt: timestamp('started_at').defaultNow().notNull(),
    endedAt: timestamp('ended_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_irrigation_runs_farm_id').on(table.farmId),
    index('idx_irrigation_runs_field_id').on(table.fieldId),
  ]
);

// 14. Device Commands table
export const deviceCommands = pgTable(
  'device_commands',
  {
    id: text('id').primaryKey(),
    commandCode: text('command_code').notNull().unique(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id')
      .references(() => fields.id, { onDelete: 'cascade' })
      .notNull(),
    deviceId: text('device_id').references(() => devices.id, { onDelete: 'set null' }),
    issuedByUserId: text('issued_by_user_id').notNull(),
    actorLabel: text('actor_label').notNull(),
    action: text('action').notNull(),
    durationMinutes: integer('duration_minutes').default(30).notNull(),
    transportMode: text('transport_mode').default('simulator').notNull(), // 'mqtt-tls' | 'simulator'
    validationOutcome: text('validation_outcome').notNull(), // 'passed' | 'blocked-safety' | 'warning'
    executionStatus: text('execution_status').notNull(), // 'simulated-ack' | 'executed' | 'rejected' | 'failed' | 'waiting-for-device'
    ackStatus: text('ack_status').default('acknowledged').notNull(), // 'pending' | 'acknowledged' | 'timeout' | 'rejected'
    reason: text('reason').notNull(),
    payloadJson: text('payload_json').default('{}').notNull(),
    issuedAt: timestamp('issued_at').defaultNow().notNull(),
    acknowledgedAt: timestamp('acknowledged_at'),
    completedAt: timestamp('completed_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_device_commands_farm_id').on(table.farmId),
    index('idx_device_commands_field_id').on(table.fieldId),
  ]
);

// 15. Equipment Safety Events table
export const equipmentSafetyEvents = pgTable(
  'equipment_safety_events',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id').references(() => fields.id, { onDelete: 'cascade' }),
    deviceId: text('device_id').references(() => devices.id, { onDelete: 'set null' }),
    commandCode: text('command_code').notNull(),
    eventType: text('event_type').notNull(), // 'emergency-stop' | 'low-reservoir' | 'device-offline' | 'max-runtime-exceeded' | 'invalid-telemetry'
    severity: text('severity').default('critical').notNull(),
    blockedReason: text('blocked_reason').notNull(),
    reservoirLevelPct: doublePrecision('reservoir_level_pct').notNull(),
    soilMoistureVwcPct: doublePrecision('soil_moisture_vwc_pct').notNull(),
    emergencyStopActive: boolean('emergency_stop_active').notNull(),
    resolved: boolean('resolved').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_safety_events_farm_id').on(table.farmId)]
);

// 16. Expenses table
export const expenses = pgTable(
  'expenses',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id').notNull(),
    cropName: text('crop_name').notNull(),
    category: text('category').notNull(),
    description: text('description').notNull(),
    estimatedAmountInr: doublePrecision('estimated_amount_inr').default(0).notNull(),
    actualAmountInr: doublePrecision('actual_amount_inr').notNull(),
    date: text('date').notNull(),
    createdByUserId: text('created_by_user_id').default('system').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_expenses_farm_id').on(table.farmId)]
);

// 17. Incomes table
export const incomes = pgTable(
  'incomes',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    cropName: text('crop_name').notNull(),
    buyerOrMandi: text('buyer_or_mandi').notNull(),
    quantityQuintals: doublePrecision('quantity_quintals').notNull(),
    pricePerQuintalInr: doublePrecision('price_per_quintal_inr').notNull(),
    totalAmountInr: doublePrecision('total_amount_inr').notNull(),
    date: text('date').notNull(),
    status: text('status').default('Recorded Sale').notNull(),
    createdByUserId: text('created_by_user_id').default('system').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_incomes_farm_id').on(table.farmId)]
);

// 18. Crop Health Reports table
export const cropHealthReports = pgTable(
  'crop_health_reports',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id').references(() => fields.id, { onDelete: 'set null' }),
    reportedByUserId: text('reported_by_user_id').notNull(),
    specimenName: text('specimen_name').notNull(),
    fieldLabel: text('field_label').notNull(),
    cropLabel: text('crop_label').notNull(),
    imageStoragePath: text('image_storage_path'),
    possibleProblem: text('possible_problem').notNull(),
    visibleSymptoms: text('visible_symptoms').notNull(),
    possibleCauses: text('possible_causes').notNull(),
    recommendedNextStepsJson: text('recommended_next_steps_json').notNull(),
    confidenceOrUncertainty: text('confidence_or_uncertainty').notNull(),
    whenExpertVerificationNeeded: text('when_expert_verification_needed').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_crop_health_farm_id').on(table.farmId)]
);

// 19. Weather Observations table
export const weatherObservations = pgTable(
  'weather_observations',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    district: text('district').notNull(),
    temperatureC: doublePrecision('temperature_c').notNull(),
    humidityPct: doublePrecision('humidity_pct').notNull(),
    rainfallMm: doublePrecision('rainfall_mm').default(0).notNull(),
    rainProbabilityPct: integer('rain_probability_pct').default(40).notNull(),
    windSpeedKmh: doublePrecision('wind_speed_kmh').default(14).notNull(),
    conditionLabel: text('condition_label').notNull(),
    advisoryText: text('advisory_text').notNull(),
    observedAt: timestamp('observed_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_weather_observations_farm_id').on(table.farmId)]
);

// 20. AI Conversations table
export const aiConversations = pgTable(
  'ai_conversations',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id').references(() => fields.id, { onDelete: 'set null' }),
    userId: text('user_id').notNull(),
    title: text('title').notNull(),
    language: text('language').default('en').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_ai_conversations_farm_user').on(table.farmId, table.userId)]
);

// 21. AI Messages table
export const aiMessages = pgTable(
  'ai_messages',
  {
    id: text('id').primaryKey(),
    conversationId: text('conversation_id')
      .references(() => aiConversations.id, { onDelete: 'cascade' })
      .notNull(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    userId: text('user_id').notNull(),
    role: text('role').notNull(), // 'user' | 'assistant'
    content: text('content').notNull(),
    language: text('language').default('en').notNull(),
    citationsJson: text('citations_json').default('[]').notNull(),
    safetyDisclaimer: text('safety_disclaimer'),
    isSimulatedDemo: boolean('is_simulated_demo').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_ai_messages_conversation_id').on(table.conversationId)]
);

// 22. AI Recommendations table
export const aiRecommendations = pgTable(
  'ai_recommendations',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id').references(() => fields.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    sourceKind: text('source_kind').notNull(), // 'verified-observation' | 'ai-suggestion'
    whatDetected: text('what_detected').notNull(),
    whyItMatters: text('why_it_matters').notNull(),
    whatFarmerShouldDo: text('what_farmer_should_do').notNull(),
    supportingData: text('supporting_data').notNull(),
    confidenceLabel: text('confidence_label').notNull(),
    actionLabel: text('action_label').notNull(),
    targetView: text('target_view').notNull(),
    status: text('status').default('active').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_ai_recommendations_farm_id').on(table.farmId)]
);

// 23. Notifications table
export const notifications = pgTable(
  'notifications',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    userId: text('user_id'),
    title: text('title').notNull(),
    message: text('message').notNull(),
    category: text('category').notNull(),
    severity: text('severity').notNull(),
    timestamp: text('timestamp').notNull(),
    read: boolean('read').default(false).notNull(),
    linkedModule: text('linked_module').notNull(),
    linkedRecordId: text('linked_record_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_notifications_farm_id').on(table.farmId)]
);

// 24. Farm Activity Logs (Audit Log) table
export const farmActivityLogs = pgTable(
  'farm_activity_logs',
  {
    id: text('id').primaryKey(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id'),
    actorUserId: text('actor_user_id').default('system').notNull(),
    actor: text('actor').notNull(),
    action: text('action').notNull(),
    targetResource: text('target_resource').notNull(),
    validationOutcome: text('validation_outcome').notNull(),
    executionStatus: text('execution_status').notNull(),
    commandId: text('command_id').notNull(),
    details: text('details').notNull(),
    timestamp: text('timestamp').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_farm_activity_logs_farm_id').on(table.farmId)]
);

// 25. Command Acknowledgements table (IoT / Simulator Ack Tracking)
export const commandAcknowledgements = pgTable(
  'command_acknowledgements',
  {
    id: text('id').primaryKey(),
    commandId: text('command_id')
      .references(() => deviceCommands.id, { onDelete: 'cascade' })
      .notNull(),
    commandCode: text('command_code').notNull(),
    farmId: text('farm_id')
      .references(() => farms.id, { onDelete: 'cascade' })
      .notNull(),
    fieldId: text('field_id')
      .references(() => fields.id, { onDelete: 'cascade' })
      .notNull(),
    deviceId: text('device_id').references(() => devices.id, { onDelete: 'set null' }),
    ackStatus: text('ack_status').notNull(), // 'acknowledged' | 'timeout' | 'rejected'
    details: text('details').default('').notNull(),
    transportMode: text('transport_mode').default('simulator').notNull(),
    acknowledgedByUserId: text('acknowledged_by_user_id').default('system').notNull(),
    acknowledgedAt: timestamp('acknowledged_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_cmd_acks_command_id').on(table.commandId),
    index('idx_cmd_acks_farm_id').on(table.farmId),
  ]
);

// 26. Private Storage Files Metadata & Payload table
export const storageFiles = pgTable(
  'storage_files',
  {
    id: text('id').primaryKey(),
    bucketId: text('bucket_id').notNull(), // 'crop-images' | 'farm-documents' | 'generated-reports' | 'user-avatars'
    farmId: text('farm_id').references(() => farms.id, { onDelete: 'cascade' }),
    ownerUserId: text('owner_user_id').notNull(),
    objectPath: text('object_path').notNull().unique(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    originalFilename: text('original_filename').notNull(),
    contentBase64: text('content_base64'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_storage_files_farm_id').on(table.farmId),
    index('idx_storage_files_owner_id').on(table.ownerUserId),
  ]
);

// Relations
export const farmsRelations = relations(farms, ({ many }) => ({
  memberships: many(farmMemberships),
  fields: many(fields),
  devices: many(devices),
  schedules: many(irrigationSchedules),
  expenses: many(expenses),
  incomes: many(incomes),
  notifications: many(notifications),
  activityLogs: many(farmActivityLogs),
}));

export const fieldsRelations = relations(fields, ({ one, many }) => ({
  farm: one(farms, {
    fields: [fields.farmId],
    references: [farms.id],
  }),
  devices: many(devices),
  sensorReadings: many(sensorReadings),
  schedules: many(irrigationSchedules),
}));

