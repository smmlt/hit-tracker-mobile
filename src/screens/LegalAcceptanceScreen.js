// EN: Blocks authenticated use until the adult user accepts the current Terms and acknowledges the Privacy Notice.
// UK: Блокує використання після входу, доки повнолітній користувач не прийме чинні Умови та не підтвердить Політику конфіденційності.
import React, { useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LanguageContext } from '../localization/LanguageContext';
import { legalService, legalSource } from '../services/legalService';

function CheckRow({ checked, label, onPress, theme }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={onPress} style={[styles.checkRow, { borderColor: theme.border }]}>
      <Ionicons color={checked ? theme.primary : theme.textSecondary} name={checked ? 'checkbox' : 'square-outline'} size={25} />
      <Text style={[styles.checkLabel, { color: theme.textPrimary }]}>{label}</Text>
    </Pressable>
  );
}

export default function LegalAcceptanceScreen({ navigation }) {
  const { acceptLegal, logout, userToken } = useContext(AuthContext);
  const { locale, t } = useContext(LanguageContext);
  const { theme } = useTheme();
  const [manifest, setManifest] = useState(null);
  const [checks, setChecks] = useState({ age: false, terms: false, privacy: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    legalService.getManifest().then((value) => active && setManifest(value)).catch(() => active && setError(t('legalLoadFailed')));
    return () => { active = false; };
  }, [t]);

  const toggle = (key) => setChecks((value) => ({ ...value, [key]: !value[key] }));
  const ready = manifest && checks.age && checks.terms && checks.privacy && !busy;
  const submit = async () => {
    if (!ready) return;
    setBusy(true);
    setError('');
    try {
      await acceptLegal({
        ageConfirmed: true,
        termsVersion: manifest.currentVersions.terms,
        privacyVersion: manifest.currentVersions.privacy,
        language: locale === 'uk' ? 'uk' : 'en',
        source: legalSource(),
      }, userToken);
    } catch (requestError) {
      setError(requestError.message || t('legalAcceptFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>{t('legalAcceptanceTitle')}</Text>
        <Text style={[styles.description, { color: theme.textSecondary }]}>{t('legalAcceptanceDescription')}</Text>
        {!manifest && !error ? <ActivityIndicator color={theme.primary} /> : null}
        <CheckRow checked={checks.age} label={t('confirmAge18')} onPress={() => toggle('age')} theme={theme} />
        <CheckRow checked={checks.terms} label={t('acceptTerms')} onPress={() => toggle('terms')} theme={theme} />
        <Pressable accessibilityRole="link" onPress={() => navigation.navigate('LegalTerms')}><Text style={[styles.link, { color: theme.primary }]}>{t('readTerms')}</Text></Pressable>
        <CheckRow checked={checks.privacy} label={t('acknowledgePrivacy')} onPress={() => toggle('privacy')} theme={theme} />
        <Pressable accessibilityRole="link" onPress={() => navigation.navigate('LegalPrivacy')}><Text style={[styles.link, { color: theme.primary }]}>{t('readPrivacy')}</Text></Pressable>
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !ready }} disabled={!ready} onPress={submit} style={[styles.primary, { backgroundColor: ready ? theme.primary : theme.border }]}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>{t('agreeAndContinue')}</Text>}
        </Pressable>
        <Pressable accessibilityRole="button" disabled={busy} onPress={logout} style={styles.secondary}><Text style={[styles.secondaryText, { color: theme.textSecondary }]}>{t('logout')}</Text></Pressable>
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => navigation.navigate('DeleteAccount')} style={styles.secondary}><Text style={[styles.secondaryText, { color: '#b42318' }]}>{t('deleteAccount')}</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 }, content: { alignSelf: 'center', justifyContent: 'center', maxWidth: 560, minHeight: '100%', padding: 24, width: '100%' },
  title: { fontFamily: 'Inter-Bold', fontSize: 30, lineHeight: 38, marginBottom: 10 }, description: { fontFamily: 'Inter', fontSize: 16, lineHeight: 24, marginBottom: 22 },
  checkRow: { alignItems: 'center', borderRadius: 12, borderWidth: 1, flexDirection: 'row', marginTop: 12, minHeight: 58, padding: 14 }, checkLabel: { flex: 1, fontFamily: 'Inter', fontSize: 15, lineHeight: 22, marginLeft: 12 },
  link: { fontFamily: 'Inter-SemiBold', fontSize: 14, marginLeft: 14, marginTop: 8 }, error: { color: '#b42318', fontSize: 14, marginTop: 16 },
  primary: { alignItems: 'center', borderRadius: 12, justifyContent: 'center', marginTop: 24, minHeight: 52 }, primaryText: { color: '#fff', fontFamily: 'Inter-SemiBold', fontSize: 16 }, secondary: { alignItems: 'center', minHeight: 48, padding: 14 }, secondaryText: { fontFamily: 'Inter-SemiBold' },
});
