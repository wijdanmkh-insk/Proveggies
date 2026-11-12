import { router } from 'expo-router';
import { deleteUser, signOut, updateProfile } from 'firebase/auth';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Template from './Template';
import { auth } from '../services/firebaseConfig';
import { DesignRules } from '../constants/theme';

export default function Settings() {
  const user = auth.currentUser;
  const [fullName, setFullName] = useState(user?.displayName ?? 'Wijdan');
  const [username, setUsername] = useState(user?.email?.split('@')[0] ?? 'proveggies-user');
  const [saving, setSaving] = useState(false);

  const saveProfile = async () => {
    if (!user) {
      Alert.alert('Belum masuk', 'Silakan masuk terlebih dahulu untuk menyimpan profil.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile(user, { displayName: fullName });
      Alert.alert('Tersimpan', `Profil ${username} berhasil diperbarui.`);
    } catch {
      Alert.alert('Gagal menyimpan', 'Profil belum dapat diperbarui.');
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = () => {
    if (!user) {
      Alert.alert('Belum masuk', 'Tidak ada akun aktif untuk dihapus.');
      return;
    }
    Alert.alert('Hapus akun?', 'Data akun Firebase akan dihapus permanen.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus permanen', style: 'destructive', onPress: async () => {
        try {
          await deleteUser(user);
          router.replace('/');
        } catch {
          Alert.alert('Perlu masuk ulang', 'Firebase memerlukan autentikasi ulang sebelum akun dihapus.');
        }
      } },
    ]);
  };

  const logout = async () => {
    await signOut(auth);
    router.replace('/');
  };

  return (
    <Template>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>Preferensi akun</Text>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>Kelola identitas profil dan keamanan akunmu.</Text>

        <View style={styles.formCard}>
          <Field label="Full Name" value={fullName} onChangeText={setFullName} />
          <Field label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" />
          <View style={styles.readonlyField}><Text style={styles.label}>Email</Text><Text style={styles.readonlyValue}>{user?.email ?? 'akun@proveggies.com'}</Text></View>
          <Pressable onPress={saveProfile} style={styles.saveButton} disabled={saving}><Text style={styles.saveText}>{saving ? 'Menyimpan...' : 'Simpan profil'}</Text></Pressable>
        </View>

        <Text style={styles.sectionTitle}>Account</Text>
        <Pressable onPress={logout} style={styles.secondaryButton}><Text style={styles.secondaryText}>Keluar</Text></Pressable>
        <Pressable onPress={deleteAccount} style={styles.dangerButton}><Text style={styles.dangerText}>Hapus akun Firebase</Text></Pressable>
      </ScrollView>
    </Template>
  );
}

function Field({ label, value, onChangeText, autoCapitalize = 'words' }: { label: string; value: string; onChangeText: (value: string) => void; autoCapitalize?: 'none' | 'words' }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} autoCapitalize={autoCapitalize} style={styles.input} placeholderTextColor={DesignRules.colors.textMuted} /></View>;
}

const styles = StyleSheet.create({
  content: { padding: DesignRules.spacing.page, paddingBottom: DesignRules.spacing.section },
  eyebrow: { color: DesignRules.colors.primary, fontSize: DesignRules.typography.body, fontWeight: '800' },
  title: { marginTop: 4, color: DesignRules.colors.text, fontSize: DesignRules.typography.title, fontWeight: '900' },
  subtitle: { marginTop: 6, marginBottom: DesignRules.spacing.section, color: DesignRules.colors.textMuted, fontSize: DesignRules.typography.body, lineHeight: 21 },
  formCard: { padding: DesignRules.spacing.card, backgroundColor: DesignRules.colors.surface, borderWidth: DesignRules.borders.width, borderColor: DesignRules.colors.border, borderRadius: DesignRules.radius.medium },
  field: { marginBottom: DesignRules.spacing.card },
  label: { marginBottom: 6, color: DesignRules.colors.textMuted, fontSize: DesignRules.typography.caption, fontWeight: '800' },
  input: { paddingHorizontal: DesignRules.spacing.control, paddingVertical: DesignRules.spacing.control, color: DesignRules.colors.text, borderWidth: DesignRules.borders.width, borderColor: DesignRules.colors.border, borderRadius: DesignRules.radius.small },
  readonlyField: { paddingBottom: DesignRules.spacing.card, marginBottom: DesignRules.spacing.card, borderBottomWidth: DesignRules.borders.width, borderBottomColor: DesignRules.colors.surfaceMuted },
  readonlyValue: { color: DesignRules.colors.text, fontSize: DesignRules.typography.body },
  saveButton: { alignItems: 'center', paddingVertical: DesignRules.spacing.control, backgroundColor: DesignRules.colors.primary, borderRadius: DesignRules.radius.small },
  saveText: { color: DesignRules.colors.surface, fontWeight: '900' },
  sectionTitle: { marginTop: DesignRules.spacing.section, marginBottom: DesignRules.spacing.control, color: DesignRules.colors.text, fontSize: DesignRules.typography.heading, fontWeight: '900' },
  secondaryButton: { alignItems: 'center', paddingVertical: DesignRules.spacing.control, backgroundColor: DesignRules.colors.surfaceMuted, borderRadius: DesignRules.radius.small },
  secondaryText: { color: DesignRules.colors.primaryStrong, fontWeight: '900' },
  dangerButton: { alignItems: 'center', paddingVertical: DesignRules.spacing.control, marginTop: DesignRules.spacing.control, borderWidth: DesignRules.borders.width, borderColor: DesignRules.colors.danger, borderRadius: DesignRules.radius.small },
  dangerText: { color: DesignRules.colors.danger, fontWeight: '900' },
});
