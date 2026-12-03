// Comprehensive Data Model for AgriVerse AI

export type DeviceStatus = 'online' | 'offline' | 'stale' | 'fault';
export type PumpMode = 'manual' | 'auto';
export type AlertSeverity = 'critical' | 'warning' | 'info';
export type CommandExecutionState =
  | 'idle'
  | 'starting'
  | 'running'
  | 'stopped'
  | 'failed'
  | 'waiting-for-device'
  | 'device-not-connected';

export interface FarmSuggestionItem {
  id: string;
  title: string;
  sourceKind: 'verified-observation' | 'ai-suggestion';
  whatDetected: string;
  whyItMatters: string;
  whatFarmerShouldDo: string;
  supportingData: string;
  confidenceLabel: string;
  actionLabel: string;
  targetView: ViewModule;
  targetFieldId?: string;
}

export type ViewModule =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'farms'
  | 'devices'
  | 'irrigation'
  | 'farmtwin'
  | 'assistant'
  | 'crop-health'
  | 'weather'
  | 'market'
  | 'marketplace'
  | 'finance'
  | 'ruralconnect'
  | 'notifications'
  | 'reports';

export interface Farm {
  id: string;
  name: string;
  location: string;
  district: string;
  state: string;
  totalAreaAcres: number;
  cultivatedAreaAcres: number;
  soilType: string;
  waterSource: string;
  reservoirLevelPct: number;
  emergencyStopActive: boolean;
  createdAt: string;
}

export interface Field {
  id: string;
  farmId: string;
  name: string;
  zoneCode: string; // e.g., "Zone A", "Zone B", "Greenhouse Alpha"
  sizeAcres: number;
  cropType: string;
  variety: string;
  plantingDate: string;
  growthStage: string;
  irrigationMethod: 'drip' | 'sprinkler' | 'surface' | 'hydroponic-mist';
  soilMoistureVwcPct: number;
  moistureThresholdLowPct: number;
  moistureThresholdHighPct: number;
  ambientTempC: number;
  humidityPct: number;
  nitrogenIndex: number; // 0-100
  ndviScore: number; // 0.1 - 0.95
  pumpActive: boolean;
  irrigationMode: PumpMode;
  pumpRuntimeTodayMin: number;
  maxSafeRuntimeMin: number;
  lastUpdated: string;
  coordinates3D: [number, number, number]; // [x, y, z] in 3D scene
}

export interface SensorReadingPoint {
  timestamp: string;
  soilMoistureVwcPct: number;
  temperatureC: number;
  humidityPct: number;
  waterLevelPct: number;
}

export interface Device {
  id: string;
  farmId: string;
  fieldId: string;
  name: string;
  type: 'soil-sensor' | 'pump-controller' | 'weather-station' | 'water-level' | 'autonomous-drone' | 'electric-tractor';
  status: DeviceStatus;
  batteryPct: number;
  signalRssiDbm: number;
  firmwareVersion: string;
  lastSeen: string;
  lastMeasurement: string;
  mqttTopic: string;
}

export interface IrrigationSchedule {
  id: string;
  farmId: string;
  fieldId: string;
  fieldName: string;
  startTime: string; // HH:MM
  durationMinutes: number;
  daysOfWeek: string[];
  mode: PumpMode;
  moistureTriggerBelowPct: number;
  enabled: boolean;
  lastRunStatus: 'completed' | 'skipped-rain' | 'pending' | 'failed';
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  targetResource: string;
  validationOutcome: 'passed' | 'blocked-safety' | 'warning';
  executionStatus: 'simulated-ack' | 'executed' | 'rejected' | 'failed';
  commandId: string;
  details: string;
}

export interface FarmNotification {
  id: string;
  farmId: string;
  title: string;
  message: string;
  category: 'moisture' | 'water-level' | 'device-offline' | 'unusual-reading' | 'irrigation' | 'schedule' | 'weather' | 'ai-review';
  severity: AlertSeverity;
  timestamp: string;
  read: boolean;
  linkedModule: ViewModule;
  linkedRecordId?: string;
}

export interface FarmScenario {
  id: string;
  farmId: string;
  name: string;
  cropType: string;
  areaAcres: number;
  irrigationScheduleType: 'deficit-drip' | 'standard-drip' | 'flood-furrow' | 'automated-sensor';
  waterAvailabilityPct: number;
  seedAndFertilizerCostPerAcre: number;
  labourAndEnergyCostPerAcre: number;
  expectedYieldQuintalsPerAcre: number;
  expectedMarketPricePerQuintal: number;
  weatherAssumption: 'normal-monsoon' | 'drought-stress' | 'unseasonal-rain';
  isBaseline?: boolean;
}

export interface ScenarioComparisonResult {
  baseline: {
    totalWaterLiters: number;
    totalCostInr: number;
    grossRevenueInr: number;
    netProfitInr: number;
    waterEfficiencyKgPerCubicM: number;
    breakEvenPriceInr: number;
  };
  proposed: {
    totalWaterLiters: number;
    totalCostInr: number;
    grossRevenueInr: number;
    netProfitInr: number;
    waterEfficiencyKgPerCubicM: number;
    breakEvenPriceInr: number;
  };
  deltas: {
    waterSavedLiters: number;
    waterSavedPct: number;
    costDifferenceInr: number;
    profitDifferenceInr: number;
    profitChangePct: number;
  };
  explanation: string[];
  uncertaintyNotes: string[];
}

export interface MarketRecord {
  id: string;
  crop: string;
  variety: string;
  mandiName: string;
  district: string;
  state: string;
  minPriceInr: number; // per quintal
  maxPriceInr: number;
  modalPriceInr: number;
  arrivalTonnes: number;
  updatedDate: string;
  sourceType: 'demo-historical' | 'verified-agmarknet';
  trend7d: number[]; // 7 days modal price
}

export interface MarketplaceListing {
  id: string;
  farmerName: string;
  farmId: string;
  cropName: string;
  variety: string;
  quantity: number;
  unit: 'Quintals' | 'Tonnes' | 'Kg';
  qualityGrade: 'Grade A - Export' | 'Grade A - Standard' | 'Grade B - Processing' | 'Organic Certified';
  availableFromDate: string;
  askingPriceInr: number; // per unit
  location: string;
  status: 'Available' | 'Under Inquiry' | 'Reserved' | 'Sold';
  inquiriesCount: number;
}

export interface BuyerInquiry {
  id: string;
  listingId: string;
  cropName: string;
  buyerName: string;
  buyerOrganization: string;
  offeredPriceInr: number;
  requestedQuantity: number;
  message: string;
  timestamp: string;
  status: 'New' | 'Responded' | 'Accepted';
}

export type ExpenseCategory =
  | 'Seeds'
  | 'Fertilizer'
  | 'Labour'
  | 'Irrigation'
  | 'Energy'
  | 'Machinery'
  | 'Transport'
  | 'Other';

export interface ExpenseRecord {
  id: string;
  farmId: string;
  fieldId: string;
  cropName: string;
  category: ExpenseCategory;
  description: string;
  estimatedAmountInr: number;
  actualAmountInr: number;
  date: string;
}

export interface IncomeRecord {
  id: string;
  farmId: string;
  cropName: string;
  buyerOrMandi: string;
  quantityQuintals: number;
  pricePerQuintalInr: number;
  totalAmountInr: number;
  date: string;
  status: 'Recorded Sale' | 'Estimated Projection';
}

export interface GovernmentScheme {
  id: string;
  title: string;
  ministry: string;
  category: 'Irrigation & Water' | 'Income Support' | 'Crop Insurance' | 'Solar & Energy' | 'Mechanization';
  summary: string;
  eligibilityNotes: string[];
  checklist: string[];
  sourceName: string;
  lastVerifiedDate: string;
  officialPortalUrl: string;
  verificationStatus: 'Sample Reference' | 'Official Portal Link';
}

export interface EquipmentRentalItem {
  id: string;
  name: string;
  category: 'Tractor & Tillage' | 'Spraying Drone' | 'Harvester' | 'Laser Leveler' | 'Solar Pump';
  providerName: string;
  district: string;
  rateInrPerHour: number;
  rateInrPerDay: number;
  availability: 'Available Now' | 'Booked Today' | 'Maintenance';
  specifications: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  language: 'en' | 'hi' | 'kn';
  citations?: string[];
  safetyDisclaimer?: string;
  isSimulatedDemo?: boolean;
}
