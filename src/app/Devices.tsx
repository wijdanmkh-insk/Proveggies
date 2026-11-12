import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Template from './Template';
import { DesignRules } from '../constants/theme';

type Device = {
  id: string;
  name: string;
  location: string;
  online: boolean;
};

const initialDevices: Device[] = [
  { id: 'PROVE-001', name: 'Mesin Ozon Pabrik A', location: 'Box produksi 01', online: true },
  { id: 'PROVE-002', name: 'Mesin Ozon Gudang B', location: 'Box penyimpanan 02', online: false },
];

const validIds = ['PROVE-001', 'PROVE-002', 'PROVE-003', 'PROVE-004'];

export default function Devices() {
  const [devices, setDevices] = useState(initialDevices);
  const [modalVisible, setModalVisible] = useState(false);
  const [deviceId, setDeviceId] = useState('');

  const addDevice = () => {
    const normalizedId = deviceId.trim().toUpperCase();
    const matches = validIds.includes(normalizedId);
    const alreadyAdded = devices.some((device) => device.id === normalizedId);

    if (!matches) {
      Alert.alert('Device tidak cocok', 'Gunakan Device ID dummy yang valid, misalnya PROVE-003.');
      return;
    }
    if (alreadyAdded) {
      Alert.alert('Device sudah ada', 'Device ini sudah terdaftar di dalam list.');
      return;
    }

    setDevices((current) => [...current, {
      id: normalizedId,
      name: `Mesin Ozon ${normalizedId}`,
      location: 'Lokasi baru',
      online: true,
    }]);
    setDeviceId('');
    setModalVisible(false);
  };

  const removeDevice = (id: string) => {
    Alert.alert('Hapus device?', 'Device akan dihapus dari daftar perangkat.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => setDevices((current) => current.filter((device) => device.id !== id)) },
    ]);
  };

  return (
    <Template>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>Perangkat terhubung</Text>
            <Text style={styles.title}>Devices</Text>
          </View>
          <Text style={styles.count}>{devices.length} unit</Text>
        </View>

        <Text style={styles.helper}>Pilih perangkat untuk melihat tren sensor dan kontrol ozon.</Text>
        {devices.map((device) => (
          <Pressable key={device.id} style={styles.deviceCard} onPress={() => router.push({ pathname: '/DeviceDetails', params: { id: device.id, name: device.name } })}>
            <View style={styles.deviceMain}>
              <View style={[styles.statusDot, { backgroundColor: device.online ? DesignRules.colors.success : DesignRules.colors.textMuted }]} />
              <View>
                <Text style={styles.deviceName}>{device.name}</Text>
                <Text style={styles.deviceMeta}>{device.id} | {device.location}</Text>
              </View>
            </View>
            <Pressable onPress={() => removeDevice(device.id)} hitSlop={10} accessibilityLabel={`Hapus ${device.name}`}>
              <Text style={styles.deleteText}>Hapus</Text>
            </Pressable>
          </Pressable>
        ))}

        {devices.length === 0 && <Text style={styles.empty}>Belum ada perangkat. Tambahkan Device ID untuk memulai.</Text>}
      </ScrollView>

      <Pressable style={styles.addButton} onPress={() => setModalVisible(true)} accessibilityLabel="Tambah perangkat">
        <Text style={styles.addIcon}>+</Text>
        <Text style={styles.addLabel}>Tambah perangkat</Text>
      </Pressable>

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Tambah perangkat</Text>
            <Text style={styles.modalHelper}>Masukkan Device ID untuk uji kecocokan dummy.</Text>
            <TextInput value={deviceId} onChangeText={setDeviceId} autoCapitalize="characters" placeholder="Contoh: PROVE-003" placeholderTextColor={DesignRules.colors.textMuted} style={styles.input} />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setModalVisible(false)} style={styles.cancelButton}><Text style={styles.cancelText}>Batal</Text></Pressable>
              <Pressable onPress={addDevice} style={styles.confirmButton}><Text style={styles.confirmText}>Uji & tambah</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </Template>
  );
}

const styles = StyleSheet.create({
  content: { padding: DesignRules.spacing.page, paddingBottom: 110 },
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: DesignRules.spacing.control },
  eyebrow: { color: DesignRules.colors.primary, fontSize: DesignRules.typography.body, fontWeight: '800' },
  title: { marginTop: 4, color: DesignRules.colors.text, fontSize: DesignRules.typography.title, fontWeight: '900' },
  count: { color: DesignRules.colors.primary, fontSize: DesignRules.typography.body, fontWeight: '900' },
  helper: { marginBottom: DesignRules.spacing.section, color: DesignRules.colors.textMuted, fontSize: DesignRules.typography.body, lineHeight: 21 },
  deviceCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: DesignRules.spacing.card, marginBottom: DesignRules.spacing.control, backgroundColor: DesignRules.colors.surface, borderWidth: DesignRules.borders.width, borderColor: DesignRules.colors.border, borderRadius: DesignRules.radius.medium },
  deviceMain: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  statusDot: { width: 10, height: 10, marginRight: DesignRules.spacing.control, borderRadius: DesignRules.radius.pill },
  deviceName: { color: DesignRules.colors.text, fontSize: DesignRules.typography.body, fontWeight: '900' },
  deviceMeta: { marginTop: 4, color: DesignRules.colors.textMuted, fontSize: DesignRules.typography.caption },
  deleteText: { marginLeft: DesignRules.spacing.compact, color: DesignRules.colors.danger, fontSize: DesignRules.typography.caption, fontWeight: '800' },
  empty: { paddingVertical: DesignRules.spacing.section, color: DesignRules.colors.textMuted, textAlign: 'center' },
  addButton: { position: 'absolute', right: DesignRules.spacing.page, bottom: 86, flexDirection: 'row', alignItems: 'center', paddingHorizontal: DesignRules.spacing.control, paddingVertical: DesignRules.spacing.compact, backgroundColor: DesignRules.colors.primary, borderRadius: DesignRules.radius.pill, elevation: 5 },
  addIcon: { color: DesignRules.colors.surface, fontSize: 24, lineHeight: 26, fontWeight: '500' },
  addLabel: { marginLeft: 6, color: DesignRules.colors.surface, fontSize: DesignRules.typography.caption, fontWeight: '800' },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(23,50,34,0.35)' },
  modalCard: { padding: DesignRules.spacing.section, backgroundColor: DesignRules.colors.surface, borderTopLeftRadius: DesignRules.radius.large, borderTopRightRadius: DesignRules.radius.large },
  modalTitle: { color: DesignRules.colors.text, fontSize: DesignRules.typography.heading, fontWeight: '900' },
  modalHelper: { marginTop: 6, marginBottom: DesignRules.spacing.card, color: DesignRules.colors.textMuted, fontSize: DesignRules.typography.body },
  input: { paddingHorizontal: DesignRules.spacing.control, paddingVertical: DesignRules.spacing.control, color: DesignRules.colors.text, borderWidth: DesignRules.borders.width, borderColor: DesignRules.colors.border, borderRadius: DesignRules.radius.small },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: DesignRules.spacing.control, marginTop: DesignRules.spacing.card },
  cancelButton: { padding: DesignRules.spacing.control },
  cancelText: { color: DesignRules.colors.textMuted, fontWeight: '800' },
  confirmButton: { paddingHorizontal: DesignRules.spacing.card, paddingVertical: DesignRules.spacing.control, backgroundColor: DesignRules.colors.primary, borderRadius: DesignRules.radius.small },
  confirmText: { color: DesignRules.colors.surface, fontWeight: '800' },
});
