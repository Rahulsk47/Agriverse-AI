import { envConfig, isMqttBrokerConfigured } from './env.ts';

export interface MqttTopicTemplate {
  telemetry: (farmId: string, fieldId: string, deviceId: string) => string;
  heartbeat: (farmId: string, deviceId: string) => string;
  command: (farmId: string, fieldId: string, deviceId: string) => string;
  ack: (farmId: string, fieldId: string, deviceId: string) => string;
  safety: (farmId: string) => string;
}

export const MQTT_TOPICS: MqttTopicTemplate = {
  telemetry: (farmId, fieldId, deviceId) =>
    `agriverse/farms/${farmId}/fields/${fieldId}/devices/${deviceId}/telemetry`,
  heartbeat: (farmId, deviceId) => `agriverse/farms/${farmId}/devices/${deviceId}/heartbeat`,
  command: (farmId, fieldId, deviceId) =>
    `agriverse/farms/${farmId}/fields/${fieldId}/devices/${deviceId}/command`,
  ack: (farmId, fieldId, deviceId) =>
    `agriverse/farms/${farmId}/fields/${fieldId}/devices/${deviceId}/ack`,
  safety: (farmId) => `agriverse/farms/${farmId}/safety`,
};

export function getMqttConnectionSummary() {
  return {
    brokerConfigured: isMqttBrokerConfigured(),
    brokerUrl: envConfig.mqttBrokerUrl ? 'mqtts://[configured-broker]' : null,
    simulatorEnabled: envConfig.iotSimulatorEnabled,
    transportMode: isMqttBrokerConfigured() ? ('mqtt-tls' as const) : ('simulator' as const),
  };
}
