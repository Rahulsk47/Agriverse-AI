import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateIrrigationCommand,
  validateScheduleInput,
  compareFarmScenarios,
  calculateFinancialSummary,
  calculateBreakEvenPrice,
  evaluateFarmerFarmStatus,
  buildTodaysFarmSuggestions,
} from './farmLogic';
import {
  translateDynamicText,
  toEnglishBase,
  hasKannadaScript,
  hasHindiScript,
  hasIndicScript,
} from './i18n';
import { Farm, Field, Device, FarmScenario, ExpenseRecord, IncomeRecord } from '../types/agriverse';

const mockFarm: Farm = {
  id: 'farm-1',
  name: 'Sahyadri Precision Agro',
  location: 'Kolar Highway',
  district: 'Bengaluru Rural',
  state: 'Karnataka',
  totalAreaAcres: 18,
  cultivatedAreaAcres: 15,
  soilType: 'Red Sandy Loam',
  waterSource: 'Solar Borewell + Rainwater Reservoir',
  reservoirLevelPct: 78,
  emergencyStopActive: false,
  createdAt: '2026-01-15',
};

const mockField: Field = {
  id: 'field-a',
  farmId: 'farm-1',
  name: 'North Plot - Ragi & Millet',
  zoneCode: 'Zone A',
  sizeAcres: 5,
  cropType: 'Finger Millet (Ragi)',
  variety: 'GPU-28',
  plantingDate: '2026-08-10',
  growthStage: 'Vegetative Tillering',
  irrigationMethod: 'drip',
  soilMoistureVwcPct: 24,
  moistureThresholdLowPct: 28,
  moistureThresholdHighPct: 52,
  ambientTempC: 29.4,
  humidityPct: 62,
  nitrogenIndex: 76,
  ndviScore: 0.78,
  pumpActive: false,
  irrigationMode: 'auto',
  pumpRuntimeTodayMin: 40,
  maxSafeRuntimeMin: 180,
  lastUpdated: '2026-10-29T06:45:00Z',
  coordinates3D: [-16, 0, -8],
};

const mockOnlineDevices: Device[] = [
  {
    id: 'dev-1',
    farmId: 'farm-1',
    fieldId: 'field-a',
    name: 'Zone A VWC Probe #1',
    type: 'soil-sensor',
    status: 'online',
    batteryPct: 91,
    signalRssiDbm: -64,
    firmwareVersion: 'v2.4.1',
    lastSeen: '2 mins ago',
    lastMeasurement: '24% VWC',
    mqttTopic: 'agriverse/farm-1/field-a/telemetry',
  },
];

test('validateIrrigationCommand allows pump start when all safety interlocks pass', () => {
  const res = validateIrrigationCommand({
    action: 'START_PUMP',
    farm: mockFarm,
    field: mockField,
    fieldDevices: mockOnlineDevices,
    requestedDurationMin: 30,
  });
  assert.equal(res.allowed, true);
  assert.equal(res.validationOutcome, 'passed');
});

test('validateIrrigationCommand blocks pump start when device is offline', () => {
  const offlineDevices: Device[] = [
    { ...mockOnlineDevices[0], status: 'offline' },
  ];
  const res = validateIrrigationCommand({
    action: 'START_PUMP',
    farm: mockFarm,
    field: mockField,
    fieldDevices: offlineDevices,
  });
  assert.equal(res.allowed, false);
  assert.equal(res.validationOutcome, 'blocked-safety');
  assert.match(res.reason, /OFFLINE/);
});

test('validateIrrigationCommand blocks pump start when emergency stop is active or reservoir is low', () => {
  const estopFarm: Farm = { ...mockFarm, emergencyStopActive: true };
  const resEstop = validateIrrigationCommand({
    action: 'START_PUMP',
    farm: estopFarm,
    field: mockField,
    fieldDevices: mockOnlineDevices,
  });
  assert.equal(resEstop.allowed, false);

  const lowWaterFarm: Farm = { ...mockFarm, reservoirLevelPct: 10 };
  const resLowWater = validateIrrigationCommand({
    action: 'START_PUMP',
    farm: lowWaterFarm,
    field: mockField,
    fieldDevices: mockOnlineDevices,
  });
  assert.equal(resLowWater.allowed, false);

  // Stopping a pump is always allowed even under E-Stop
  const resStop = validateIrrigationCommand({
    action: 'STOP_PUMP',
    farm: estopFarm,
    field: mockField,
    fieldDevices: mockOnlineDevices,
  });
  assert.equal(resStop.allowed, true);
});

test('validateScheduleInput validates duration and moisture bounds', () => {
  const valid = validateScheduleInput({
    fieldId: 'field-a',
    startTime: '06:30',
    durationMinutes: 45,
    moistureTriggerBelowPct: 30,
    daysOfWeek: ['Mon', 'Wed', 'Fri'],
  });
  assert.equal(valid.valid, true);

  const invalidDuration = validateScheduleInput({
    fieldId: 'field-a',
    startTime: '06:30',
    durationMinutes: 300,
    moistureTriggerBelowPct: 30,
    daysOfWeek: ['Mon'],
  });
  assert.equal(invalidDuration.valid, false);
});

test('compareFarmScenarios computes accurate water savings and profit delta', () => {
  const baseline: FarmScenario = {
    id: 'scen-1',
    farmId: 'farm-1',
    name: 'Baseline Flood Irrigation',
    cropType: 'Tomato (Hybrid)',
    areaAcres: 5,
    irrigationScheduleType: 'flood-furrow',
    waterAvailabilityPct: 85,
    seedAndFertilizerCostPerAcre: 18000,
    labourAndEnergyCostPerAcre: 14000,
    expectedYieldQuintalsPerAcre: 85,
    expectedMarketPricePerQuintal: 1650,
    weatherAssumption: 'normal-monsoon',
  };

  const proposed: FarmScenario = {
    ...baseline,
    id: 'scen-2',
    name: 'Sensor-Driven Precision Drip',
    irrigationScheduleType: 'automated-sensor',
    labourAndEnergyCostPerAcre: 10500,
  };

  const result = compareFarmScenarios(baseline, proposed);
  assert.equal(result.deltas.waterSavedLiters > 0, true);
  assert.equal(result.deltas.profitDifferenceInr > 0, true);
  assert.equal(result.uncertaintyNotes.length >= 2, true);
});

test('calculateFinancialSummary separates recorded income from projected estimates', () => {
  const expenses: ExpenseRecord[] = [
    {
      id: 'exp-1',
      farmId: 'farm-1',
      fieldId: 'field-a',
      cropName: 'Tomato',
      category: 'Seeds',
      description: 'Arka Rakshak F1 Hybrid Seeds',
      estimatedAmountInr: 15000,
      actualAmountInr: 16200,
      date: '2026-09-01',
    },
  ];
  const incomes: IncomeRecord[] = [
    {
      id: 'inc-1',
      farmId: 'farm-1',
      cropName: 'Tomato',
      buyerOrMandi: 'Kolar APMC Mandi',
      quantityQuintals: 25,
      pricePerQuintalInr: 1800,
      totalAmountInr: 45000,
      date: '2026-10-15',
      status: 'Recorded Sale',
    },
    {
      id: 'inc-2',
      farmId: 'farm-1',
      cropName: 'Tomato',
      buyerOrMandi: 'Projected Harvest Lot 2',
      quantityQuintals: 30,
      pricePerQuintalInr: 1700,
      totalAmountInr: 51000,
      date: '2026-11-10',
      status: 'Estimated Projection',
    },
  ];

  const summary = calculateFinancialSummary(expenses, incomes, 5);
  assert.equal(summary.totalActualExpensesInr, 16200);
  assert.equal(summary.recordedIncomeInr, 45000);
  assert.equal(summary.projectedIncomeInr, 51000);
  assert.equal(summary.realizedNetProfitInr, 45000 - 16200);
});

test('calculateBreakEvenPrice computes accurate break-even mandi price', () => {
  const calc = calculateBreakEvenPrice({
    areaAcres: 4,
    costPerAcreInr: 25000,
    expectedYieldQuintalsPerAcre: 25,
    transportAndMandiFeePerQuintalInr: 120,
  });
  // Total cultivation = 100,000; Total yield = 100 qtl; Logistics = 12,000; Total = 112,000 => 1120/qtl
  assert.equal(calc.totalYieldQuintals, 100);
  assert.equal(calc.breakEvenPerQuintalInr, 1120);
});

test('evaluateFarmerFarmStatus and buildTodaysFarmSuggestions return clear farmer statuses and 5-part advice', () => {
  const status = evaluateFarmerFarmStatus({
    farm: mockFarm,
    fields: [mockField],
    devices: mockOnlineDevices,
    nextDayRainProbPct: 40,
  });
  assert.equal(status.water.state, 'Needs Water');
  assert.equal(status.weather.state, 'Rain Expected');
  assert.equal(status.equipment.state, 'Switched Off');

  const suggestions = buildTodaysFarmSuggestions({
    farm: mockFarm,
    fields: [mockField],
    devices: mockOnlineDevices,
  });
  assert.equal(suggestions.length >= 2, true);
  assert.equal(Boolean(suggestions[0].whatDetected && suggestions[0].whyItMatters && suggestions[0].whatFarmerShouldDo), true);
});

test('translateDynamicText and toEnglishBase convert cleanly across en -> kn -> hi -> en and en -> hi -> kn -> en without leftover previous-language words', () => {
  const samplePhrases = [
    'Open Water & Irrigation',
    'Zone A: Drip Irrigation — Hybrid Tomato',
    'Soil water is low (24.5%). Water tank is 82% full.',
    'Field: Zone A (Soil Water: 24.5%)',
    'Your entire farm. Simple, clear, and in your language.',
  ];

  for (const enOriginal of samplePhrases) {
    // 1. en -> kn -> hi -> en
    const knText = translateDynamicText(enOriginal, 'kn');
    assert.equal(hasKannadaScript(knText), true, `Expected Kannada script for: ${enOriginal}`);
    assert.equal(hasHindiScript(knText), false, `Expected zero Hindi script in kn mode for: ${enOriginal}`);

    const hiFromKn = translateDynamicText(knText, 'hi');
    assert.equal(hasHindiScript(hiFromKn), true, `Expected Hindi script after kn->hi for: ${enOriginal}`);
    assert.equal(hasKannadaScript(hiFromKn), false, `Expected zero Kannada script after kn->hi for: ${enOriginal}`);

    const enFromHi = translateDynamicText(hiFromKn, 'en');
    assert.equal(hasIndicScript(enFromHi), false, `Expected zero Indic script after hi->en for: ${enOriginal}`);
    assert.equal(enFromHi, enOriginal);

    // 2. en -> hi -> kn -> en
    const hiText = translateDynamicText(enOriginal, 'hi');
    assert.equal(hasHindiScript(hiText), true);
    assert.equal(hasKannadaScript(hiText), false);

    const knFromHi = translateDynamicText(hiText, 'kn');
    assert.equal(hasKannadaScript(knFromHi), true);
    assert.equal(hasHindiScript(knFromHi), false);

    const enFromKn = toEnglishBase(knFromHi);
    assert.equal(hasIndicScript(enFromKn), false);
    assert.equal(enFromKn, enOriginal);
  }
});


