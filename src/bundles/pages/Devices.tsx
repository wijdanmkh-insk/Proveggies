import { useFocusEffect } from 'expo-router';
import { ArrowLeft, ChevronLeft, ChevronRight, Search, Trash2 } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { deleteDevice, DeviceDashboard, DeviceRecord, readDeviceDashboard, readDevices, setDevicePower } from '../../services/deviceService';
import { theme } from '../constants/theme';
import Template from './Template';

export default function Devices() {
  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [deviceListError, setDeviceListError] = useState('');
  const [deviceListLoading, setDeviceListLoading] = useState(false);
  const [deviceLoadAttempt, setDeviceLoadAttempt] = useState(0);
  const [selectedDevice, setSelectedDevice] = useState<DeviceRecord | null>(null);
  const [dashboard, setDashboard] = useState<DeviceDashboard>({});
  const [deviceSearch, setDeviceSearch] = useState('');
  const [devicePage, setDevicePage] = useState(0);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [powerUpdating, setPowerUpdating] = useState(false);
  const [deletingDevice, setDeletingDevice] = useState(false);
  const [deviceActionError, setDeviceActionError] = useState('');
  const devicesPerPage = 7;
  const matchingDevices = devices.filter((device) => matchesDeviceSearch(device, deviceSearch));
  const devicePageCount = Math.ceil(matchingDevices.length / devicesPerPage);
  const visibleDevices = matchingDevices.slice(devicePage * devicesPerPage, (devicePage + 1) * devicesPerPage);

  useEffect(() => {
    setDevicePage(0);
  }, [deviceSearch]);

  useEffect(() => {
    if (devicePageCount > 0 && devicePage >= devicePageCount) {
      setDevicePage(devicePageCount - 1);
    }
  }, [devicePage, devicePageCount]);

  const handlePowerChange = async (enabled: boolean) => {
    if (!selectedDevice) return;

    const previousPower = dashboard.control?.power ?? false;
    setPowerUpdating(true);
    setDeviceActionError('');
    setDashboard((current) => ({
      ...current,
      control: { ...current.control, power: enabled },
    }));

    try {
      await setDevicePower(selectedDevice.id, enabled);
    } catch (error) {
      setDashboard((current) => ({
        ...current,
        control: { ...current.control, power: previousPower },
      }));
      setDeviceActionError(error instanceof Error ? error.message : 'Perintah daya gagal dikirim.');
    } finally {
      setPowerUpdating(false);
    }
  };

  const performDeleteDevice = async (device: DeviceRecord) => {
    setDeletingDevice(true);
    setDeviceActionError('');
    try {
      await deleteDevice(device.id);
      setDevices((currentDevices) => currentDevices.filter((item) => item.id !== device.id));
      setSelectedDevice(null);
      setDashboard({});
    } catch (error) {
      setDeviceActionError(error instanceof Error ? error.message : 'Perangkat gagal dihapus.');
    } finally {
      setDeletingDevice(false);
    }
  };

  const confirmDeleteDevice = (device: DeviceRecord) => {
    Alert.alert('Hapus perangkat', 'Apakah anda ingin menghapus perangkat ini?', [
      { text: 'Tidak', style: 'cancel' },
      { text: 'Ya, hapus', style: 'destructive', onPress: () => { void performDeleteDevice(device); } },
    ], { cancelable: true });
  };

  useFocusEffect(useCallback(() => {
    let active = true;
    const fetchDevices = async () => {
      setDeviceListLoading(true);
      setDeviceListError('');
      try {
        const storedDevices = await readDevices();
        if (active) setDevices(storedDevices);
      } catch (error) {
        if (!active) return;
        const message = error instanceof Error ? error.message : String(error);
        setDeviceListError(/permission_denied|permission denied/i.test(message)
          ? 'Firebase menolak akses daftar perangkat. Pastikan rules Realtime Database sudah dipublikasikan dan devices/{deviceID}/status/owner berisi UID akun yang sedang login.'
          : `Gagal memuat perangkat: ${message}`);
      } finally {
        if (active) setDeviceListLoading(false);
      }
    };

    void fetchDevices();
    return () => { active = false; };
  }, [deviceLoadAttempt]));

  useEffect(() => {
    if (selectedDevice && !devices.some((device) => device.id === selectedDevice.id)) {
      setSelectedDevice(null);
    }
  }, [devices, selectedDevice]);

  useEffect(() => {
    if (!selectedDevice) {
      setDashboard({});
      setDeviceActionError('');
      return;
    }

    let active = true;
    setLoadingDashboard(true);
    const fetchDashboard = async () => {
      try {
        const nextDashboard = await readDeviceDashboard(selectedDevice.id);
        if (!active) return;
        setDashboard((current) => ({
          ...nextDashboard,
          control: {
            ...current.control,
            ...nextDashboard.control,
            power: nextDashboard.control?.power ?? current.control?.power,
          },
        }));
      } catch {
        if (!active) return;
      } finally {
        if (active) setLoadingDashboard(false);
      }
    };

    void fetchDashboard();
    const interval = setInterval(() => {
      void fetchDashboard();
    }, 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [selectedDevice]);

  return (
    <Template>
      <View style={styles.greetings}>
        <View>
          <Text style={styles.title}>Devices</Text>
          <Text style={styles.subtitle}>Tambah, kelola, dan lihat perangkat disini</Text>
        </View>
      </View>

      <View style={styles.searchField}>
        <Search color={theme.colors.ninth} size={19} />
        <TextInput
          accessibilityLabel="Cari perangkat"
          value={deviceSearch}
          onChangeText={setDeviceSearch}
          placeholder="Cari nama atau Device ID"
          placeholderTextColor={theme.colors.ninth}
          autoCapitalize="none"
          style={styles.searchInput}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {selectedDevice ? (
          <DeviceCondition
            device={selectedDevice}
            dashboard={dashboard}
            loading={loadingDashboard}
            powerUpdating={powerUpdating}
            deleting={deletingDevice}
            actionError={deviceActionError}
            onPowerChange={handlePowerChange}
            onDelete={() => confirmDeleteDevice(selectedDevice)}
            onBack={() => setSelectedDevice(null)}
          />
        ) : (
          <View style={styles.search}>
            {deviceListError ? (
              <View style={styles.loadError}>
                <Text accessibilityRole="alert" style={styles.loadErrorText}>{deviceListError}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setDeviceLoadAttempt((attempt) => attempt + 1)}
                  style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
                >
                  <Text style={styles.retryText}>Coba lagi</Text>
                </Pressable>
              </View>
            ) : null}
            {devices.length === 0 ? (
              deviceListLoading ? (
                <Text style={styles.empty}>Memuat perangkat...</Text>
              ) : deviceListError ? null : (
                <Text style={styles.empty}>Belum ada perangkat yang terhubung ke akun ini.</Text>
              )
            ) : matchingDevices.length === 0 ? (
              <Text style={styles.empty}>Tidak ada perangkat yang cocok dengan pencarian.</Text>
            ) : (
              <>
                <View style={styles.list}>
                  {visibleDevices.map((device) => (
                    <Pressable key={device.id} onPress={() => setSelectedDevice(device)} style={({ pressed }) => [styles.deviceCard, pressed && styles.pressed]}>
                      <View>
                        <Text style={styles.deviceName}>{device.name}</Text>
                        <Text style={styles.deviceId}>{device.id}</Text>
                      </View>
                      <ChevronRight color={theme.colors.secondary} size={22} />
                    </Pressable>
                  ))}
                </View>
                {devicePageCount > 1 ? (
                  <View style={styles.pagination}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Halaman perangkat sebelumnya"
                      disabled={devicePage === 0}
                      onPress={() => setDevicePage((page) => page - 1)}
                      style={({ pressed }) => [styles.pageButton, pressed && styles.pressed, devicePage === 0 && styles.pageButtonDisabled]}
                    >
                      <ChevronLeft color={devicePage === 0 ? theme.colors.ninth : theme.colors.primary} size={20} />
                    </Pressable>
                    <Text style={styles.pageLabel}>{devicePage + 1} / {devicePageCount}</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Halaman perangkat berikutnya"
                      disabled={devicePage >= devicePageCount - 1}
                      onPress={() => setDevicePage((page) => page + 1)}
                      style={({ pressed }) => [styles.pageButton, pressed && styles.pressed, devicePage >= devicePageCount - 1 && styles.pageButtonDisabled]}
                    >
                      <ChevronRight color={devicePage >= devicePageCount - 1 ? theme.colors.ninth : theme.colors.primary} size={20} />
                    </Pressable>
                  </View>
                ) : null}
              </>
            )}
          </View>
        )}
      </ScrollView>
    </Template>
  );
}

function DeviceCondition({ device, dashboard, loading, powerUpdating, deleting, actionError, onPowerChange, onDelete, onBack }: {
  device: DeviceRecord;
  dashboard: DeviceDashboard;
  loading: boolean;
  powerUpdating: boolean;
  deleting: boolean;
  actionError: string;
  onPowerChange: (enabled: boolean) => void;
  onDelete: () => void;
  onBack: () => void;
}) {
  const [now, setNow] = useState(Date.now());
  const lastUpdate = toEpochMilliseconds(dashboard.status?.lastUpdate);
  const elapsedMs = lastUpdate === null ? null : Math.max(0, now - lastUpdate);
  const connectionStatus = elapsedMs === null
    ? 'Belum ada data'
    : elapsedMs > 1 * 60 * 1000
      ? 'Offline'
      : 'Online';

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityLabel="Kembali ke devices" onPress={onBack} style={styles.backButton}>
        <ArrowLeft color={theme.colors.primary} size={20} />
        <Text style={styles.backText}>Devices</Text>
      </Pressable>
      <Text style={styles.detailId}>{device.id}</Text>
      <View style={styles.deviceTitleRow}>
        <Text style={styles.detailTitle}>{device.name}</Text>
        <Switch
          accessibilityLabel="Kontrol daya perangkat"
          disabled={powerUpdating || deleting}
          value={dashboard.control?.power ?? false}
          onValueChange={onPowerChange}
          trackColor={{ false: theme.colors.ninth, true: theme.indicator.success }}
        />
      </View>
      <Text style={styles.powerCommand}>Perintah daya: {dashboard.control?.power ? 'ON' : 'OFF'}</Text>
      {loading ? <Text style={styles.loading}>Memuat data device...</Text> : null}
      {actionError ? <Text accessibilityRole="alert" style={styles.actionError}>{actionError}</Text> : null}
      <PowerSection title="Daya AC" values={[
        ['Tegangan', `${formatValue(dashboard.telemetry?.voltageAC)} V`],
        ['Arus', `${formatValue(dashboard.telemetry?.currentAC)} A`],
        ['Daya', `${formatValue(dashboard.telemetry?.power)} W`],
      ]} />
      <PowerSection title="Daya DC" values={[
        ['Tegangan', `${formatValue(dashboard.telemetry?.voltageDC)} V`],
        ['Arus', `${formatValue(dashboard.telemetry?.currentDC)} A`],
        ['Tekanan udara', `${formatValue(dashboard.telemetry?.airPressure)} Pa`],
      ]} />
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Lingkungan perangkat</Text>
        <View style={styles.metrics}>
          <Metric label="Suhu internal" value={`${formatValue(dashboard.telemetry?.internalTemp)} C`} />
          <Metric label="Kelembapan" value={`${formatValue(dashboard.telemetry?.internalHumidity)}%`} />
          <Metric label="Suhu ozon" value={`${formatValue(dashboard.telemetry?.ozoneTemperature)} C`} />
        </View>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Status perangkat</Text>
        <Text style={[styles.statusText, connectionStatus === 'Offline' ? styles.offlineStatus : styles.onlineStatus]}>
          Koneksi: {connectionStatus}
        </Text>
        <Text style={styles.statusText}>
          Last Update: {lastUpdate === null ? '--' : new Date(lastUpdate).toLocaleString('id-ID')}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={deleting || powerUpdating}
        onPress={onDelete}
        style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed, (deleting || powerUpdating) && styles.disabled]}
      >
        <Trash2 color={theme.indicator.error} size={18} />
        <Text style={styles.deleteButtonText}>{deleting ? 'Menghapus...' : 'Hapus perangkat'}</Text>
      </Pressable>
    </View>
  );
}

function formatValue(value: number | undefined) {
  return value === undefined ? '--' : String(value);
}

function toEpochMilliseconds(value: number | undefined) {
  if (value === undefined || !Number.isFinite(value) || value <= 0) return null;
  return value < 1_000_000_000_000 ? value * 1000 : value;
}

function PowerSection({ title, values }: { title: string; values: [string, string][] }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.metrics}>
        {values.map(([label, value]) => <Metric key={label} label={label} value={value} />)}
      </View>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <View style={styles.metric}><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>;
}

function matchesDeviceSearch(device: DeviceRecord, query: string) {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) return true;

  return [device.name, device.id].some((value) => fuzzyMatch(value.toLowerCase(), cleanQuery));
}

function fuzzyMatch(value: string, query: string) {
  if (value.includes(query)) return true;
  const threshold = query.length >= 8 ? 2 : 1;
  const normalizedValue = value.replace(/\s+/g, '');
  const minLength = Math.max(1, query.length - threshold);
  const maxLength = query.length + threshold;

  for (let length = minLength; length <= maxLength; length += 1) {
    for (let start = 0; start <= normalizedValue.length - length; start += 1) {
      if (editDistance(normalizedValue.slice(start, start + length), query) <= threshold) return true;
    }
  }

  return false;
}

function editDistance(left: string, right: string) {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = [leftIndex];
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      current[rightIndex] = Math.min(
        current[rightIndex - 1] + 1,
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + (left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1),
      );
    }
    previous = current;
  }

  return previous[right.length];
}

const styles = StyleSheet.create({
  greetings:{alignItems: 'flex-start', backgroundColor: theme.colors.primary, flexDirection: 'column', gap: 12, paddingHorizontal: 20, paddingTop: 80, paddingBottom: 40},
  search: {paddingHorizontal: 24, paddingVertical: 24, borderRadius: 100},
  content: { flexGrow: 1, padding: 24, paddingTop: 60 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between'},
  title: { color: theme.colors.seventh, fontFamily: theme.fontFamily, fontSize: 30, fontWeight: '700' },
  subtitle: { color: theme.colors.seventh, fontFamily: theme.fontFamily, fontSize: 14, marginTop: 8, maxWidth: 260 },
  searchField: { alignItems: 'center', backgroundColor: theme.colors.seventh, borderColor: theme.colors.sixth, borderRadius: 100, borderWidth: 1, flexDirection: 'row', gap: 10, marginTop: -20, paddingHorizontal: 12, marginHorizontal: 20 },
  searchInput: { color: theme.colors.eighth, flex: 1, fontFamily: theme.fontFamily, paddingVertical: 12 },
  empty: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 15, lineHeight: 22, marginTop: 48, textAlign: 'center', flex:1, justifyContent:'center', alignItems:'center' },
  loadError: { borderLeftColor: theme.indicator.error, borderLeftWidth: 3, marginTop: 24, paddingLeft: 12, paddingVertical: 8 },
  loadErrorText: { color: theme.indicator.error, fontFamily: theme.fontFamily, fontSize: 13, lineHeight: 20 },
  retryButton: { alignSelf: 'flex-start', marginTop: 10, paddingVertical: 6 },
  retryText: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 14, fontWeight: '700' },
  list: { gap: 12, marginTop: 28 },
  pagination: { alignItems: 'center', flexDirection: 'row', gap: 18, justifyContent: 'center', marginTop: 20 },
  pageButton: { alignItems: 'center', backgroundColor: theme.colors.sixth, borderRadius: theme.radius, height: 40, justifyContent: 'center', width: 44 },
  pageButtonDisabled: { opacity: 0.45 },
  pageLabel: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 13, fontWeight: '700', minWidth: 46, textAlign: 'center' },
  deviceCard: { alignItems: 'center', backgroundColor: theme.colors.sixth, borderRadius: theme.radius, flexDirection: 'row', justifyContent: 'space-between', padding: 18 },
  pressed: { opacity: 0.78 },
  deviceName: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 17, fontWeight: '700' },
  deviceId: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 12, marginTop: 6 },
  backButton: { alignItems: 'center', flexDirection: 'row', gap: 6, marginBottom: 28 },
  backText: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 14, fontWeight: '700' },
  detailId: { color: theme.colors.secondary, fontFamily: theme.fontFamily, fontSize: 12, fontWeight: '700', letterSpacing: 1.5 },
  detailTitle: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 28, fontWeight: '700', marginTop: 8 },
  deviceTitleRow: { alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
  powerCommand: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 13, marginTop: 4 },
  actionError: { color: theme.indicator.error, fontFamily: theme.fontFamily, fontSize: 13, marginTop: 12 },
  deleteButton: { alignItems: 'center', alignSelf: 'flex-start', borderColor: theme.indicator.error, borderRadius: theme.radius, borderWidth: 1, flexDirection: 'row', gap: 8, marginTop: 32, paddingHorizontal: 14, paddingVertical: 11 },
  deleteButtonText: { color: theme.indicator.error, fontFamily: theme.fontFamily, fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.5 },
  loading: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 13, marginTop: 12 },
  statusText: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 14, marginBottom: 6 },
  onlineStatus: { color: theme.indicator.success },
  offlineStatus: { color: theme.indicator.error },
  section: { marginTop: 28 },
  sectionTitle: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 18, fontWeight: '700', marginBottom: 12 },
  metrics: { flexDirection: 'row', gap: 10 },
  metric: { backgroundColor: theme.colors.sixth, borderRadius: theme.radius, flex: 1, padding: 16 },
  metricLabel: { color: theme.colors.secondary, fontFamily: theme.fontFamily, fontSize: 12, fontWeight: '700' },
  metricValue: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 20, fontWeight: '700', marginTop: 10 },
});