// EN: Lets an authenticated user irreversibly delete only their own account after email re-entry and explicit confirmation.
// UK: Дає автентифікованому користувачеві безповоротно видалити лише власний акаунт після повторного введення email і явного підтвердження.
import React, { useContext, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LanguageContext } from '../localization/LanguageContext';
import { ConfirmDialog } from '../components/feedback';

export default function DeleteAccountScreen({ navigation }) {
  const { deleteOwnAccount, userData } = useContext(AuthContext);
  const { theme } = useTheme();
  const { t } = useContext(LanguageContext);
  const [email, setEmail] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const matches = email.trim().toLowerCase() === userData?.email?.trim().toLowerCase();

  const remove = async () => {
    setConfirming(false);
    setBusy(true);
    setError('');
    try {
      await deleteOwnAccount(email.trim().toLowerCase());
    } catch (requestError) {
      setError(requestError.message || t('deleteAccountFailed'));
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Pressable accessibilityLabel={t('back')} accessibilityRole="button" onPress={() => navigation.goBack()} style={styles.back}><Ionicons color={theme.textPrimary} name="arrow-back" size={24} /></Pressable>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{t('deleteAccount')}</Text><View style={styles.back} />
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, { color: theme.textPrimary }]}>{t('deleteAccountTitle')}</Text>
        <Text style={[styles.description, { color: theme.textSecondary }]}>{t('deleteAccountDescription')}</Text>
        <Text style={[styles.label, { color: theme.textPrimary }]}>{t('deleteAccountEmailPrompt', { email: userData?.email || '' })}</Text>
        <TextInput accessibilityLabel={t('email')} autoCapitalize="none" autoComplete="email" editable={!busy} keyboardType="email-address" onChangeText={setEmail} placeholder={t('emailPlaceholder')} placeholderTextColor={theme.textSecondary} style={[styles.input, { borderColor: theme.border, color: theme.textPrimary }]} value={email} />
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !matches || busy }} disabled={!matches || busy} onPress={() => setConfirming(true)} style={[styles.deleteButton, { backgroundColor: matches && !busy ? '#b42318' : theme.border }]}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.deleteText}>{t('deleteAccountPermanently')}</Text>}
        </Pressable>
      </ScrollView>
      <ConfirmDialog visible={confirming} title={t('deleteAccountConfirmTitle')} message={t('deleteAccountConfirmMessage')} cancelLabel={t('cancel')} confirmLabel={t('deleteAccountPermanently')} onCancel={() => setConfirming(false)} onConfirm={remove} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 }, header: { alignItems: 'center', flexDirection: 'row', minHeight: 58, paddingHorizontal: 12 }, back: { alignItems: 'center', justifyContent: 'center', minHeight: 44, minWidth: 44 }, headerTitle: { flex: 1, fontFamily: 'Inter-SemiBold', fontSize: 17, textAlign: 'center' },
  content: { alignSelf: 'center', maxWidth: 560, padding: 24, width: '100%' }, title: { fontFamily: 'Inter-Bold', fontSize: 28, lineHeight: 36, marginBottom: 10 }, description: { fontFamily: 'Inter', fontSize: 16, lineHeight: 24, marginBottom: 24 }, label: { fontFamily: 'Inter-SemiBold', fontSize: 14, lineHeight: 21, marginBottom: 8 }, input: { borderRadius: 12, borderWidth: 1, fontSize: 16, minHeight: 52, paddingHorizontal: 14 }, error: { color: '#b42318', marginTop: 12 }, deleteButton: { alignItems: 'center', borderRadius: 12, justifyContent: 'center', marginTop: 22, minHeight: 52 }, deleteText: { color: '#fff', fontFamily: 'Inter-SemiBold', fontSize: 15 },
});
