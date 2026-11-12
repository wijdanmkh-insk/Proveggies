import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Template from './Template';
import TrendChart from '../components/ui/TrendChart';
import { DesignRules } from '../constants/theme';

export default function DeviceDetails() {
  const params = useLocalSearchParams<{ id?: string; name?: string }>();
  const [ozoneOn, setOzoneOn] = useState(true);
  const deviceId = params.id ?? 'PROVE-001';
  const deviceName = params.name ?? 'Mesin Ozon';

  const toggleOzone = () => {
    const nextState = !ozoneOn;
    setOzoneOn(nextState);
    Alert.alert('Perintah terkirim', `Mesin ozon sekarang diminta untuk ${nextState ? 'menyala' : 'mati'}.`);
  };

  return (
    <Template>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => router.back()} accessibilityLabel="Kembali ke Devices"><Text style={styles.back}>Kembali ke Devices</Text></Pressable>
        <Text style={styles.eyebrow}>{deviceId}</Text>
        <Text style={styles.title}>{deviceName}</Text>
        <Text style={styles.subtitle}>Tren sensor dan kendali jarak jauh perangkat.</Text>

        <View style={styles.ozoneCard}>
          <View>
            <Text style={styles.cardLabel}>Status mesin ozon</Text>
            <Text style={styles.ozoneStatus}>{ozoneOn ? 'ON' : 'OFF'}</Text>
          </View>
          <Pressable onPress={toggleOzone} style={[styles.toggle, ozoneOn ? styles.toggleOn : styles.toggleOff]} accessibilityLabel={ozoneOn ? 'Matikan mesin ozon' : 'Nyalakan mesin ozon'}>
            <Text style={styles.toggleText}>{ozoneOn ? 'Matikan' : 'Nyalakan'}</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Sistem ozon</Text>
        <View style={styles.numberRow}>
          <Metric label="Tekanan" value="3.2 bar" />
          <Metric label="Suhu tabung" value="36 C" />
        </View>

        <Text style={styles.sectionTitle}>Power baterai</Text>
        <TrendChart title="Tegangan baterai" values={[12.1, 12.3, 12.2, 12.5, 12.4, 12.6]} unit="V" color={DesignRules.colors.success} />
        <View style={styles.numberRow}><Metric label="Arus keluar" value="2.4 A" /><Metric label="Status baterai" value="Normal" /></View>

        <Text style={styles.sectionTitle}>Power inverter</Text>
        <TrendChart title="Tegangan AC" values={[218, 220, 219, 221, 220, 222]} unit="V" color={DesignRules.colors.primary} />
        <TrendChart title="Daya output" values={[380, 420, 400, 450, 430, 470]} unit="W" color={DesignRules.colors.accent} />
        <View style={styles.numberRow}><Metric label="Arus beban" value="1.9 A" /><Metric label="Frekuensi" value="50 Hz" /></View>

        <Text style={styles.sectionTitle}>Kondisi ruangan</Text>
        <TrendChart title="Suhu ruang box" values={[25, 26, 26, 27, 27, 28]} unit="C" color={DesignRules.colors.success} />
        <View style={styles.numberRow}><Metric label="Kelembapan" value="62%" /><Metric label="Kondisi box" value="Aman" /></View>
      </ScrollView>
    </Template>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <View style={styles.metric}><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  content: { padding: DesignRules.spacing.page, paddingBottom: DesignRules.spacing.section },
  back: { marginBottom: DesignRules.spacing.section, color: DesignRules.colors.primary, fontSize: DesignRules.typography.body, fontWeight: '800' },
  eyebrow: { color: DesignRules.colors.primary, fontSize: DesignRules.typography.caption, fontWeight: '800' },
  title: { marginTop: 4, color: DesignRules.colors.text, fontSize: DesignRules.typography.title, fontWeight: '900' },
  subtitle: { marginTop: 6, marginBottom: DesignRules.spacing.section, color: DesignRules.colors.textMuted, fontSize: DesignRules.typography.body },
  ozoneCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: DesignRules.spacing.card, marginBottom: DesignRules.spacing.section, backgroundColor: DesignRules.colors.surface, borderWidth: DesignRules.borders.strongWidth, borderColor: DesignRules.colors.primary, borderRadius: DesignRules.radius.medium },
  cardLabel: { color: DesignRules.colors.textMuted, fontSize: DesignRules.typography.caption },
  ozoneStatus: { marginTop: 4, color: DesignRules.colors.primaryStrong, fontSize: DesignRules.typography.heading, fontWeight: '900' },
  toggle: { paddingHorizontal: DesignRules.spacing.card, paddingVertical: DesignRules.spacing.control, borderRadius: DesignRules.radius.pill },
  toggleOn: { backgroundColor: DesignRules.colors.danger },
  toggleOff: { backgroundColor: DesignRules.colors.success },
  toggleText: { color: DesignRules.colors.surface, fontWeight: '800' },
  sectionTitle: { marginBottom: DesignRules.spacing.control, color: DesignRules.colors.text, fontSize: DesignRules.typography.heading, fontWeight: '900' },
  numberRow: { flexDirection: 'row', gap: DesignRules.spacing.control, marginBottom: DesignRules.spacing.section },
  metric: { flex: 1, padding: DesignRules.spacing.card, backgroundColor: DesignRules.colors.surface, borderWidth: DesignRules.borders.width, borderColor: DesignRules.colors.border, borderRadius: DesignRules.radius.medium },
  metricLabel: { color: DesignRules.colors.textMuted, fontSize: DesignRules.typography.caption },
  metricValue: { marginTop: 6, color: DesignRules.colors.text, fontSize: DesignRules.typography.body, fontWeight: '900' },
});
