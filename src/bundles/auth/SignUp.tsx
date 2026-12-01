import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { register } from '../../services/authService';
import Buttons from '../components/Buttons';
import Form from '../components/Form';
import { theme } from '../constants/theme';

export default function SignUp() {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [warning, setWarning] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!fullName.trim() || !username.trim() || !email.trim() || !password) {
      setWarning('Nama lengkap, username, email, dan password wajib diisi.');
      return;
    }
    if (password.length < 8) {
      setWarning('Password minimal 8 karakter.');
      return;
    }

    setWarning('');
    setLoading(true);
    try {
      await register({ fullName, username, email, password });
      router.replace('/auth/sign-in');
    } catch (error) {
      setWarning(error instanceof Error ? error.message : 'Pendaftaran gagal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.heading}>
          <Text style={styles.kicker}>PROVEGGIES</Text>
          <Text style={styles.title}>Mulai perjalananmu.</Text>
          <Text style={styles.subtitle}>Buat akun untuk mengelola kebun lebih mudah.</Text>
        </View>
        <Form warning={warning}>
          <Text style={styles.formTitle}>Daftar akun</Text>
          <Field label="Nama lengkap" value={fullName} onChangeText={setFullName} />
          <Field label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" />
          <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
          <Buttons label={loading ? 'Memproses...' : 'Buat akun'} onPress={handleSubmit} disabled={loading} />
        </Form>
        <Pressable onPress={() => router.replace('/auth/sign-in')} style={styles.linkWrap}>
          <Text style={styles.link}>Sudah memiliki akun? Masuk disini</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type FieldProps = { label: string; value: string; onChangeText: (value: string) => void; secureTextEntry?: boolean; autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'; keyboardType?: 'default' | 'email-address' };

function Field({ label, ...props }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput {...props} placeholder={label} placeholderTextColor={theme.colors.ninth} style={styles.input} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: theme.colors.primary, flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  heading: { marginBottom: 24 },
  kicker: { color: theme.colors.tertiary, fontFamily: theme.fontFamily, fontSize: 12, fontWeight: '700', letterSpacing: 2, marginBottom: 12 },
  title: { color: theme.colors.tertiary, fontFamily: theme.fontFamily, fontSize: 32, fontWeight: '700', lineHeight: 38 },
  subtitle: { color: theme.colors.tertiary, fontFamily: theme.fontFamily, fontSize: 16, marginTop: 8 },
  formTitle: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 20, fontWeight: '700', marginBottom: 4 },
  field: { gap: 6 },
  label: { color: theme.colors.primary, fontFamily: theme.fontFamily, fontSize: 13, fontWeight: '700' },
  input: { backgroundColor: theme.colors.seventh, borderColor: theme.colors.secondary, borderRadius: theme.radius, borderWidth: 2, color: theme.colors.eighth, fontFamily: theme.fontFamily, paddingHorizontal: 12, paddingVertical: 10 },
  linkWrap: { alignItems: 'center', marginTop: 20 },
  link: { color: theme.colors.tertiary, fontFamily: theme.fontFamily, fontSize: 13, textDecorationLine: 'underline' },
});
