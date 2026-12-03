import * as dotenv from 'dotenv';

dotenv.config();

export interface ServerEnvConfig {
  port: number;
  nodeEnv: string;
  corsOrigin: string;
  databaseUrl?: string;
  sqlHost?: string;
  sqlPort: number;
  sqlDbName?: string;
  sqlUser?: string;
  firebaseProjectId?: string;
  geminiApiKey?: string;
  mqttBrokerUrl?: string;
  mqttUsername?: string;
  mqttPassword?: string;
  mqttClientId: string;
  mqttTlsEnabled: boolean;
  iotSimulatorEnabled: boolean;
}

export const envConfig: ServerEnvConfig = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  databaseUrl: process.env.DATABASE_URL,
  sqlHost: process.env.SQL_HOST || process.env.PGHOST,
  sqlPort: Number(process.env.SQL_PORT || process.env.PGPORT || 5432),
  sqlDbName: process.env.SQL_DB_NAME || process.env.PGDATABASE,
  sqlUser: process.env.SQL_USER || process.env.PGUSER,
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID,
  geminiApiKey: process.env.GEMINI_API_KEY,
  mqttBrokerUrl: process.env.MQTT_BROKER_URL,
  mqttUsername: process.env.MQTT_USERNAME,
  mqttPassword: process.env.MQTT_PASSWORD,
  mqttClientId: process.env.MQTT_CLIENT_ID || 'agriverse-backend-gateway',
  mqttTlsEnabled: process.env.MQTT_TLS_ENABLED !== 'false',
  iotSimulatorEnabled: process.env.IOT_SIMULATOR_ENABLED !== 'false',
};

export function isCloudSqlConfigured(): boolean {
  return Boolean(
    process.env.DATABASE_URL ||
      ((process.env.SQL_HOST || process.env.PGHOST) &&
        (process.env.SQL_DB_NAME || process.env.PGDATABASE) &&
        (process.env.SQL_USER || process.env.PGUSER))
  );
}

export function isMqttBrokerConfigured(): boolean {
  return Boolean(envConfig.mqttBrokerUrl && envConfig.mqttBrokerUrl.trim().length > 0);
}
