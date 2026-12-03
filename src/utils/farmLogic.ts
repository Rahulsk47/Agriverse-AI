import {
  Farm,
  Field,
  Device,
  FarmScenario,
  ScenarioComparisonResult,
  ExpenseRecord,
  IncomeRecord,
  AuditEvent,
  FarmSuggestionItem,
} from '../types/agriverse';

export interface SafetyValidationResult {
  allowed: boolean;
  validationOutcome: 'passed' | 'blocked-safety' | 'warning';
  reason: string;
  commandId: string;
}

/**
 * Deterministic Safety Interlock Engine for FarmOS Irrigation Actuation.
 * Enforces safety rules:
 * 1. Emergency stop must not be active on the farm.
 * 2. Reservoir water level must be >= 15% when starting a pump.
 * 3. Target field's controller/sensor devices must not be offline or in fault state when starting irrigation.
 * 4. Unknown or NaN soil moisture values are treated as unsafe (not permission to irrigate).
 * 5. Daily runtime must not exceed maxSafeRuntimeMin.
 */
export function validateIrrigationCommand(params: {
  action: 'START_PUMP' | 'STOP_PUMP';
  farm: Farm;
  field: Field;
  fieldDevices: Device[];
  requestedDurationMin?: number;
}): SafetyValidationResult {
  const { action, farm, field, fieldDevices, requestedDurationMin = 30 } = params;
  const commandId = `CMD-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

  // Stopping a pump is always allowed as a fail-safe action
  if (action === 'STOP_PUMP') {
    return {
      allowed: true,
      validationOutcome: 'passed',
      reason: 'Pump stop command validated (fail-safe priority).',
      commandId,
    };
  }

  // Rule 1: Emergency stop check
  if (farm.emergencyStopActive) {
    return {
      allowed: false,
      validationOutcome: 'blocked-safety',
      reason: 'Safety Interlock Blocked: Farm Emergency Stop is currently active. Reset E-Stop before starting pumps.',
      commandId,
    };
  }

  // Rule 2: Reservoir water level check
  if (farm.reservoirLevelPct < 15) {
    return {
      allowed: false,
      validationOutcome: 'blocked-safety',
      reason: `Safety Interlock Blocked: Reservoir level (${farm.reservoirLevelPct}%) is below minimum dry-run protection threshold (15%).`,
      commandId,
    };
  }

  // Rule 3: Device connectivity & fault check
  const offlineOrFaultDevice = fieldDevices.find(
    (d) => d.status === 'offline' || d.status === 'fault'
  );
  if (offlineOrFaultDevice) {
    return {
      allowed: false,
      validationOutcome: 'blocked-safety',
      reason: `Safety Interlock Blocked: Device "${offlineOrFaultDevice.name}" is ${offlineOrFaultDevice.status.toUpperCase()}. Unknown telemetry cannot authorize physical actuation.`,
      commandId,
    };
  }

  // Rule 4: Unknown sensor reading check
  if (
    typeof field.soilMoistureVwcPct !== 'number' ||
    Number.isNaN(field.soilMoistureVwcPct) ||
    field.soilMoistureVwcPct < 0 ||
    field.soilMoistureVwcPct > 100
  ) {
    return {
      allowed: false,
      validationOutcome: 'blocked-safety',
      reason: 'Safety Interlock Blocked: Soil moisture telemetry is invalid or unknown.',
      commandId,
    };
  }

  // Rule 5: Maximum safe runtime limit
  if (field.pumpRuntimeTodayMin + requestedDurationMin > field.maxSafeRuntimeMin) {
    return {
      allowed: false,
      validationOutcome: 'blocked-safety',
      reason: `Safety Interlock Blocked: Requested ${requestedDurationMin} min would exceed daily safe runtime limit (${field.pumpRuntimeTodayMin}/${field.maxSafeRuntimeMin} min).`,
      commandId,
    };
  }

  // Warning if soil moisture is already above high threshold
  if (field.soilMoistureVwcPct >= field.moistureThresholdHighPct) {
    return {
      allowed: true,
      validationOutcome: 'warning',
      reason: `Validated with warning: Soil VWC (${field.soilMoistureVwcPct}%) is already at or above upper threshold (${field.moistureThresholdHighPct}%).`,
      commandId,
    };
  }

  return {
    allowed: true,
    validationOutcome: 'passed',
    reason: `All deterministic safety checks passed (Reservoir ${farm.reservoirLevelPct}%, VWC ${field.soilMoistureVwcPct}%, Runtime within limit).`,
    commandId,
  };
}

/**
 * Validates irrigation schedule creation inputs
 */
export function validateScheduleInput(input: {
  fieldId: string;
  startTime: string;
  durationMinutes: number;
  moistureTriggerBelowPct: number;
  daysOfWeek: string[];
}): { valid: boolean; error?: string } {
  if (!input.fieldId.trim()) {
    return { valid: false, error: 'Please select a target field zone.' };
  }
  if (!/^\d{2}:\d{2}$/.test(input.startTime)) {
    return { valid: false, error: 'Start time must be in valid HH:MM format.' };
  }
  if (
    typeof input.durationMinutes !== 'number' ||
    Number.isNaN(input.durationMinutes) ||
    input.durationMinutes < 5 ||
    input.durationMinutes > 240
  ) {
    return {
      valid: false,
      error: 'Irrigation duration must be between 5 and 240 minutes per cycle.',
    };
  }
  if (
    typeof input.moistureTriggerBelowPct !== 'number' ||
    Number.isNaN(input.moistureTriggerBelowPct) ||
    input.moistureTriggerBelowPct < 10 ||
    input.moistureTriggerBelowPct > 65
  ) {
    return {
      valid: false,
      error: 'Soil moisture trigger threshold must be between 10% and 65% VWC.',
    };
  }
  if (!Array.isArray(input.daysOfWeek) || input.daysOfWeek.length === 0) {
    return { valid: false, error: 'Select at least one active day of the week.' };
  }
  return { valid: true };
}

/**
 * Computes single scenario water use, costs, gross revenue, net profit, and break-even price.
 * Uses transparent agronomic formulas.
 */
export function evaluateSingleScenario(scenario: FarmScenario) {
  // Base water requirement per acre per season in liters depending on irrigation method
  const baseWaterPerAcreLiters: Record<FarmScenario['irrigationScheduleType'], number> = {
    'deficit-drip': 950_000,
    'automated-sensor': 1_050_000,
    'standard-drip': 1_280_000,
    'flood-furrow': 2_150_000,
  };

  // Weather multiplier on water demand and yield
  const weatherWaterFactor: Record<FarmScenario['weatherAssumption'], number> = {
    'normal-monsoon': 1.0,
    'drought-stress': 1.22,
    'unseasonal-rain': 0.88,
  };

  const weatherYieldFactor: Record<FarmScenario['weatherAssumption'], number> = {
    'normal-monsoon': 1.0,
    'drought-stress': 0.86,
    'unseasonal-rain': 0.91,
  };

  // Irrigation method yield efficiency factor
  const methodYieldFactor: Record<FarmScenario['irrigationScheduleType'], number> = {
    'automated-sensor': 1.08,
    'standard-drip': 1.04,
    'deficit-drip': 0.98,
    'flood-furrow': 0.92,
  };

  // Water availability constraint penalty if < 75%
  const waterConstraintFactor =
    scenario.waterAvailabilityPct < 75
      ? Math.max(0.6, scenario.waterAvailabilityPct / 80)
      : 1.0;

  const rawWaterLiters =
    scenario.areaAcres *
    baseWaterPerAcreLiters[scenario.irrigationScheduleType] *
    weatherWaterFactor[scenario.weatherAssumption];

  const totalWaterLiters = Math.round(rawWaterLiters);

  const totalCostInr = Math.round(
    scenario.areaAcres *
      (scenario.seedAndFertilizerCostPerAcre + scenario.labourAndEnergyCostPerAcre)
  );

  const effectiveYieldQuintals =
    scenario.areaAcres *
    scenario.expectedYieldQuintalsPerAcre *
    weatherYieldFactor[scenario.weatherAssumption] *
    methodYieldFactor[scenario.irrigationScheduleType] *
    waterConstraintFactor;

  const grossRevenueInr = Math.round(
    effectiveYieldQuintals * scenario.expectedMarketPricePerQuintal
  );
  const netProfitInr = grossRevenueInr - totalCostInr;

  const totalCubicMeters = Math.max(1, totalWaterLiters / 1000);
  const totalYieldKg = effectiveYieldQuintals * 100;
  const waterEfficiencyKgPerCubicM = Number(
    (totalYieldKg / totalCubicMeters).toFixed(2)
  );

  const breakEvenPriceInr =
    effectiveYieldQuintals > 0
      ? Math.round(totalCostInr / effectiveYieldQuintals)
      : 0;

  return {
    totalWaterLiters,
    totalCostInr,
    grossRevenueInr,
    netProfitInr,
    waterEfficiencyKgPerCubicM,
    breakEvenPriceInr,
    effectiveYieldQuintals: Number(effectiveYieldQuintals.toFixed(1)),
  };
}

/**
 * Compares Baseline Scenario against Proposed Scenario in FarmTwin.
 */
export function compareFarmScenarios(
  baseline: FarmScenario,
  proposed: FarmScenario
): ScenarioComparisonResult {
  const baseEval = evaluateSingleScenario(baseline);
  const propEval = evaluateSingleScenario(proposed);

  const waterSavedLiters = baseEval.totalWaterLiters - propEval.totalWaterLiters;
  const waterSavedPct =
    baseEval.totalWaterLiters > 0
      ? Number(((waterSavedLiters / baseEval.totalWaterLiters) * 100).toFixed(1))
      : 0;

  const costDifferenceInr = propEval.totalCostInr - baseEval.totalCostInr;
  const profitDifferenceInr = propEval.netProfitInr - baseEval.netProfitInr;
  const profitChangePct =
    baseEval.netProfitInr !== 0
      ? Number(((profitDifferenceInr / Math.abs(baseEval.netProfitInr)) * 100).toFixed(1))
      : 0;

  const explanation: string[] = [];
  if (waterSavedLiters > 0) {
    explanation.push(
      `Switching from ${baseline.irrigationScheduleType} to ${proposed.irrigationScheduleType} reduces seasonal water withdrawal by ${(waterSavedLiters / 1000).toFixed(0)} m³ (${waterSavedPct}%).`
    );
  } else if (waterSavedLiters < 0) {
    explanation.push(
      `Proposed schedule increases water demand by ${(Math.abs(waterSavedLiters) / 1000).toFixed(0)} m³ due to ${proposed.irrigationScheduleType} and ${proposed.weatherAssumption} conditions.`
    );
  }

  if (profitDifferenceInr >= 0) {
    explanation.push(
      `Projected net margin improves by ₹${profitDifferenceInr.toLocaleString('en-IN')} (${profitChangePct >= 0 ? '+' : ''}${profitChangePct}%) driven by yield stability (${propEval.effectiveYieldQuintals} qtl) and input cost structure.`
    );
  } else {
    explanation.push(
      `Projected net margin decreases by ₹${Math.abs(profitDifferenceInr).toLocaleString('en-IN')} (${profitChangePct}%) under ${proposed.weatherAssumption} and ₹${proposed.expectedMarketPricePerQuintal}/qtl price assumption.`
    );
  }

  explanation.push(
    `Break-even mandi price shifts from ₹${baseEval.breakEvenPriceInr.toLocaleString('en-IN')}/qtl to ₹${propEval.breakEvenPriceInr.toLocaleString('en-IN')}/qtl.`
  );

  const uncertaintyNotes = [
    'Illustrative Simulation Only: Yield and water estimates use heuristic agronomic response factors, not site-calibrated crop physiology models.',
    'Market prices fluctuate daily based on regional arrivals and moisture grade; actual realization may vary by ±18–25%.',
    'Soil hydraulic conductivity and localized evapotranspiration anomalies are simplified at the zone level.',
  ];

  return {
    baseline: baseEval,
    proposed: propEval,
    deltas: {
      waterSavedLiters,
      waterSavedPct,
      costDifferenceInr,
      profitDifferenceInr,
      profitChangePct,
    },
    explanation,
    uncertaintyNotes,
  };
}

/**
 * Calculates FarmFinance summary metrics, separating recorded sales from projected estimates.
 */
export function calculateFinancialSummary(
  expenses: ExpenseRecord[],
  incomes: IncomeRecord[],
  cultivatedAreaAcres: number
) {
  const totalEstimatedExpensesInr = expenses.reduce(
    (sum, e) => sum + (Number(e.estimatedAmountInr) || 0),
    0
  );
  const totalActualExpensesInr = expenses.reduce(
    (sum, e) => sum + (Number(e.actualAmountInr) || 0),
    0
  );

  const recordedIncomeInr = incomes
    .filter((i) => i.status === 'Recorded Sale')
    .reduce((sum, i) => sum + (Number(i.totalAmountInr) || 0), 0);

  const projectedIncomeInr = incomes
    .filter((i) => i.status === 'Estimated Projection')
    .reduce((sum, i) => sum + (Number(i.totalAmountInr) || 0), 0);

  const realizedNetProfitInr = recordedIncomeInr - totalActualExpensesInr;
  const totalCombinedRevenueInr = recordedIncomeInr + projectedIncomeInr;
  const projectedFullSeasonNetInr = totalCombinedRevenueInr - totalActualExpensesInr;

  const safeArea = Math.max(0.5, cultivatedAreaAcres);
  const actualCostPerAcreInr = Math.round(totalActualExpensesInr / safeArea);
  const varianceInr = totalActualExpensesInr - totalEstimatedExpensesInr;

  return {
    totalEstimatedExpensesInr,
    totalActualExpensesInr,
    recordedIncomeInr,
    projectedIncomeInr,
    realizedNetProfitInr,
    projectedFullSeasonNetInr,
    actualCostPerAcreInr,
    varianceInr,
  };
}

/**
 * Calculates MarketMind break-even price per quintal.
 */
export function calculateBreakEvenPrice(params: {
  areaAcres: number;
  costPerAcreInr: number;
  expectedYieldQuintalsPerAcre: number;
  transportAndMandiFeePerQuintalInr: number;
}) {
  const totalCultivationCostInr = Math.max(0, params.areaAcres * params.costPerAcreInr);
  const totalYieldQuintals = Math.max(0.1, params.areaAcres * params.expectedYieldQuintalsPerAcre);
  const totalLogisticsCostInr = totalYieldQuintals * Math.max(0, params.transportAndMandiFeePerQuintalInr);
  const totalCostInr = Math.round(totalCultivationCostInr + totalLogisticsCostInr);
  const breakEvenPerQuintalInr = Math.round(totalCostInr / totalYieldQuintals);

  return {
    totalCultivationCostInr: Math.round(totalCultivationCostInr),
    totalLogisticsCostInr: Math.round(totalLogisticsCostInr),
    totalCostInr,
    totalYieldQuintals: Number(totalYieldQuintals.toFixed(1)),
    breakEvenPerQuintalInr,
  };
}

/**
 * Helper to create an audit log entry.
 */
export function buildAuditEvent(params: {
  actor: string;
  action: string;
  targetResource: string;
  validationOutcome: 'passed' | 'blocked-safety' | 'warning';
  executionStatus: 'simulated-ack' | 'executed' | 'rejected' | 'failed';
  commandId: string;
  details: string;
}): AuditEvent {
  return {
    id: `AUD-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
    timestamp: new Date().toISOString(),
    ...params,
  };
}

export interface FarmerStatusSummary {
  water: {
    state: 'Good' | 'Needs Water' | 'Too Much Water';
    headline: string;
    detail: string;
    tone: 'good' | 'warning' | 'critical';
  };
  crops: {
    state: 'Healthy' | 'Needs Attention' | 'Problem Detected';
    headline: string;
    detail: string;
    tone: 'good' | 'warning' | 'critical';
  };
  weather: {
    state: 'Good Conditions' | 'Rain Expected' | 'Weather Warning';
    headline: string;
    detail: string;
    tone: 'good' | 'warning' | 'critical';
  };
  equipment: {
    state: 'Working' | 'Switched Off' | 'Not Connected';
    headline: string;
    detail: string;
    tone: 'good' | 'warning' | 'critical';
  };
}

/**
 * Evaluates the 4 primary Farmer Mode dashboard status areas using plain, non-technical language.
 */
export function evaluateFarmerFarmStatus(params: {
  farm: Farm;
  fields: Field[];
  devices: Device[];
  nextDayRainProbPct?: number;
}): FarmerStatusSummary {
  const { farm, fields, devices, nextDayRainProbPct = 40 } = params;

  const dryFields = fields.filter((f) => f.soilMoistureVwcPct < f.moistureThresholdLowPct);
  const wetFields = fields.filter((f) => f.soilMoistureVwcPct > f.moistureThresholdHighPct);

  let water: FarmerStatusSummary['water'];
  if (dryFields.length > 0) {
    water = {
      state: 'Needs Water',
      headline: `${dryFields[0].name} needs water`,
      detail: `Soil water is low (${dryFields[0].soilMoistureVwcPct}%). Water tank is ${farm.reservoirLevelPct}% full.`,
      tone: 'warning',
    };
  } else if (wetFields.length > 0) {
    water = {
      state: 'Too Much Water',
      headline: `${wetFields[0].name} has plenty of water`,
      detail: `Avoid extra watering today. Water tank is ${farm.reservoirLevelPct}% full.`,
      tone: 'warning',
    };
  } else {
    water = {
      state: 'Good',
      headline: 'All fields have enough water',
      detail: `Soil moisture is comfortable across ${fields.length} fields. Tank is ${farm.reservoirLevelPct}% full.`,
      tone: 'good',
    };
  }

  const stressedCrops = fields.filter((f) => f.ndviScore < 0.7);
  let crops: FarmerStatusSummary['crops'];
  if (stressedCrops.length > 0) {
    crops = {
      state: 'Needs Attention',
      headline: `Check ${stressedCrops[0].cropType}`,
      detail: `${stressedCrops[0].name} shows mild water stress during ${stressedCrops[0].growthStage}.`,
      tone: 'warning',
    };
  } else {
    crops = {
      state: 'Healthy',
      headline: 'Crops are growing well',
      detail: `All ${fields.length} crop blocks show healthy leaf growth today.`,
      tone: 'good',
    };
  }

  let weather: FarmerStatusSummary['weather'];
  if (nextDayRainProbPct >= 65) {
    weather = {
      state: 'Weather Warning',
      headline: 'Heavy rain expected soon',
      detail: `${nextDayRainProbPct}% chance of rain. Hold off on watering and spraying.`,
      tone: 'critical',
    };
  } else if (nextDayRainProbPct >= 35) {
    weather = {
      state: 'Rain Expected',
      headline: 'Light evening showers likely',
      detail: `${nextDayRainProbPct}% chance of light rain tomorrow evening (~5.5 mm).`,
      tone: 'warning',
    };
  } else {
    weather = {
      state: 'Good Conditions',
      headline: 'Clear & warm farming weather',
      detail: 'Good weather for field work, weeding, and crop care.',
      tone: 'good',
    };
  }

  const disconnectedDevices = devices.filter(
    (d) => d.farmId === farm.id && (d.status === 'offline' || d.status === 'fault')
  );
  const activePumps = fields.filter((f) => f.pumpActive);

  let equipment: FarmerStatusSummary['equipment'];
  if (farm.emergencyStopActive || disconnectedDevices.length > 0) {
    equipment = {
      state: 'Not Connected',
      headline: farm.emergencyStopActive
        ? 'Emergency Stop is turned ON'
        : `${disconnectedDevices[0].name} not connected`,
      detail: farm.emergencyStopActive
        ? 'All water pumps are locked for safety until you reset Emergency Stop.'
        : 'Safety check paused automatic watering for that field until connection returns.',
      tone: 'critical',
    };
  } else if (activePumps.length > 0) {
    equipment = {
      state: 'Working',
      headline: `Watering ${activePumps[0].zoneCode} now`,
      detail: `All ${devices.filter((d) => d.farmId === farm.id).length} farm sensors and pumps are connected and working.`,
      tone: 'good',
    };
  } else {
    equipment = {
      state: 'Switched Off',
      headline: 'Pumps are ready (Switched Off)',
      detail: `All ${devices.filter((d) => d.farmId === farm.id).length} farm sensors are connected and ready.`,
      tone: 'good',
    };
  }

  return { water, crops, weather, equipment };
}

/**
 * Generates structured Today's Farm Suggestions with all 5 required explanations:
 * 1. What was detected?
 * 2. Why does it matter?
 * 3. What should the farmer do?
 * 4. What information supports the recommendation?
 * 5. How confident is the system?
 */
export function buildTodaysFarmSuggestions(params: {
  farm: Farm;
  fields: Field[];
  devices: Device[];
}): FarmSuggestionItem[] {
  const { farm, fields, devices } = params;
  const items: FarmSuggestionItem[] = [];

  const dryField = fields.find((f) => f.soilMoistureVwcPct < f.moistureThresholdLowPct);
  if (dryField) {
    items.push({
      id: `sug-water-${dryField.id}`,
      title: `Your ${dryField.cropType} field (${dryField.zoneCode}) needs water today`,
      sourceKind: 'verified-observation',
      whatDetected: `Water in the soil dropped to ${dryField.soilMoistureVwcPct}%, which is below the healthy target of ${dryField.moistureThresholdLowPct}% for ${dryField.cropType}.`,
      whyItMatters: `This crop is currently in ${dryField.growthStage}. Dry soil during flowering and fruit formation can cause flower drop and smaller fruits.`,
      whatFarmerShouldDo: `Run drip watering for 25 to 30 minutes this morning. Because light rain is possible tomorrow evening, avoid over-watering.`,
      supportingData: `Soil sensor reading: ${dryField.soilMoistureVwcPct}% water · Farm water tank: ${farm.reservoirLevelPct}% full · Weather: 29.8°C (Simulated Demo Data).`,
      confidenceLabel: 'High Confidence — Based on direct soil water threshold rules',
      actionLabel: 'Water This Field Now',
      targetView: 'irrigation',
      targetFieldId: dryField.id,
    });
  }

  const disconnected = devices.find(
    (d) => d.farmId === farm.id && (d.status === 'offline' || d.status === 'fault')
  );
  if (disconnected) {
    items.push({
      id: `sug-dev-${disconnected.id}`,
      title: `Farm sensor "${disconnected.name}" is not connected`,
      sourceKind: 'verified-observation',
      whatDetected: `The sensor stopped sending updates (${disconnected.status.toUpperCase()}).`,
      whyItMatters: `For your farm's safety, automatic watering is paused on that field so pumps do not run blindly.`,
      whatFarmerShouldDo: `Check the sensor battery or wire connection in the field, or reconnect it in the Equipment page.`,
      supportingData: `Last seen: ${disconnected.lastSeen} · Battery: ${disconnected.batteryPct}%`,
      confidenceLabel: 'Verified Safety Check — Deterministic equipment rule',
      actionLabel: 'Check Farm Sensors',
      targetView: 'devices',
    });
  }

  items.push({
    id: 'sug-weather-rain',
    title: 'Light rain expected tomorrow evening — check before heavy watering or spraying',
    sourceKind: 'ai-suggestion',
    whatDetected: 'Weather forecast shows a 40% chance of light evening showers (around 5.5 mm) tomorrow.',
    whyItMatters: 'Spraying leaf nutrients or pesticides right before rain can wash away the spray and waste your money.',
    whatFarmerShouldDo: 'Finish any urgent leaf care in the morning, and keep watering cycles short so rainwater does not waterlog the soil.',
    supportingData: '7-Day Weather Forecast (Simulated Demo Forecast for ' + farm.district + ')',
    confidenceLabel: 'Moderate Confidence — Weather forecast advisory (Not guaranteed)',
    actionLabel: 'View Weather Forecast',
    targetView: 'weather',
  });

  if (farm.reservoirLevelPct < 30) {
    items.push({
      id: 'sug-tank-low',
      title: 'Your farm water tank is running low',
      sourceKind: 'verified-observation',
      whatDetected: `Water tank level is at ${farm.reservoirLevelPct}%.`,
      whyItMatters: 'If the tank drops below 15%, the safety system will automatically stop all pumps to prevent motor burn-out.',
      whatFarmerShouldDo: 'Refill the farm pond/tank from the borewell or canal before starting long irrigation cycles.',
      supportingData: `Tank sensor level: ${farm.reservoirLevelPct}% (Minimum safe level: 15%)`,
      confidenceLabel: 'High Confidence — Direct tank level check',
      actionLabel: 'Check Water Tank',
      targetView: 'irrigation',
    });
  }

  return items;
}

