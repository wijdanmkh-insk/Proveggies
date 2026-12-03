import { AlertTriangle, ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { readCurrentUser } from '../../services/authService';
import { DeviceRecord, DeviceWarning, WarningTelemetry, readDeviceWarningHistory, readDevices } from '../../services/deviceService';
import Clock from '../components/Greetings';
import { theme } from '../constants/theme';
import Template from './Template';

const warningSortOptions = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'oldest', label: 'Terlama' },
  { value: 'voltageAC', label: 'Tegangan AC' },
  { value: 'voltageDC', label: 'Tegangan DC' },
  { value: 'currentAC', label: 'Arus AC' },
  { value: 'currentDC', label: 'Arus DC' },
  { value: 'ozoneTemp', label: 'Suhu ozon' },
  { value: 'airPressure', label: 'Tekanan udara' },
  { value: 'internalTemp', label: 'Suhu ruangan' },
  { value: 'internalHumidity', label: 'Kelembapan ruangan' },
] as const;

type WarningSortValue = typeof warningSortOptions[number]['value'];
type DashboardWarning = DeviceWarning & { deviceId: string; deviceName: string };

export default function Dashboard() {
  const [profileName, setProfileName] = useState('');
  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [warnings, setWarnings] = useState<DashboardWarning[]>([]);
  const [warningsLoading, setWarningsLoading] = useState(false);
  const [warningsError, setWarningsError] = useState('');
  const [selectedWarning, setSelectedWarning] = useState<DashboardWarning | null>(null);
  const [warningSort, setWarningSort] = useState<WarningSortValue>('newest');
  const [warningPage, setWarningPage] = useState(0);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const warningsPerPage = 7;
  const sortedWarnings = sortWarnings(warnings, warningSort);
  const warningPageCount = Math.ceil(sortedWarnings.length / warningsPerPage);
  const visibleWarnings = sortedWarnings.slice(warningPage * warningsPerPage, (warningPage + 1) * warningsPerPage);
  const selectedSortLabel = warningSortOptions.find((option) => option.value === warningSort)?.label ?? 'Terbaru';

  useEffect(() => {
    setWarningPage(0);
  }, [warningSort]);

  useEffect(() => {
    if (warningPageCount > 0 && warningPage >= warningPageCount) {
      setWarningPage(warningPageCount - 1);
    }
  }, [warningPage, warningPageCount]);
  const profilePhoto: string | undefined = undefined;
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    readCurrentUser().then((user) => {
      if (user) setProfileName(user.fullName);
    });
  }, []);

  useEffect(() => {
    if (devices.length === 0) {
      setWarnings([]);
      setWarningsError('');
      setWarningsLoading(false);
      return;
    }

    let active = true;
    const fetchWarnings = async () => {
      const results = await Promise.all(devices.map(async (device) => {
        try {
          const history = await readDeviceWarningHistory(device.id);
          return {
            warnings: history.map((warning) => ({
              ...warning,
              id: `${device.id}:${warning.id}`,
              deviceId: device.id,
              deviceName: device.name,
            })),
            failed: false,
          };
        } catch {
          return { warnings: [], failed: true };
        }
      }));

      if (active) {
        const failedCount = results.filter((result) => result.failed).length;
        setWarnings(results.flatMap((result) => result.warnings));
        setWarningsError(failedCount > 0
          ? `Riwayat peringatan gagal dimuat untuk ${failedCount} dari ${devices.length} perangkat.`
          : '');
        setWarningsLoading(false);
      }
    };

    setWarningsLoading(true);
    setWarningsError('');
    fetchWarnings();
    const interval = setInterval(fetchWarnings, 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [devices]);

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;
    let interval: ReturnType<typeof setInterval> | undefined;

    const fetchDevices = async () => {
      try {
        const ownedDevices = await readDevices();
        if (!active) return;
        setDevices((currentDevices) => areDeviceListsEqual(currentDevices, ownedDevices) ? currentDevices : ownedDevices);
      } catch {
        return;
      }
    };

    fetchDevices();
    interval = setInterval(fetchDevices, 5000);

    return () => {
      active = false;
      if (interval) clearInterval(interval);
    };
  }, []);

  const hour = time.getHours();
  const greetingBackground = hour >= 4 && hour < 15
    ? theme.colors.primary
    : hour >= 15 && hour < 18
      ? theme.colors.tertiary
      : hour >= 18 || hour < 4
        ? theme.colors.primary
        : theme.colors.sixth;

  return (
    <Template>
      <View style={styles.screen}>
        <View style={[styles.greetings, { backgroundColor: greetingBackground }]}>
            <View style={styles.profileAvatar}>
              {profilePhoto ? (
                <Image source={{ uri: profilePhoto }} style={styles.profileImage} />
              ) : (
                <Text style={styles.profileInitials}>
                  {(profileName || 'Pengguna').split(' ').map((name) => name[0]).join('').slice(0, 2).toUpperCase()}
                </Text>
              )}
            </View>
            <Clock fullName={profileName || 'Pengguna'} />
        </View>

        <View style={styles.notifications}>
          <View style={styles.notificationHeading}>
            <View style={styles.notificationHeadingText}>
              <Text style={styles.notificationTitle}>Peringatan perangkat</Text>
              <Text style={styles.notificationSubtitle}>
                {devices.length > 0 ? `${devices.length} perangkat dipantau` : 'Belum ada perangkat aktif'}
              </Text>
            </View>
            <View style={styles.notificationActions}>
              <View style={styles.warningCount}>
                <Text style={styles.warningCountText}>{warnings.length}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Urutkan warning, saat ini ${selectedSortLabel}`}
                onPress={() => setSortModalVisible(true)}
                style={({ pressed }) => [styles.sortButton, pressed && styles.warningItemPressed]}
              >
                <SlidersHorizontal color={theme.colors.primary} size={18} />
                <Text numberOfLines={1} style={styles.sortButtonText}>{selectedSortLabel}</Text>
              </Pressable>
            </View>
          </View>

          {devices.length === 0 ? (
            <Text style={styles.notificationMessage}>Tambahkan perangkat untuk melihat riwayat peringatannya.</Text>
          ) : warningsLoading && warnings.length === 0 ? (
            <Text style={styles.notificationMessage}>Memuat riwayat peringatan...</Text>
          ) : warningsError && warnings.length === 0 ? (
            <Text accessibilityRole="alert" style={styles.notificationError}>{warningsError}</Text>
          ) : warnings.length === 0 ? (
            <View style={styles.allClear}>
              <Text style={styles.allClearTitle}>Tidak ada peringatan</Text>
              <Text style={styles.allClearNote}>Belum ada data di luar batas normal.</Text>
            </View>
          ) : (
            <>
              {warningsError ? <Text style={styles.notificationError}>{warningsError}</Text> : null}
              <ScrollView nestedScrollEnabled style={styles.warningList}>
                {visibleWarnings.map((warning) => (
                  <Pressable
                    key={warning.id}
                    accessibilityRole="button"
                    onPress={() => setSelectedWarning(warning)}
                    style={({ pressed }) => [styles.warningItem, pressed && styles.warningItemPressed]}
                  >
                    <View style={styles.warningItemIcon}>
                      <AlertTriangle color={theme.indicator.error} size={19} />
                    </View>
                    <View style={styles.warningItemContent}>
                      <Text style={styles.warningItemTitle} numberOfLines={1}>{warning.issues[0]?.title ?? 'Peringatan perangkat'}</Text>
                      <Text style={styles.warningItemMeta} numberOfLines={1}>{warning.deviceName} · {warning.deviceId}</Text>
                      <Text style={styles.warningItemMeta}>
                        {formatWarningTime(warning.timestamp)} · {warning.issues.length} kondisi
                      </Text>
                      {warning.issues.length > 1 ? (
                        <Text style={styles.warningMore} numberOfLines={1}>+{warning.issues.length - 1} peringatan lainnya</Text>
                      ) : null}
                    </View>
                    <ChevronRight color={theme.colors.ninth} size={19} />
                  </Pressable>
                ))}
              </ScrollView>
              {warningPageCount > 1 ? (
                <View style={styles.pagination}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Peringatan sebelumnya"
                    disabled={warningPage === 0}
                    onPress={() => setWarningPage((page) => page - 1)}
                    style={({ pressed }) => [styles.pageButton, pressed && styles.warningItemPressed, warningPage === 0 && styles.pageButtonDisabled]}
                  >
                    <ChevronLeft color={warningPage === 0 ? theme.colors.ninth : theme.colors.primary} size={20} />
                  </Pressable>
                  <Text style={styles.pageLabel}>{warningPage + 1} / {warningPageCount}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Peringatan berikutnya"
                    disabled={warningPage >= warningPageCount - 1}
                    onPress={() => setWarningPage((page) => page + 1)}
                    style={({ pressed }) => [styles.pageButton, pressed && styles.warningItemPressed, warningPage >= warningPageCount - 1 && styles.pageButtonDisabled]}
                  >
                    <ChevronRight color={warningPage >= warningPageCount - 1 ? theme.colors.ninth : theme.colors.primary} size={20} />
                  </Pressable>
                </View>
              ) : null}
            </>
          )}
        </View>
      </View>

      <Modal
        animationType="slide"
        onRequestClose={() => setSelectedWarning(null)}
        transparent
        visible={selectedWarning !== null}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.detailModal}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderText}>
                <Text style={styles.modalTitle}>Detail peringatan</Text>
                {selectedWarning ? <Text style={styles.modalTimestamp}>{formatWarningTime(selectedWarning.timestamp)}</Text> : null}
                {selectedWarning ? <Text style={styles.modalTimestamp}>{selectedWarning.deviceName} · {selectedWarning.deviceId}</Text> : null}
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Tutup detail" onPress={() => setSelectedWarning(null)} style={styles.closeButton}>
                <X color={theme.colors.primary} size={20} />
              </Pressable>
            </View>
            {selectedWarning ? (
              <ScrollView contentContainerStyle={styles.modalContent}>
                <Text style={styles.detailSectionTitle}>Ringkasan kondisi</Text>
                {selectedWarning.issues.map((issue) => (
                  <View key={issue.title} style={styles.issueDetail}>
                    <View style={styles.issueTitleRow}>
                      <Text style={styles.issueTitle}>{issue.title}</Text>
                      <Text style={styles.issueReading}>{issue.reading}</Text>
                    </View>
                    <Text style={styles.issueSummary}>{issue.summary}</Text>
                    <Text style={styles.actionLabel}>Tindakan yang disarankan</Text>
                    <Text style={styles.issueAction}>{issue.action}</Text>
                  </View>
                ))}

                <Text style={styles.detailSectionTitle}>Data saat peringatan</Text>
                <View style={styles.telemetryGrid}>
                  <TelemetryValue label="Tegangan AC" value={selectedWarning.telemetry.voltageAC} unit=" V" />
                  <TelemetryValue label="Tegangan DC" value={selectedWarning.telemetry.voltageDC} unit=" V" />
                  <TelemetryValue label="Arus AC" value={selectedWarning.telemetry.currentAC} unit=" A" />
                  <TelemetryValue label="Arus DC" value={selectedWarning.telemetry.currentDC} unit=" A" />
                  <TelemetryValue label="Suhu internal" value={selectedWarning.telemetry.internalTemp} unit=" °C" />
                  <TelemetryValue label="Suhu ozon" value={selectedWarning.telemetry.ozoneTemp} unit=" °C" />
                  <TelemetryValue label="Kelembapan" value={selectedWarning.telemetry.internalHumidity} unit="%" />
                  <TelemetryValue label="Tekanan udara" value={selectedWarning.telemetry.airPressure} unit=" kPa" />
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={() => setSortModalVisible(false)}
        transparent
        visible={sortModalVisible}
      >
        <Pressable style={styles.sortBackdrop} onPress={() => setSortModalVisible(false)}>
          <View style={styles.sortMenu}>
            <Text style={styles.sortMenuTitle}>Urutkan peringatan</Text>
            <ScrollView style={styles.sortOptionsList}>
              {warningSortOptions.map((option) => (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  onPress={() => {
                    setWarningSort(option.value);
                    setSortModalVisible(false);
                  }}
                  style={styles.sortOption}
                >
                  <Text style={[styles.sortOptionText, warningSort === option.value && styles.sortOptionSelected]}>
                    {option.label}
                  </Text>
                  {warningSort === option.value ? <Text style={styles.selectedMark}>Terpilih</Text> : null}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </Template>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: theme.colors.fourth, flex: 1 },
  greetings:{color:theme.colors.seventh, alignItems: 'center', flexDirection: 'row', gap: 12, marginBottom: 20, paddingHorizontal: 20, paddingTop: 80, paddingBottom: 40},
  profileAvatar: { alignItems: 'center', backgroundColor: theme.colors.tertiary, borderColor: theme.colors.fourth, borderRadius: 28, borderWidth: 3, height: 56, justifyContent: 'center', overflow: 'hidden', width: 56 },
  profileImage: { height: '100%', width: '100%' },
  profileInitials: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 18, fontWeight: '700' },
  content: { flex: 1, padding: 24, paddingTop: 72 },
  warningCard: { alignItems: 'center', backgroundColor: theme.colors.sixth, borderLeftColor: theme.indicator.error, borderRadius: theme.radius, flexDirection: 'row', gap: 12, padding: 16 },
  warningIcon: { alignItems: 'center', backgroundColor: theme.colors.fourth, borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  warningText: { flex: 1 },
  warningLabel: { color: theme.indicator.error, fontFamily: theme.fontFamily, fontSize: theme.text.label, fontWeight: '700', letterSpacing: 1 },
  warningValue: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: theme.text.value, fontWeight: '700', marginTop: 5 },
  warningNote: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: theme.text.note, marginTop: 4 },
  metrics: { flexDirection: 'row', gap: 12, marginTop: 16 },
  metricCard: { backgroundColor: theme.colors.sixth, borderRadius: theme.radius, flex: 1, padding: 16 },
  metricLabel: { color: theme.colors.secondary, fontFamily: theme.fontFamily, fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  metricValue: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 24, fontWeight: '700', marginTop: 12 },
  metricNote: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 11, marginTop: 4 },
  kicker: { color: theme.colors.secondary, fontFamily: theme.fontFamily, fontSize: 10, fontWeight: '700', letterSpacing: 2 },
  title: { color: theme.colors.seventh, fontFamily: theme.fontFamily, fontSize: 30, fontWeight: '700', marginTop: 10 },
  subtitle: { color: theme.colors.seventh, fontFamily: theme.fontFamily, fontSize: 16, marginTop: 8 },
  summary: { backgroundColor: theme.colors.sixth, borderLeftColor: theme.colors.tertiary, borderLeftWidth: 6, marginTop: 40, padding: 20 },
  summaryLabel: { color: theme.colors.secondary, fontFamily: theme.fontFamily, fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  summaryValue: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 20, fontWeight: '700', marginTop: 10 },
  summaryNote: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 13, marginTop: 8 },
  notifications: { backgroundColor: theme.colors.fourth, flex: 1, paddingHorizontal: 20, paddingBottom: 20, marginTop:-40, borderRadius: theme.radiusLg, marginHorizontal: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3, marginBottom: 20 },
  notificationHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14, marginTop: 20 },
  notificationHeadingText: { flex: 1 },
  notificationTitle: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 20, fontWeight: '700' },
  notificationSubtitle: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 13, marginTop: 3 },
  warningCount: { alignItems: 'center', backgroundColor: theme.indicator.error, borderRadius: 16, height: 32, justifyContent: 'center', minWidth: 32, paddingHorizontal: 8 },
  warningCountText: { color: theme.colors.fourth, fontFamily: theme.fontFamily, fontSize: 14, fontWeight: '700' },
  notificationActions: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  sortButton: { alignItems: 'center', backgroundColor: theme.colors.sixth, borderRadius: theme.radius, flexDirection: 'row', gap: 6, height: 38, justifyContent: 'center', maxWidth: 132, paddingHorizontal: 8 },
  sortButtonText: { color: theme.colors.primary, flexShrink: 1, fontFamily: theme.fontFamily, fontSize: 11, fontWeight: '700' },
  warningList: { flexGrow: 0, maxHeight: 500 },
  pagination: { alignItems: 'center', flexDirection: 'row', gap: 18, justifyContent: 'center', paddingTop: 10 },
  pageButton: { alignItems: 'center', backgroundColor: theme.colors.sixth, borderRadius: theme.radius, height: 38, justifyContent: 'center', width: 42 },
  pageButtonDisabled: { opacity: 0.45 },
  pageLabel: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 13, fontWeight: '700', minWidth: 48, textAlign: 'center' },
  warningItem: { alignItems: 'center', borderBottomColor: theme.colors.sixth, borderBottomWidth: 1, flexDirection: 'row', gap: 12, minHeight: 72, paddingVertical: 12 },
  warningItemPressed: { opacity: 0.65 },
  warningItemIcon: { alignItems: 'center', backgroundColor: '#fbe9e9', borderRadius: 20, height: 38, justifyContent: 'center', width: 38 },
  warningItemContent: { flex: 1 },
  warningItemTitle: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 14, fontWeight: '700' },
  warningItemMeta: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 12, marginTop: 4 },
  warningMore: { color: theme.indicator.error, fontFamily: theme.fontFamily, fontSize: 11, marginTop: 3 },
  notificationMessage: { flex:1, color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 14, lineHeight: 21, paddingVertical: 16, textAlign:'center', justifyContent:'center', alignItems:'center' },
  notificationError: { color: theme.indicator.error, fontFamily: theme.fontFamily, fontSize: 13, lineHeight: 20, paddingVertical: 16 },
  allClear: { borderLeftColor: theme.indicator.success, borderLeftWidth: 3, paddingHorizontal: 14, paddingVertical: 12 },
  allClearTitle: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 15, fontWeight: '700' },
  allClearNote: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 13, marginTop: 4 },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  detailModal: { backgroundColor: theme.colors.fourth, borderTopLeftRadius: theme.radiusLg, borderTopRightRadius: theme.radiusLg, maxHeight: '85%', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 28 },
  modalHeader: { alignItems: 'center', borderBottomColor: theme.colors.sixth, borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 14 },
  modalHeaderText: { flex: 1 },
  modalTitle: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 20, fontWeight: '700' },
  modalTimestamp: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 12, marginTop: 4 },
  closeButton: { alignItems: 'center', height: 40, justifyContent: 'center', width: 40 },
  modalContent: { paddingBottom: 10 },
  detailSectionTitle: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 16, fontWeight: '700', marginTop: 18, marginBottom: 10 },
  issueDetail: { borderLeftColor: theme.indicator.error, borderLeftWidth: 3, marginBottom: 12, paddingLeft: 12, paddingVertical: 4 },
  issueTitleRow: { alignItems: 'flex-start', flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
  issueTitle: { color: theme.colors.primary, flex: 1, fontFamily: theme.fontFamily, fontSize: 14, fontWeight: '700' },
  issueReading: { color: theme.indicator.error, fontFamily: theme.fontFamily, fontSize: 13, fontWeight: '700' },
  issueSummary: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 13, lineHeight: 19, marginTop: 6 },
  actionLabel: { color: theme.colors.secondary, fontFamily: theme.fontFamily, fontSize: 12, fontWeight: '700', marginTop: 9 },
  issueAction: { color: theme.colors.eighth, fontFamily: theme.fontFamily, fontSize: 13, lineHeight: 19, marginTop: 3 },
  telemetryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  telemetryValue: { backgroundColor: theme.colors.sixth, borderRadius: theme.radius, flexBasis: '48%', flexGrow: 1, padding: 11 },
  telemetryLabel: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 11 },
  telemetryReading: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 15, fontWeight: '700', marginTop: 5 },
  sortBackdrop: { alignItems: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)', flex: 1, justifyContent: 'flex-start', paddingHorizontal: 16, paddingTop: 120 },
  sortMenu: { backgroundColor: theme.colors.fourth, borderRadius: theme.radius, maxHeight: '70%', paddingHorizontal: 16, paddingTop: 16, width: '100%' },
  sortMenuTitle: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 17, fontWeight: '700', paddingBottom: 10 },
  sortOptionsList: { flexGrow: 0 },
  sortOption: { alignItems: 'center', borderTopColor: theme.colors.sixth, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', minHeight: 46 },
  sortOptionText: { color: theme.colors.eighth, fontFamily: theme.fontFamily, fontSize: 14 },
  sortOptionSelected: { color: theme.colors.secondary, fontWeight: '700' },
  selectedMark: { color: theme.colors.secondary, fontFamily: theme.fontFamily, fontSize: 11, fontWeight: '700' },
});

function formatMetric(value: number | undefined, unit: string) {
  return value === undefined ? '--' : `${value}${unit}`;
}

function formatWarningTime(timestamp: number) {
  const milliseconds = timestamp < 1_000_000_000_000 ? timestamp * 1000 : timestamp;
  return new Date(milliseconds).toLocaleString('id-ID');
}

function TelemetryValue({ label, value, unit }: { label: string; value: number | undefined; unit: string }) {
  return (
    <View style={styles.telemetryValue}>
      <Text style={styles.telemetryLabel}>{label}</Text>
      <Text style={styles.telemetryReading}>{formatMetric(value, unit)}</Text>
    </View>
  );
}

function sortWarnings(warnings: DashboardWarning[], sort: WarningSortValue) {
  const sorted = [...warnings];
  if (sort === 'newest') return sorted.sort((left, right) => right.timestamp - left.timestamp);
  if (sort === 'oldest') return sorted.sort((left, right) => left.timestamp - right.timestamp);

  const metric = sort as keyof WarningTelemetry;
  return sorted.sort((left, right) => {
    const leftValue = left.telemetry[metric];
    const rightValue = right.telemetry[metric];
    if (leftValue === undefined) return rightValue === undefined ? right.timestamp - left.timestamp : 1;
    if (rightValue === undefined) return -1;
    return warningSeverity(metric, rightValue) - warningSeverity(metric, leftValue)
      || right.timestamp - left.timestamp;
  });
}

function areDeviceListsEqual(left: DeviceRecord[], right: DeviceRecord[]) {
  return left.length === right.length
    && left.every((device, index) => device.id === right[index]?.id && device.name === right[index]?.name);
}

function warningSeverity(metric: keyof WarningTelemetry, value: number) {
  switch (metric) {
    case 'voltageAC':
      return Math.max(220 - value, value - 236, 0);
    case 'currentAC':
      return Math.max(value - 8, 0);
    case 'internalTemp':
      return Math.max(value - 45, 0);
    case 'ozoneTemp':
      return Math.max(value - 38, 0);
    case 'internalHumidity':
      return Math.max(value - 82, 0);
    case 'airPressure':
      return Math.max(97 - value, value - 104.5, 0);
    case 'voltageDC':
    case 'currentDC':
      return Math.abs(value);
  }
}
