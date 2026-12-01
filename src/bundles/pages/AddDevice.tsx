import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { addDevice } from '../../services/deviceService';
import Buttons from '../components/Buttons';
import Form from '../components/Form';
import { theme } from '../constants/theme';
import Template from './Template';

export default function AddDevice() {
  const [name, setName] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [warning, setWarning] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim() || !deviceId.trim()) {
      setWarning('Nama device dan Device ID wajib diisi.');
      return;
    }

    setWarning('');
    setLoading(true);
    try {
      await addDevice(name, deviceId);
      router.replace('/pages/devices');
    } catch (error) {
      setWarning(error instanceof Error ? error.message : 'Device gagal ditambahkan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Template>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.heading}>
            <Text style={styles.kicker}>DEVICES</Text>
            <Text style={styles.title}>Tambah device</Text>
            <Text style={styles.subtitle}>Hubungkan perangkat dari Access Point ke sistem.</Text>
          </View>
          <Form warning={warning}>
            <Text style={styles.formTitle}>Detail device</Text>
            <View style={styles.field}>
              <Text style={styles.label}>Nama device</Text>
              <TextInput value={name} onChangeText={setName} placeholder="Nama device" placeholderTextColor={theme.colors.ninth} style={styles.input} />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Device ID</Text>
              <TextInput value={deviceId} onChangeText={setDeviceId} autoCapitalize="characters" placeholder="Device ID dari Access Point" placeholderTextColor={theme.colors.ninth} style={styles.input} />
            </View>
            <Buttons label={loading ? 'Menyimpan...' : 'Simpan'} onPress={handleSubmit} disabled={loading} />
          </Form>
        </ScrollView>
      </KeyboardAvoidingView>
    </Template>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  heading: { marginBottom: 24 },
  kicker: { color: theme.colors.secondary, fontFamily: theme.fontFamily, fontSize: 12, fontWeight: '700', letterSpacing: 2, marginBottom: 12 },
  title: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 30, fontWeight: '700' },
  subtitle: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 16, marginTop: 8 },
  formTitle: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 20, fontWeight: '700', marginBottom: 4 },
  field: { gap: 6 },
  label: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 13, fontWeight: '700' },
  input: { backgroundColor: theme.colors.seventh, borderColor: theme.colors.secondary, borderRadius: theme.radius, borderWidth: 2, color: theme.colors.eighth, fontFamily: theme.fontFamily, paddingHorizontal: 12, paddingVertical: 10 },
});