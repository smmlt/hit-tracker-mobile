// EN: Centralizes public legal metadata, authenticated acceptance, and self-service account deletion requests.
// UK: Централізує публічні юридичні метадані, автентифіковане прийняття та запити на самостійне видалення акаунта.
import { Platform } from 'react-native';
import { apiRequest } from './api';

export const legalSource = () => Platform.OS === 'web' ? 'web' : Platform.OS === 'ios' ? 'ios' : 'android';

export const legalService = {
  getManifest: () => apiRequest('/legal/manifest', {}, null, 'Could not load legal documents'),
  accept: (payload, token) => apiRequest('/legal/accept', { method: 'POST', body: JSON.stringify(payload) }, token, 'Could not record legal acceptance'),
  deleteOwnAccount: (email, token) => apiRequest('/users/me', { method: 'DELETE', body: JSON.stringify({ confirmed: true, email }) }, token, 'Could not delete account'),
};
