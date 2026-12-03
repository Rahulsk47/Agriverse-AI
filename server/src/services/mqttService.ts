import { MQTT_TOPICS, getMqttConnectionSummary } from '../config/mqtt.ts';
import { isMqttBrokerConfigured } from '../config/env.ts';
import { agriRepository, DEFAULT_DEMO_USER_UID } from '../repositories/agriRepository.ts';

export interface MqttDispatchResult {
  topic: string;
  transportMode: 'mqtt-tls' | 'simulator';
  dispatched: boolean;
  simulatedHardwareNotice: string;
  timestamp: string;
}

export class MqttIoTService {
  public getStatus() {
    return getMqttConnectionSummary();
  }

  public async dispatchIrrigationCommand(
    userUid: string,
    params: {
      fieldId: string;
      action: 'START_PUMP' | 'STOP_PUMP';
      durationMinutes?: number;
      actorLabel?: string;
    }
  ) {
    // Demo user always runs in simulator mode so Demo Mode never triggers physical hardware
    const transportMode =
      userUid === DEFAULT_DEMO_USER_UID
        ? ('simulator' as const)
        : isMqttBrokerConfigured()
          ? ('mqtt-tls' as const)
          : ('simulator' as const);

    const result = await agriRepository.executeIrrigationCommand(userUid, {
      ...params,
      transportMode,
    });

    const field = result.updatedField;
    const topic = MQTT_TOPICS.command(
      field.farmId,
      field.id,
      result.command.deviceId || 'pump-ctrl'
    );

    const dispatchMeta: MqttDispatchResult = {
      topic,
      transportMode,
      dispatched: result.allowed,
      simulatedHardwareNotice:
        transportMode === 'simulator'
          ? 'Executed in deterministic IoT Simulator Mode (no physical MQTT broker configured).'
          : 'Published to configured MQTT over TLS broker.',
      timestamp: new Date().toISOString(),
    };

    return {
      ...result,
      iotDispatch: dispatchMeta,
    };
  }

  public async publishEmergencyStop(userUid: string, farmId: string, active?: boolean) {
    const updatedFarm = await agriRepository.toggleEmergencyStop(userUid, farmId, active);
    const transportMode =
      userUid === DEFAULT_DEMO_USER_UID
        ? ('simulator' as const)
        : isMqttBrokerConfigured()
          ? ('mqtt-tls' as const)
          : ('simulator' as const);
    const topic = MQTT_TOPICS.safety(farmId);

    return {
      farm: updatedFarm,
      iotBroadcast: {
        topic,
        transportMode,
        emergencyStopActive: updatedFarm.emergencyStopActive,
        timestamp: new Date().toISOString(),
      },
    };
  }
}

export const mqttService = new MqttIoTService();
