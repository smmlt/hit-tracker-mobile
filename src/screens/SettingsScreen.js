/**
 * Manages account preferences such as theme, language, notifications, and logout, using AuthContext and confirmation for destructive account actions. / Керує налаштуваннями облікового запису — темою, мовою, сповіщеннями та виходом — через AuthContext із підтвердженням небезпечних дій.
 */
import React, { useContext, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { responsiveLayout } from '../constants/layout';
import { createStyles } from './SettingsScreen.styles.js';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LanguageContext } from '../localization/LanguageContext';
import { ConfirmDialog } from '../components/feedback';
import { LanguageDropdown } from '../components/profile/LanguageDropdown';
import { notificationService, syncPushRegistration } from '../services/notificationService';
import { authService } from '../services/authService';

/** EN: Renders one labeled boolean preference switch. UK: Відображає один підписаний перемикач логічного налаштування. */
const Toggle = ({ label, value, onChange, theme, styles }) => (
  <View style={styles.row}>
    <Text style={[styles.rowText, { color: theme.textPrimary }]}>{label}</Text>
    <Switch accessibilityLabel={label} onValueChange={onChange} thumbColor={theme.onPrimary} trackColor={{ false: theme.textSecondary, true: theme.primary }} value={value} />
  </View>
);

/** EN: Renders an accessible segmented selector for one value. UK: Відображає доступний сегментований вибір одного значення. */
const Choice = ({ options, value, onChange, theme, styles }) => (
  <View style={[styles.segment, { borderColor: theme.textPrimary }]}>
    {options.map(/* EN: Renders each option with its selected visual state. UK: Відображає кожен варіант із його візуальним станом вибору. */ (option) => {
      const selected = value === option.value;
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected }}
          key={option.value}
          onPress={/* EN: Reports this option's value to the parent control. UK: Передає значення цього варіанта батьківському елементу керування. */ () => onChange(option.value)}
          style={[styles.segmentItem, selected && { backgroundColor: theme.primary }]}
        >
          {option.icon ? <Ionicons color={selected ? theme.onPrimary : theme.textSecondary} name={option.icon} size={22} /> : null}
          <Text style={[styles.segmentText, { color: selected ? theme.onPrimary : theme.textSecondary }]}>{option.label}</Text>
        </Pressable>
      );
    })}
  </View>
);

const reminderDays = [1, 2, 3, 4, 5, 6, 0];
const reminderFrequencies = ['daily', 'every_other_day', 'weekly', 'twice_weekly', 'hourly'];

/** EN: Renders the allowed reminder frequencies as selectable chips. UK: Відображає дозволені частоти нагадувань як вибірні кнопки. */
const FrequencyPicker = ({ frequencies, value, onChange, theme, t, styles }) => (
  <View style={styles.frequencyRow}>
    {frequencies.map(/* EN: Renders one localized frequency choice. UK: Відображає один локалізований варіант частоти. */ (frequency) => {
      const selected = value === frequency;
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected }}
          key={frequency}
          onPress={/* EN: Selects this reminder frequency. UK: Вибирає цю частоту нагадування. */ () => onChange(frequency)}
          style={[styles.frequency, { borderColor: selected ? theme.primary : theme.border }, selected && { backgroundColor: theme.primary }]}
        >
          <Text style={[styles.frequencyText, { color: selected ? theme.onPrimary : theme.textPrimary }]}>{t(`reminderFrequency_${frequency}`)}</Text>
        </Pressable>
      );
    })}
  </View>
);

/** EN: Edits the frequency, time, and optional weekdays for one reminder category. UK: Редагує частоту, час і необов’язкові дні тижня для однієї категорії нагадувань. */
const ReminderEditor = ({ kind, notifications, onFrequencyChange, onTimeChange, onTimeBlur, onDayChange, theme, t, styles }) => {
  const frequency = notifications[`${kind}ReminderFrequency`];
  const days = notifications[`${kind}ReminderDays`] || [];
  const showDays = ['weekly', 'twice_weekly'].includes(frequency);
  const frequencies = kind === 'workout' ? ['scheduled', ...reminderFrequencies] : reminderFrequencies;
  return (
    <View style={[styles.scheduleCard, { borderColor: theme.border }]}>
      <Text style={[styles.scheduleTitle, { color: theme.textPrimary }]}>{t(`${kind}ReminderSchedule`)}</Text>
      {kind === 'workout' && frequency === 'scheduled' ? <Text style={[styles.feedback, { color: theme.textSecondary }]}>{t('scheduledWorkoutReminderHint')}</Text> : null}
      <FrequencyPicker frequencies={frequencies} value={frequency} onChange={onFrequencyChange} theme={theme} t={t} styles={styles} />
      <View style={[styles.reminderCard, { borderColor: theme.border }]}>
        <View style={styles.reminderBody}>
          <Text style={[styles.reminderLabel, { color: theme.textSecondary }]}>{t('reminderTime')}</Text>
          <TextInput
            accessibilityLabel={t(`${kind}ReminderTime`)}
            inputMode="numeric"
            maxLength={5}
            onChangeText={onTimeChange}
            onBlur={onTimeBlur}
            placeholder="18:00"
            placeholderTextColor={theme.textSecondary}
            style={[styles.reminderValue, { color: theme.textPrimary }]}
            value={notifications[`${kind}ReminderTime`] || ''}
          />
        </View>
        <Ionicons color={theme.textPrimary} name="time-outline" size={22} />
      </View>
      {showDays ? (
        <>
          <Text style={[styles.reminderLabel, { color: theme.textSecondary }]}>{t('reminderDays')}</Text>
          <View style={styles.daysRow}>
            {reminderDays.map(/* EN: Renders one selectable weekday for the reminder. UK: Відображає один вибірний день тижня для нагадування. */ (day) => {
              const selected = days.includes(day);
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  key={day}
                  onPress={/* EN: Toggles this weekday in the reminder schedule. UK: Перемикає цей день тижня в розкладі нагадування. */ () => onDayChange(day)}
                  style={[styles.day, { borderColor: selected ? theme.primary : theme.border }, selected && { backgroundColor: theme.primary }]}
                >
                  <Text style={[styles.dayText, { color: selected ? theme.onPrimary : theme.textPrimary }]}>{t(`reminderDay_${day}`)}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}
    </View>
  );
};

/** EN: Coordinates preferences, notification delivery, MFA controls, and logout actions. UK: Координує налаштування, доставлення сповіщень, керування MFA та дії виходу. */
export default function SettingsScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const styles = createStyles(responsiveLayout(width));
  const { logout, logoutAll, userData, userToken } = useContext(AuthContext);
  const { theme, themeName, toggleTheme } = useTheme();
  const { changeLanguage, locale, t } = useContext(LanguageContext);
  const [notifications, setNotifications] = useState(null);
  const [notificationError, setNotificationError] = useState('');
  const [notificationBusy, setNotificationBusy] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  const notificationRef = useRef(null);
  const notificationWriteRef = useRef(Promise.resolve());
  const notificationWriteIdRef = useRef(0);
  const notificationPendingRef = useRef(0);
  const [weightUnit, setWeightUnit] = useState('kg');
  const [heightUnit, setHeightUnit] = useState('cm');
  const [mfa, setMfa] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);
  const [mfaMessage, setMfaMessage] = useState('');
  const [mfaRecoveryCodes, setMfaRecoveryCodes] = useState(null);
  const [logoutConfirmation, setLogoutConfirmation] = useState(null);
  const canOpenAdmin = ['moderator', 'admin', 'super_admin'].includes(userData?.role);
  /** EN: Normalizes API reminder times to editable HH:mm values with defaults. UK: Нормалізує час нагадувань з API до редагованого формату HH:mm зі стандартними значеннями. */
  const normalizeNotifications = (preferences) => ({
    ...preferences,
    workoutReminderTime: preferences.workoutReminderTime?.slice(0, 5) || '18:00',
    measurementReminderTime: preferences.measurementReminderTime?.slice(0, 5) || '18:00',
  });
  /** EN: Optimistically updates preferences, serializes writes, and reconciles the latest server result. UK: Оптимістично оновлює налаштування, послідовно виконує записи та узгоджує останній результат сервера. */
  const persistNotifications = (next) => {
    notificationRef.current = next;
    setNotifications(next);
    setNotificationError('');
    setNotificationMessage('');
    const payload = {
      achievementsEnabled: next.achievementsEnabled,
      generalEnabled: next.generalEnabled,
      measurementRemindersEnabled: next.measurementRemindersEnabled,
      newsEnabled: next.newsEnabled,
      workoutReminderFrequency: next.workoutReminderFrequency,
      workoutReminderTime: next.workoutReminderTime,
      workoutReminderDays: next.workoutReminderDays,
      measurementReminderFrequency: next.measurementReminderFrequency,
      measurementReminderTime: next.measurementReminderTime,
      measurementReminderDays: next.measurementReminderDays,
      workoutRemindersEnabled: next.workoutRemindersEnabled,
      pushEnabled: next.pushEnabled,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
    const writeId = ++notificationWriteIdRef.current;
    notificationPendingRef.current += 1;
    setNotificationBusy(true);
    const write = notificationWriteRef.current
      .catch(/* EN: Keeps the write queue alive after an earlier rejected request. UK: Зберігає чергу записів працездатною після попереднього відхиленого запиту. */ () => {})
      .then(/* EN: Persists this queued snapshot and applies only the newest response. UK: Зберігає цей знімок із черги та застосовує лише найновішу відповідь. */ async () => {
        try {
          const confirmed = normalizeNotifications(await notificationService.updatePreferences(payload, userToken));
          if (writeId === notificationWriteIdRef.current) {
            notificationRef.current = confirmed;
            setNotifications(confirmed);
          }
          return true;
        } catch (error) {
          if (writeId === notificationWriteIdRef.current) {
            setNotificationError(error.message);
            try {
              const confirmed = normalizeNotifications(await notificationService.getPreferences(userToken));
              notificationRef.current = confirmed;
              setNotifications(confirmed);
            } catch (reloadError) {
              setNotificationError(reloadError.message);
            }
          }
          return false;
        }
      })
      .finally(/* EN: Releases one pending-write slot and updates the busy indicator. UK: Звільняє одне місце очікуваного запису та оновлює індикатор зайнятості. */ () => {
        notificationPendingRef.current -= 1;
        setNotificationBusy(notificationPendingRef.current > 0);
      });
    notificationWriteRef.current = write;
    return write;
  };
  /** EN: Creates a setter that persists one boolean notification preference. UK: Створює функцію, яка зберігає одне логічне налаштування сповіщень. */
  const setNotification = (key) => /* EN: Applies the supplied value to the captured preference key. UK: Застосовує передане значення до збереженого ключа налаштування. */ (value) => {
    const current = notificationRef.current || notifications;
    void persistNotifications({ ...current, [key]: value });
  };
  /** EN: Creates a validated HH:mm editor for one reminder-time field. UK: Створює перевірений редактор HH:mm для одного поля часу нагадування. */
  const setReminderTime = (key) => /* EN: Keeps invalid input visible locally or persists a valid time. UK: Залишає помилкове введення видимим локально або зберігає правильний час. */ (value) => {
    const current = notificationRef.current || notifications;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
      setNotifications({ ...current, [key]: value });
      setNotificationError(t('invalidReminderTime'));
      return;
    }
    persistNotifications({ ...current, [key]: value });
  };
  /** EN: Creates a blur handler that restores the last confirmed reminder time. UK: Створює обробник втрати фокуса, який відновлює останній підтверджений час нагадування. */
  const restoreReminderTime = (key) => /* EN: Replaces unfinished input with the confirmed value. UK: Замінює незавершене введення підтвердженим значенням. */ () => {
    const confirmed = notificationRef.current || notifications;
    const value = confirmed[key] || '18:00';
    setNotifications(/* EN: Preserves other preferences while restoring this time field. UK: Зберігає інші налаштування під час відновлення цього поля часу. */ (current) => ({ ...current, [key]: value }));
    setNotificationError('');
  };
  /** EN: Loads notification preferences and stores their editable normalized form. UK: Завантажує налаштування сповіщень і зберігає їхню нормалізовану форму для редагування. */
  const loadNotifications = async () => {
    setNotificationError('');
    try {
      const preferences = await notificationService.getPreferences(userToken);
      const normalized = normalizeNotifications(preferences);
      notificationRef.current = normalized;
      setNotifications(normalized);
    } catch (error) {
      setNotificationError(error.message);
    }
  };
  useEffect(/* EN: Reloads notification preferences when the authenticated token changes. UK: Повторно завантажує налаштування сповіщень після зміни токена автентифікації. */ () => {
    void loadNotifications();
  }, [userToken]);
  useEffect(/* EN: Loads MFA status and suppresses stale updates after unmount. UK: Завантажує стан MFA та не допускає застарілих оновлень після демонтування. */ () => {
    let active = true;
    authService
      .getMfaStatus(userToken)
      .then(/* EN: Stores MFA status only while the screen remains active. UK: Зберігає стан MFA лише поки екран залишається активним. */ (status) => {
        if (active) setMfa(status);
      })
      .catch(/* EN: Shows a localized failure when MFA status cannot be loaded. UK: Показує локалізовану помилку, якщо стан MFA не вдалося завантажити. */ () => {
        if (active) setMfaMessage(t('mfaStatusFailed'));
      });
    return /* EN: Marks later MFA responses stale when the screen unmounts. UK: Позначає пізніші відповіді MFA застарілими після демонтування екрана. */ () => {
      active = false;
    };
  }, [locale, userToken]);

  /** EN: Verifies the authenticator code and replaces all MFA recovery codes. UK: Перевіряє код автентифікатора та замінює всі коди відновлення MFA. */
  const regenerateRecoveryCodes = async () => {
    setMfaBusy(true);
    setMfaMessage('');
    try {
      const result = await authService.regenerateMfaRecoveryCodes(mfaCode.trim(), userToken);
      setMfaRecoveryCodes(result.recoveryCodes);
      setMfaCode('');
      setMfa(/* EN: Updates only the remaining-code count after regeneration. UK: Оновлює лише кількість кодів, що залишилися після повторного створення. */ (current) => ({
        ...current,
        recoveryCodesRemaining: result.recoveryCodes.length,
      }));
    } catch {
      setMfaMessage(t('mfaInvalidCode'));
    } finally {
      setMfaBusy(false);
    }
  };

  /** EN: Disables optional MFA after code verification and reports role-policy failures. UK: Вимикає необов’язкову MFA після перевірки коду та повідомляє про обмеження ролі. */
  const disableMfa = async () => {
    setMfaBusy(true);
    setMfaMessage('');
    try {
      await authService.disableMfa(mfaCode.trim(), userToken);
      setMfa({ required: false, enabled: false, recoveryCodesRemaining: 0 });
      setMfaCode('');
      setMfaMessage(t('mfaDisabled'));
    } catch (error) {
      setMfaMessage(error.details?.code === 'TOTP_REQUIRED_FOR_ROLE' ? t('mfaRequiredForRole') : t('mfaInvalidCode'));
    } finally {
      setMfaBusy(false);
    }
  };

  /** EN: Registers or unregisters this device before persisting the push preference. UK: Реєструє або скасовує реєстрацію цього пристрою перед збереженням налаштування push-сповіщень. */
  const togglePush = async (enabled) => {
    setNotificationError('');
    setNotificationMessage('');
    try {
      if (enabled) {
        const registration = await syncPushRegistration(userToken, true);
        if (registration.permissionStatus !== 'granted') throw new Error(t('pushPermissionDenied'));
      } else {
        await notificationService.unregister(userToken).catch(/* EN: Treats an already-absent device registration as a successful disable. UK: Вважає вже відсутню реєстрацію пристрою успішним вимкненням. */ () => {});
      }
      const saved = await persistNotifications({
        ...(notificationRef.current || notifications),
        pushEnabled: enabled,
      });
      if (saved) setNotificationMessage(t(enabled ? 'pushEnabledMessage' : 'pushDisabledMessage'));
    } catch {
      setNotificationError(t('pushSetupFailed'));
    }
  };

  /** EN: Creates a frequency setter that also normalizes required weekday counts. UK: Створює функцію зміни частоти, яка також нормалізує потрібну кількість днів тижня. */
  const setReminderFrequency = (kind) => /* EN: Persists the chosen frequency and compatible day selection. UK: Зберігає вибрану частоту та сумісний набір днів. */ (frequency) => {
    const current = notificationRef.current || notifications;
    const daysKey = `${kind}ReminderDays`;
    const currentDays = current[daysKey] || [1];
    const days =
      frequency === 'weekly' ? [currentDays[0]] : frequency === 'twice_weekly' ? (currentDays.length >= 2 ? currentDays.slice(0, 2) : [currentDays[0], currentDays[0] === 4 ? 1 : 4]) : currentDays;
    void persistNotifications({
      ...current,
      [`${kind}ReminderFrequency`]: frequency,
      [daysKey]: days,
    });
  };

  /** EN: Updates reminder weekdays while enforcing one day weekly or at most two twice-weekly. UK: Оновлює дні нагадування, забезпечуючи один день щотижня або не більше двох двічі на тиждень. */
  const toggleReminderDay = (kind, day) => {
    const current = notificationRef.current || notifications;
    {
      const daysKey = `${kind}ReminderDays`;
      const frequency = current[`${kind}ReminderFrequency`];
      const selected = current[daysKey] || [1];
      if (frequency === 'weekly') return void persistNotifications({ ...current, [daysKey]: [day] });
      if (selected.includes(day) && selected.length === 1) return;
      if (frequency === 'twice_weekly' && !selected.includes(day) && selected.length >= 2) {
        return void persistNotifications({
          ...current,
          [daysKey]: [selected[1], day].sort(/* EN: Keeps weekday numbers in calendar order. UK: Зберігає номери днів у календарному порядку. */ (left, right) => left - right),
        });
      }
      return void persistNotifications({
        ...current,
        [daysKey]: selected.includes(day) ? selected.filter(/* EN: Removes the toggled weekday. UK: Видаляє перемкнений день тижня. */ (value) => value !== day) : [...selected, day].sort(/* EN: Orders newly selected weekdays for stable API payloads. UK: Упорядковує нові вибрані дні для стабільних даних API. */ (left, right) => left - right),
      });
    }
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable accessibilityLabel={t('back')} onPress={/* EN: Returns to the previous profile screen. UK: Повертає до попереднього екрана профілю. */ () => navigation.goBack()} style={styles.back}>
            <Ionicons color={theme.textPrimary} name="arrow-back" size={24} />
          </Pressable>
          <Text style={[styles.title, { color: theme.textPrimary }]}>{t('settings')}</Text>
        </View>
        <Text style={[styles.label, { color: theme.textSecondary }]}>{t('language')}</Text>
        <LanguageDropdown locale={locale} onChange={changeLanguage} t={t} />
        <Text style={[styles.label, { color: theme.textSecondary }]}>{t('theme')}</Text>
        <Choice
          options={[
            { value: 'light', label: t('light'), icon: 'sunny-outline' },
            { value: 'dark', label: t('dark'), icon: 'moon' },
          ]}
          value={themeName}
          onChange={toggleTheme}
          theme={theme}
          styles={styles}
        />
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>{t('notifications')}</Text>
        {!notifications ? (
          <View style={styles.notificationState}>
            {notificationError ? (
              <Pressable accessibilityRole="button" onPress={loadNotifications}>
                <Text accessibilityRole="alert" style={[styles.feedback, { color: theme.primary }]}>
                  {notificationError}
                </Text>
                <Text style={[styles.feedback, { color: theme.textPrimary }]}>{t('retry')}</Text>
              </Pressable>
            ) : (
              <ActivityIndicator color={theme.primary} />
            )}
          </View>
        ) : (
          <>
            <Pressable accessibilityRole="button" disabled={notificationBusy} onPress={/* EN: Opens the user's notification inbox. UK: Відкриває скриньку сповіщень користувача. */ () => navigation.navigate('Notifications')} style={[styles.action, { borderColor: theme.border }]}>
              <Text style={[styles.actionText, { color: theme.textPrimary }]}>{t('openNotificationInbox')}</Text>
            </Pressable>
            <Toggle label={t('pushNotifications')} value={notifications.pushEnabled} onChange={togglePush} theme={theme} styles={styles} />
            <Toggle label={t('generalNotifications')} value={notifications.generalEnabled} onChange={setNotification('generalEnabled')} theme={theme} styles={styles} />
            <Toggle label={t('workoutReminders')} value={notifications.workoutRemindersEnabled} onChange={setNotification('workoutRemindersEnabled')} theme={theme} styles={styles} />
            <ReminderEditor
              kind="workout"
              notifications={notifications}
              onFrequencyChange={setReminderFrequency('workout')}
              onTimeChange={setReminderTime('workoutReminderTime')}
              onTimeBlur={restoreReminderTime('workoutReminderTime')}
              onDayChange={/* EN: Toggles a weekday for workout reminders. UK: Перемикає день тижня для нагадувань про тренування. */ (day) => toggleReminderDay('workout', day)}
              theme={theme}
              t={t}
              styles={styles}
            />
            <Toggle label={t('measurementReminders')} value={notifications.measurementRemindersEnabled} onChange={setNotification('measurementRemindersEnabled')} theme={theme} styles={styles} />
            <ReminderEditor
              kind="measurement"
              notifications={notifications}
              onFrequencyChange={setReminderFrequency('measurement')}
              onTimeChange={setReminderTime('measurementReminderTime')}
              onTimeBlur={restoreReminderTime('measurementReminderTime')}
              onDayChange={/* EN: Toggles a weekday for measurement reminders. UK: Перемикає день тижня для нагадувань про вимірювання. */ (day) => toggleReminderDay('measurement', day)}
              theme={theme}
              t={t}
              styles={styles}
            />
            <Toggle label={t('achievementReminders')} value={notifications.achievementsEnabled} onChange={setNotification('achievementsEnabled')} theme={theme} styles={styles} />
            <Toggle label={t('programNews')} value={notifications.newsEnabled} onChange={setNotification('newsEnabled')} theme={theme} styles={styles} />
            {!!notificationError && (
              <Text accessibilityRole="alert" style={[styles.feedback, { color: theme.primary }]}>
                {notificationError}
              </Text>
            )}
            {!!notificationMessage && (
              <Text accessibilityRole="alert" style={[styles.feedback, { color: theme.textSecondary }]}>
                {notificationMessage}
              </Text>
            )}
          </>
        )}
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>{t('units')}</Text>
        <Text style={[styles.label, { color: theme.textSecondary }]}>{t('weight')}</Text>
        <Choice
          options={[
            { value: 'kg', label: t('kilograms') },
            { value: 'lb', label: t('pounds') },
          ]}
          value={weightUnit}
          onChange={setWeightUnit}
          theme={theme}
          styles={styles}
        />
        <Text style={[styles.label, { color: theme.textSecondary }]}>{t('height')}</Text>
        <Choice
          options={[
            { value: 'cm', label: t('centimeters') },
            { value: 'ft', label: t('feet') },
          ]}
          value={heightUnit}
          onChange={setHeightUnit}
          theme={theme}
          styles={styles}
        />
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>{t('accountSecurity')}</Text>
        {mfa ? (
          <View style={[styles.securityCard, { borderColor: theme.border }]}>
            <Text style={[styles.rowText, { color: theme.textPrimary }]}>{mfa.enabled ? t('mfaEnabled') : t('mfaDisabledStatus')}</Text>
            {mfa.enabled ? <Text style={[styles.feedback, { color: theme.textSecondary }]}>{t('mfaCodesRemaining', { count: mfa.recoveryCodesRemaining })}</Text> : null}
            {mfa.enabled ? (
              <>
                <TextInput
                  accessibilityLabel={t('authenticatorCode')}
                  inputMode="numeric"
                  maxLength={6}
                  onChangeText={setMfaCode}
                  placeholder="123456"
                  placeholderTextColor={theme.textSecondary}
                  style={[styles.securityInput, { borderColor: theme.border, color: theme.textPrimary }]}
                  value={mfaCode}
                />
                <Pressable accessibilityRole="button" disabled={mfaBusy || !/^\d{6}$/.test(mfaCode)} onPress={regenerateRecoveryCodes} style={[styles.action, { borderColor: theme.border }]}>
                  <Text style={[styles.actionText, { color: theme.textPrimary }]}>{t('regenerateRecoveryCodes')}</Text>
                </Pressable>
                {!mfa.required ? (
                  <Pressable accessibilityRole="button" disabled={mfaBusy || !/^\d{6}$/.test(mfaCode)} onPress={disableMfa} style={styles.logout}>
                    <Text style={[styles.logoutText, { color: theme.primary }]}>{t('disableMfa')}</Text>
                  </Pressable>
                ) : null}
              </>
            ) : null}
            {mfaRecoveryCodes ? (
              <Text selectable style={[styles.recoveryCodes, { color: theme.textPrimary }]}>
                {mfaRecoveryCodes.join('\n')}
              </Text>
            ) : null}
            {!!mfaMessage && (
              <Text accessibilityRole="alert" style={[styles.feedback, { color: theme.primary }]}>
                {mfaMessage}
              </Text>
            )}
          </View>
        ) : (
          <ActivityIndicator color={theme.primary} />
        )}
        <Pressable accessibilityRole="button" onPress={/* EN: Opens confirmation for ending every authenticated session. UK: Відкриває підтвердження завершення всіх автентифікованих сеансів. */ () => setLogoutConfirmation('all')} style={[styles.action, { borderColor: theme.border, marginTop: 12 }]}>
          <Text style={[styles.actionText, { color: theme.textPrimary }]}>{t('logoutAllDevices')}</Text>
        </Pressable>
        {canOpenAdmin ? (
          <Pressable accessibilityRole="button" onPress={/* EN: Opens the administration panel for an authorized role. UK: Відкриває панель адміністрування для уповноваженої ролі. */ () => navigation.navigate('Admin')} style={[styles.admin, { borderColor: theme.primary }]}>
            <Ionicons color={theme.primary} name="shield-checkmark-outline" size={21} />
            <Text style={[styles.adminText, { color: theme.textPrimary }]}>{t('openAdminPanel')}</Text>
          </Pressable>
        ) : null}
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>{t('legalAndPrivacy')}</Text>
        {[
          ['LegalTerms', t('termsOfUse')],
          ['LegalPrivacy', t('privacyNotice')],
          ['LegalHealth', t('healthDisclaimer')],
          ['LegalDeletion', t('accountDeletionPolicy')],
          ['LegalSubprocessors', t('subprocessors')],
        ].map(([screen, label]) => (
          <Pressable accessibilityRole="link" key={screen} onPress={() => navigation.navigate(screen)} style={[styles.action, { borderColor: theme.border, flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }]}>
            <Text style={[styles.actionText, { color: theme.textPrimary }]}>{label}</Text>
            <Ionicons color={theme.textSecondary} name="chevron-forward" size={20} />
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" onPress={() => navigation.navigate('DeleteAccount')} style={[styles.action, { borderColor: theme.primary, flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 }]}>
          <Text style={[styles.actionText, { color: theme.primary }]}>{t('deleteAccount')}</Text>
          <Ionicons color={theme.primary} name="trash-outline" size={20} />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => navigation.navigate('MediaSources')} style={[styles.action, { borderColor: theme.border, flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }]}>
          <Text style={[styles.actionText, { color: theme.textPrimary }]}>{t('mediaSources')}</Text>
          <Ionicons color={theme.textSecondary} name="chevron-forward" size={20} />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={/* EN: Opens confirmation for ending the current session. UK: Відкриває підтвердження завершення поточного сеансу. */ () => setLogoutConfirmation('current')} style={styles.logout}>
          <Text style={[styles.logoutText, { color: theme.primary }]}>{t('logout')}</Text>
        </Pressable>
      </ScrollView>
      <ConfirmDialog
        cancelLabel={t('cancel')}
        confirmLabel={logoutConfirmation === 'all' ? t('logoutAllDevices') : t('logout')}
        message={logoutConfirmation === 'all' ? t('logoutAllDevicesConfirmMessage') : t('logoutConfirmMessage')}
        onCancel={/* EN: Dismisses logout confirmation without ending a session. UK: Закриває підтвердження виходу без завершення сеансу. */ () => setLogoutConfirmation(null)}
        onConfirm={/* EN: Runs the selected current-device or all-device logout action. UK: Виконує вибрану дію виходу з поточного або з усіх пристроїв. */ async () => {
          const action = logoutConfirmation === 'all' ? logoutAll : logout;
          setLogoutConfirmation(null);
          await action();
        }}
        title={logoutConfirmation === 'all' ? t('logoutAllDevicesConfirmTitle') : t('logoutConfirmTitle')}
        visible={logoutConfirmation !== null}
      />
    </SafeAreaView>
  );
}
