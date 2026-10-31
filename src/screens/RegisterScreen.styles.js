/**
 * Layout styles used by RegisterScreen, defining its themed spacing, typography, controls, and responsive geometry. / Стилі макета для RegisterScreen, що визначають тематичні відступи, типографіку, елементи керування та адаптивну геометрію.
 */
import { StyleSheet } from 'react-native';

import { palette } from '../constants/colors';
/** EN: Builds the theme-aware style sheet used by RegisterScreen. UK: Створює залежну від теми таблицю стилів для RegisterScreen. */
export const createStyles = (theme) => StyleSheet.create({
  fill: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: theme.background },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center'
  },
  formWrapper: { width: '100%' },
  title: { fontSize: 28, fontWeight: '700', color: theme.textPrimary, marginBottom: 4 },
  subtitle: { fontSize: 16, color: theme.textSecondary, marginBottom: 20 },
  hintsContainer: { marginTop: -4, marginBottom: 16 },
  hintItem: { fontSize: 13, marginBottom: 4 },
  hintPending: { color: theme.textSecondary },
  hintSuccess: { color: palette.success, fontWeight: '600' },
  legalGroup: { marginBottom: 16 },
  legalCheck: { alignItems: 'center', flexDirection: 'row', marginBottom: 10, minHeight: 44 },
  legalCheckText: { color: theme.textPrimary, flex: 1, fontSize: 14, lineHeight: 20, marginLeft: 10 },
  legalLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginBottom: 8 },
  legalLink: { color: theme.primary, fontSize: 14, fontWeight: '600', minHeight: 32 },
  errorMessage: { color: palette.red700, fontSize: 13, lineHeight: 18, marginTop: 10, textAlign: 'center' },
  bottomLinkContainer: { marginTop: 24, alignItems: 'center' },
  bottomText: { color: theme.textSecondary, fontSize: 14 },
  boldText: { color: theme.textPrimary, fontWeight: '700' },
});
