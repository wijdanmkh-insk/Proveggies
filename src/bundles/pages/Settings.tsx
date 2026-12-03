import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { Camera, Check, ChevronDown, ChevronRight, Clock, Copy, Eye, EyeOff, LogOut, Pencil, Trash2 } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { deleteCurrentUser, readCurrentUser, readCurrentUserUid, signOutCurrentUser, updateCurrentUser, updateCurrentUserPassword, UserRecord } from '../../services/authService';
import { theme } from '../constants/theme';
import Template from './Template';


const passwordMask = '••••••••••';

export default function Settings() {
  const [user, setUser] = useState<UserRecord | null>(null);
  const [userUid, setUserUid] = useState<string | null>(null);
  const [editing, setEditing] = useState<'fullName' | 'email' | 'password' | null>(null);
  const [draft, setDraft] = useState('');
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordWarning, setPasswordWarning] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  useEffect(() => {
    readCurrentUser().then(setUser);
    readCurrentUserUid().then(setUserUid).catch(() => setUserUid(null));
  }, []);

  const editField = (field: 'fullName' | 'email') => {
    setEditing(field);
    setDraft(user?.[field] ?? '');
  };

  const savePassword = async () => {
    if (newPassword.length < 8) {
      setPasswordWarning('Password minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordWarning('Konfirmasi password tidak sama.');
      return;
    }

    setPasswordWarning('');
    setSaving(true);
    try {
      const updatedUser = await updateCurrentUserPassword(newPassword);
      setUser(updatedUser);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordOpen(false);
    } catch (error) {
      setPasswordWarning(error instanceof Error ? error.message : 'Password gagal disimpan.');
    } finally {
      setSaving(false);
    }
  };

  const saveField = async () => {
    if (!editing || !draft.trim()) return;
    setSaving(true);
    try {
      const updatedUser = await updateCurrentUser({ [editing]: draft.trim() });
      setUser(updatedUser);
      setEditing(null);
      setDraft('');
    } catch (error) {
      Alert.alert('Tidak dapat menyimpan', error instanceof Error ? error.message : 'Perubahan gagal disimpan.');
    } finally {
      setSaving(false);
    }
  };

  const choosePhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Izin galeri diperlukan', 'Izinkan akses galeri untuk mengganti foto profil.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      try {
        const updatedUser = await updateCurrentUser({ profilePhoto: result.assets[0].uri });
        setUser(updatedUser);
      } catch (error) {
        Alert.alert('Tidak dapat menyimpan foto', error instanceof Error ? error.message : 'Foto gagal disimpan.');
      }
    }
  };

  const deleteAccount = () => {
    Alert.alert('Hapus akun?', 'Semua data akun akan dihapus dan tindakan ini tidak dapat dibatalkan.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus akun', style: 'destructive', onPress: async () => {
        try {
          await deleteCurrentUser();
          router.replace('/');
        } catch (error) {
          Alert.alert('Akun belum dihapus', error instanceof Error ? error.message : 'Penghapusan akun gagal.');
        }
      } },
    ]);
  };

  const handleCopyUid = async () => {
    if (!userUid) return;

    try {
      await Clipboard.setStringAsync(userUid);
      setCopied(true);

      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      Alert.alert('Tidak dapat menyalin UID', 'Silakan coba lagi.');
    }
  };

  const logout = () => {
    Alert.alert('Keluar dari akun?', 'Anda perlu masuk kembali untuk menggunakan akun ini.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: async () => {
        try {
          await signOutCurrentUser();
          router.replace('/auth/sign-in');
        } catch (error) {
          Alert.alert('Tidak dapat keluar', error instanceof Error ? error.message : 'Logout gagal. Coba lagi.');
        }
      } },
    ]);
  };

  return (
    <Template>
      <View style={[styles.greetings]}>
            <Text style={styles.title}>Settings</Text>
            <Text style={styles.subtitle}>Kelola akun dan bantuan untuk aplikasi.</Text>
      </View>

      <Pressable onPress={choosePhoto} style={styles.profileRow} accessibilityLabel="Edit foto profil">
        <View style={styles.avatar}>
          {user?.profilePhoto ? <Image source={{ uri: user.profilePhoto }} style={styles.avatarImage} /> : <Text style={styles.avatarText}>{user?.fullName?.slice(0, 1).toUpperCase() ?? '?'}</Text>}
          <View style={styles.camera}><Camera color={theme.colors.fourth} size={13} /></View>
        </View>
        <View style={styles.profileCopy}><Text style={styles.profileName}>{user?.fullName ?? 'Pengguna'}</Text><Text style={styles.profileHint}>Tekan foto untuk mengganti</Text></View>
      </Pressable>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <AccountField label="Nama lengkap" value={user?.fullName ?? ''} field="fullName" editing={editing} draft={draft} onEdit={editField} onChange={setDraft} onSave={saveField} saving={saving} />
          <AccountField label="Email" value={user?.email ?? ''} field="email" editing={editing} draft={draft} onEdit={editField} onChange={setDraft} onSave={saveField} saving={saving} />
          <View style={styles.fieldRow}>
            <Pressable onPress={() => { setPasswordOpen((open) => !open); setPasswordWarning(''); }} style={styles.passwordHeader} accessibilityRole="button" accessibilityLabel="Buka pengaturan password">
              <View><Text style={styles.fieldLabel}>Password</Text><Text style={styles.fieldValue}>{passwordMask}</Text></View>
              <ChevronDown color={theme.colors.secondary} size={20} />
            </Pressable>
            {passwordOpen ? <View style={styles.passwordForm}>
              <View style={styles.passwordInputLine}>
                <TextInput autoCapitalize="none" autoCorrect={false} secureTextEntry={!showNewPassword} value={newPassword} onChangeText={setNewPassword} placeholder="New password" placeholderTextColor={theme.colors.ninth} style={styles.passwordInput} />
                <Pressable onPress={() => setShowNewPassword((visible) => !visible)} hitSlop={8} accessibilityRole="button" accessibilityLabel={showNewPassword ? 'Sembunyikan password baru' : 'Tampilkan password baru'}>
                  {showNewPassword ? <EyeOff color={theme.colors.secondary} size={19} /> : <Eye color={theme.colors.secondary} size={19} />}
                </Pressable>
              </View>
              <View style={styles.passwordInputLine}>
                <TextInput autoCapitalize="none" autoCorrect={false} secureTextEntry={!showConfirmPassword} value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm password" placeholderTextColor={theme.colors.ninth} style={styles.passwordInput} />
                <Pressable onPress={() => setShowConfirmPassword((visible) => !visible)} hitSlop={8} accessibilityRole="button" accessibilityLabel={showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}>
                  {showConfirmPassword ? <EyeOff color={theme.colors.secondary} size={19} /> : <Eye color={theme.colors.secondary} size={19} />}
                </Pressable>
              </View>
              {passwordWarning ? <Text style={styles.passwordWarning}>{passwordWarning}</Text> : null}
              <Pressable onPress={savePassword} disabled={saving} style={styles.passwordSave} accessibilityRole="button"><Check color={theme.colors.fourth} size={18} /><Text style={styles.passwordSaveText}>{saving ? 'Menyimpan...' : 'Simpan password'}</Text></Pressable>
            </View> : null}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>User UID</Text>
          <View style={styles.uidRow}>
            <Text selectable style={styles.uidValue}>{userUid ?? 'UID belum tersedia'}</Text>
            <Pressable onPress={handleCopyUid} disabled={!userUid} style={({ pressed }) => [styles.uidCopyButton, pressed && userUid && styles.uidCopyPressed, !userUid && styles.uidCopyDisabled]} accessibilityRole="button" accessibilityLabel={copied ? 'UID tersalin' : 'Salin UID'} accessibilityState={{ disabled: !userUid }}>
              {copied ? <Check color={theme.colors.primary} size={19} /> : <Copy color={theme.colors.primary} size={19} />}
            </Pressable>
          </View>
          <Text style={styles.uidHint}>UID digunakan saat menambahkan perangkat.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer service</Text>
            <Pressable
              style={styles.actionRow}
              onPress={() => {
                const phoneNumber = process.env.EXPO_PUBLIC_CUSTOMER_SERVICE_PHONE;
                const message = 'Halo, saya ingin bertanya mengenai layanan Anda terkait mesin ozon ini. Mohon bantuannya.';

                const url = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

                Linking.openURL(url);
              }}
            >
            <View>
              <Text style={styles.actionTitle}>Hubungi customer service</Text>
            </View>
            <ChevronRight color={theme.colors.secondary} size={22} />
          </Pressable>
        </View>

        <View style={styles.dangerSection}>
          <Text style={styles.sectionTitle}>Zona akun</Text>
          <Pressable style={styles.logoutRow} onPress={logout}><LogOut color={theme.colors.fifth} size={19} /><Text style={styles.deleteText}>Keluar</Text></Pressable>
          <Pressable style={styles.deleteRow} onPress={deleteAccount}><Trash2 color={theme.colors.fifth} size={19} /><Text style={styles.deleteText}>Hapus akun</Text></Pressable>
        </View>
      </ScrollView>
    </Template>
  );
}

type AccountFieldProps = { label: string; value: string; field: 'fullName' | 'email'; editing: 'fullName' | 'email' | 'password' | null; draft: string; onEdit: (field: 'fullName' | 'email') => void; onChange: (value: string) => void; onSave: () => void; saving: boolean };

function AccountField({ label, value, field, editing, draft, onEdit, onChange, onSave, saving }: AccountFieldProps) {
  const isEditing = editing === field;
  return <View style={styles.fieldRow}><Text style={styles.fieldLabel}>{label}</Text>{isEditing ? <View style={styles.editLine}><TextInput autoCapitalize={field === 'email' ? 'none' : 'sentences'} autoCorrect={false} value={draft} onChangeText={onChange} style={styles.input} /><Pressable onPress={onSave} disabled={saving} accessibilityLabel={`Simpan ${label}`}><Check color={theme.colors.primary} size={21} /></Pressable></View> : <View style={styles.valueLine}><Text style={styles.fieldValue}>{value}</Text><Pressable onPress={() => onEdit(field)} accessibilityLabel={`Edit ${label}`}><Pencil color={theme.colors.secondary} size={18} /></Pressable></View>}</View>;
}

const styles = StyleSheet.create({
  greetings:{backgroundColor:theme.colors.primary, alignItems:'flex-start', flexDirection: 'column', paddingHorizontal: 20, paddingTop: 80, paddingBottom: 40},
  content: { padding: 24, paddingTop: 20, paddingBottom: 36 },
  title: { color: theme.colors.seventh, fontFamily: theme.fontFamily, fontSize: 30, fontWeight: '700' },
  subtitle: { color: theme.colors.seventh, fontFamily: theme.fontFamily, fontSize: 14, marginTop: 8 },
  section: { marginTop: 10 },
  sectionTitle: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 17, fontWeight: '700', marginBottom: 14 },
  uidCopyButton: { alignItems: 'center', backgroundColor: theme.colors.tertiary, borderRadius: theme.radius, height: 40, justifyContent: 'center', marginLeft: 12, width: 40 },
  uidCopyPressed: { opacity: 0.7 },
  uidCopyDisabled: { opacity: 0.45 },
  profileRow: { alignItems: 'center', backgroundColor: theme.colors.sixth, borderRadius: 100, flexDirection: 'row', padding: 16, marginHorizontal: 8, marginTop: -20},
  avatar: { alignItems: 'center', backgroundColor: theme.colors.tertiary, borderRadius: 38, height: 76, justifyContent: 'center', overflow: 'visible', width: 76 },
  avatarImage: { borderRadius: 38, height: '100%', width: '100%' },
  avatarText: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 28, fontWeight: '700' },
  camera: { alignItems: 'center', backgroundColor: theme.colors.primary, borderColor: theme.colors.sixth, borderRadius: 13, borderWidth: 2, bottom: -2, height: 26, justifyContent: 'center', position: 'absolute', right: -2, width: 26 },
  profileCopy: { marginLeft: 14 },
  profileName: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 17, fontWeight: '700' },
  profileHint: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 12, marginTop: 5 },
  fieldRow: { borderBottomColor: theme.colors.sixth, borderBottomWidth: 1, paddingVertical: 15 },
  fieldLabel: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 12 },
  valueLine: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 7 },
  fieldValue: { color: theme.colors.eighth, flex: 1, fontFamily: theme.fontFamily, fontSize: 15 },
  passwordHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 7 },
  passwordForm: { gap: 12, marginTop: 12 },
  passwordInputLine: { alignItems: 'center', borderBottomColor: theme.colors.secondary, borderBottomWidth: 1, flexDirection: 'row', gap: 10 },
  passwordInput: { color: theme.colors.eighth, flex: 1, fontFamily: theme.fontFamily, fontSize: 15, paddingVertical: 5 },
  passwordWarning: { color: theme.colors.fifth, fontFamily: theme.fontFamily, fontSize: 12 },
  passwordSave: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: theme.colors.primary, borderRadius: theme.radius, flexDirection: 'row', gap: 8, paddingHorizontal: 14, paddingVertical: 10 },
  passwordSaveText: { color: theme.colors.fourth, fontFamily: theme.fontFamily, fontSize: 12, fontWeight: '700' },
  editLine: { alignItems: 'center', flexDirection: 'row', gap: 12, marginTop: 5 },
  input: { borderBottomColor: theme.colors.secondary, borderBottomWidth: 1, color: theme.colors.eighth, flex: 1, fontFamily: theme.fontFamily, fontSize: 15, paddingVertical: 5 },
  actionRow: { alignItems: 'center', backgroundColor: theme.colors.sixth, borderRadius: theme.radius, flexDirection: 'row', justifyContent: 'space-between', padding: 16 },
  actionTitle: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 15, fontWeight: '700' },
  actionMeta: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 12, marginTop: 5 },
  uidRow: { alignItems: 'center', backgroundColor: theme.colors.sixth, borderRadius: theme.radius, flexDirection: 'row', padding: 14 },
  uidValue: { color: theme.colors.eighth, flex: 1, fontFamily: theme.fontFamily, fontSize: 14 },
  uidHint: { color: theme.colors.ninth, fontFamily: theme.fontFamily, fontSize: 12, marginTop: 8 },
  dangerSection: { marginTop: 30 },
  logoutRow: { alignItems: 'center', borderColor: theme.colors.fifth, borderRadius: theme.radius, borderWidth: 1, flexDirection: 'row', gap: 10, marginBottom: 10, padding: 15 },
  deleteRow: { alignItems: 'center', borderColor: theme.colors.fifth, borderRadius: theme.radius, borderWidth: 1, flexDirection: 'row', gap: 10, padding: 15 },
  deleteText: { color: theme.colors.fifth, fontFamily: theme.fontFamily, fontSize: 14, fontWeight: '700' },
});