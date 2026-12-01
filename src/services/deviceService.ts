import AsyncStorage from '@react-native-async-storage/async-storage';
import { equalTo, get, orderByChild, query, ref, remove, runTransaction, set } from 'firebase/database';
import { getFirebaseAuth, getFirebaseDatabase, isFirebaseConfigured } from './firebaseConfig';

const DEVICES_KEY = '@proveggies/devices';

export type DeviceRecord = {
  id: string;
  name: string;
};

export type DeviceDashboard = {
  control?: {
    power?: boolean;
  };
  status?: {
    deviceState?: string;
    lastUpdate?: number;
    latestErrorAt?: number;
    latestWarningAt?: number;
    systemError?: number;
    systemStatus?: string;
    systemWarning?: number;
    wifiConnected?: boolean;
  };
  telemetry?: {
    airPressure?: number;
    currentAC?: number;
    currentDC?: number;
    internalHumidity?: number;
    internalTemp?: number;
    ozoneTemperature?: number;
    power?: number;
    voltageAC?: number;
    voltageDC?: number;
  };
};

export type WarningTelemetry = {
  airPressure?: number;
  currentAC?: number;
  currentDC?: number;
  internalHumidity?: number;
  internalTemp?: number;
  ozoneTemp?: number;
  voltageDC?: number;
  voltageAC?: number;
};

export type WarningIssue = {
  title: string;
  reading: string;
  summary: string;
  action: string;
};

export type DeviceWarning = {
  id: string;
  timestamp: number;
  telemetry: WarningTelemetry;
  issues: WarningIssue[];
};

const normalize = (value: string) => value.trim().toUpperCase();

export const readDevices = async (): Promise<DeviceRecord[]> => {
  const storedDevices = await AsyncStorage.getItem(DEVICES_KEY);
  const devices = storedDevices ? JSON.parse(storedDevices) as DeviceRecord[] : [];

  if (!isFirebaseConfigured()) return devices;

  const uid = getFirebaseAuth().currentUser?.uid;
  if (!uid) return [];

  const database = getFirebaseDatabase();
  const ownedSnapshot = await get(
    query(ref(database, 'devices'), orderByChild('status/owner'), equalTo(uid)),
  );
  const cachedNames = new Map(devices.map((device) => [normalize(device.id), device.name]));
  const ownedDevices: DeviceRecord[] = [];

  ownedSnapshot.forEach((deviceSnapshot) => {
    if (!deviceSnapshot.key) return;

    const id = normalize(deviceSnapshot.key);
    const databaseName = deviceSnapshot.child('meta/name').val();
    const name = typeof databaseName === 'string' && databaseName.trim()
      ? databaseName.trim()
      : cachedNames.get(id) ?? id;
    ownedDevices.push({ id, name });
  });

  await AsyncStorage.setItem(DEVICES_KEY, JSON.stringify(ownedDevices));
  return ownedDevices;
};

export const addDevice = async (name: string, id: string): Promise<DeviceRecord> => {
  const normalizedName = name.trim();
  const normalizedId = normalize(id);
  const devices = await readDevices();

  if (devices.some((device) => device.name.trim().toLowerCase() === normalizedName.toLowerCase())) {
    throw new Error('Nama device ada yang sama. Gunakan nama device yang lain');
  }

  if (devices.some((device) => normalize(device.id) === normalizedId)) {
    throw new Error('Device ID sudah ditambahkan');
  }

  const database = getFirebaseDatabase();
  const uid = getFirebaseAuth().currentUser?.uid;
  if (!uid) throw new Error('Silakan masuk untuk menambahkan perangkat.');

  const ownerRef = ref(database, `devices/${normalizedId}/status/owner`);
  let ownerClaim;
  try {
    ownerClaim = await runTransaction(ownerRef, (owner) => {
      if (owner === null || owner === uid) return uid;
      return;
    });
  } catch {
    throw new Error('Perangkat ini masih terhubung ke akun lain atau tidak dapat diakses.');
  }

  if (!ownerClaim.committed) {
    throw new Error('Perangkat ini masih terhubung ke akun lain.');
  }

  const device = { id: normalizedId, name: normalizedName };
  await AsyncStorage.setItem(DEVICES_KEY, JSON.stringify([...devices, device]));
  return device;
};

export const readDeviceDashboard = async (id: string): Promise<DeviceDashboard> => {
  const database = getFirebaseDatabase();
  const snapshot = await get(ref(database, `devices/${normalize(id)}`));
  if (!snapshot.exists()) return {};

  const uid = getFirebaseAuth().currentUser?.uid;
  if (!uid || snapshot.child('status/owner').val() !== uid) {
    throw new Error('Anda tidak memiliki akses ke device ini.');
  }

  return snapshot.val() as DeviceDashboard;
};

const toNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
};

const readWarningTelemetry = (value: unknown): WarningTelemetry => {
  if (!value || typeof value !== 'object') return {};
  const record = value as Record<string, unknown>;
  const nested = record.telemetry && typeof record.telemetry === 'object'
    ? record.telemetry as Record<string, unknown>
    : record;

  return {
    airPressure: toNumber(nested.airPressure),
    currentAC: toNumber(nested.currentAC),
    currentDC: toNumber(nested.currentDC),
    internalHumidity: toNumber(nested.internalHumidity),
    internalTemp: toNumber(nested.internalTemp),
    ozoneTemp: toNumber(nested.ozoneTemp ?? nested.ozoneTemperature),
    voltageDC: toNumber(nested.voltageDC),
    voltageAC: toNumber(nested.voltageAC),
  };
};

const summarizeWarning = (telemetry: WarningTelemetry): WarningIssue[] => {
  const issues: WarningIssue[] = [];

  if (telemetry.voltageAC !== undefined && (telemetry.voltageAC > 236 || telemetry.voltageAC < 220)) {
    const high = telemetry.voltageAC > 236;
    issues.push({
      title: 'Tegangan AC tidak normal',
      reading: `${telemetry.voltageAC} V`,
      summary: high ? 'Tegangan AC melebihi batas atas 236 V.' : 'Tegangan AC berada di bawah batas 220 V.',
      action: 'Periksa sumber listrik dan sensor tegangan. Jika kondisi berlanjut, periksa regulator atau instalasi listrik.',
    });
  }
  if (telemetry.currentAC !== undefined && telemetry.currentAC > 8) {
    issues.push({
      title: 'Arus AC terlalu tinggi',
      reading: `${telemetry.currentAC} A`,
      summary: 'Arus AC melewati batas 8 A.',
      action: 'Kurangi beban, lalu periksa kabel, konektor, dan sensor arus. Putuskan daya jika ada panas atau bau terbakar.',
    });
  }
  if (telemetry.internalTemp !== undefined && telemetry.internalTemp > 45) {
    issues.push({
      title: 'Suhu internal terlalu tinggi',
      reading: `${telemetry.internalTemp} °C`,
      summary: 'Suhu internal melewati batas 45 °C.',
      action: 'Periksa ventilasi dan kipas pendingin, lalu pastikan sensor suhu terpasang dengan baik.',
    });
  }
  if (telemetry.ozoneTemp !== undefined && telemetry.ozoneTemp > 38) {
    issues.push({
      title: 'Suhu ozon terlalu tinggi',
      reading: `${telemetry.ozoneTemp} °C`,
      summary: 'Suhu ozon melewati batas 38 °C.',
      action: 'Periksa pendinginan dan kondisi modul ozon. Matikan modul jika suhu terus meningkat.',
    });
  }
  if (telemetry.internalHumidity !== undefined && telemetry.internalHumidity > 82) {
    issues.push({
      title: 'Kelembapan internal terlalu tinggi',
      reading: `${telemetry.internalHumidity}%`,
      summary: 'Kelembapan internal melewati batas 82%.',
      action: 'Periksa kebocoran atau kondensasi, keringkan bagian dalam, dan cek sensor kelembapan.',
    });
  }
  if (telemetry.airPressure !== undefined && (telemetry.airPressure < 97 || telemetry.airPressure > 104.5)) {
    const high = telemetry.airPressure > 104.5;
    issues.push({
      title: 'Tekanan udara tidak normal',
      reading: `${telemetry.airPressure} kPa`,
      summary: high ? 'Tekanan udara melebihi batas atas 104,5 kPa.' : 'Tekanan udara berada di bawah batas 97 kPa.',
      action: 'Periksa jalur udara dari sumbatan atau kebocoran, lalu cek kalibrasi sensor tekanan.',
    });
  }

  return issues;
};

export const readDeviceWarningHistory = async (id: string): Promise<DeviceWarning[]> => {
  const database = getFirebaseDatabase();
  const deviceId = normalize(id);
  const uid = getFirebaseAuth().currentUser?.uid;
  if (!uid) throw new Error('Silakan masuk untuk melihat riwayat perangkat.');

  const ownerSnapshot = await get(ref(database, `devices/${deviceId}/status/owner`));
  if (ownerSnapshot.val() !== uid) {
    throw new Error('Anda tidak memiliki akses ke riwayat perangkat ini.');
  }

  const historySnapshot = await get(ref(database, `devices/${deviceId}/warningHistory`));
  if (!historySnapshot.exists()) return [];

  const warnings: DeviceWarning[] = [];
  historySnapshot.forEach((entry) => {
    const timestamp = Number(entry.key);
    if (!Number.isFinite(timestamp)) return;

    const telemetry = readWarningTelemetry(entry.val());
    const issues = summarizeWarning(telemetry);
    if (issues.length > 0) {
      warnings.push({ id: entry.key ?? String(timestamp), timestamp, telemetry, issues });
    }
  });

  return warnings.sort((left, right) => right.timestamp - left.timestamp);
};

export const setDevicePower = async (id: string, enabled: boolean) => {
  const database = getFirebaseDatabase();
  const deviceId = normalize(id);
  const uid = getFirebaseAuth().currentUser?.uid;
  if (!uid) throw new Error('Silakan masuk untuk mengontrol perangkat.');

  const ownerSnapshot = await get(ref(database, `devices/${deviceId}/status/owner`));
  if (ownerSnapshot.val() !== uid) {
    throw new Error('Anda tidak memiliki akses ke perangkat ini.');
  }

  await set(ref(database, `devices/${deviceId}/control/power`), enabled);
};

export const deleteDevice = async (id: string) => {
  const database = getFirebaseDatabase();
  const deviceId = normalize(id);
  const uid = getFirebaseAuth().currentUser?.uid;
  if (!uid) throw new Error('Silakan masuk untuk menghapus perangkat.');

  const deviceRef = ref(database, `devices/${deviceId}`);
  const deviceSnapshot = await get(deviceRef);
  if (!deviceSnapshot.exists() || deviceSnapshot.child('status/owner').val() !== uid) {
    throw new Error('Anda tidak memiliki akses ke perangkat ini.');
  }
  await remove(deviceRef);

  const storedDevices = await AsyncStorage.getItem(DEVICES_KEY);
  const devices = storedDevices ? JSON.parse(storedDevices) as DeviceRecord[] : [];
  await AsyncStorage.setItem(
    DEVICES_KEY,
    JSON.stringify(devices.filter((device) => normalize(device.id) !== deviceId)),
  );
};