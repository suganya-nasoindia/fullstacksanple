import { useCallback } from 'react';
import { Alert } from 'react-native';
import useAuthStore from '../store/authStore';
import { getErrorMessage } from '../api/axios';

export const useAuth = () => {
  const store = useAuthStore();

  const signup = useCallback(async (formData, onSuccess) => {
    try {
      await store.signup(formData);
      onSuccess?.();
    } catch (err) {
      const msg = getErrorMessage(err);
      Alert.alert('Sign Up Failed', msg);
      throw err;
    }
  }, [store]);

  const login = useCallback(async (credentials, onSuccess) => {
    try {
      await store.login(credentials);
      onSuccess?.();
    } catch (err) {
      const msg = getErrorMessage(err);
      const code = err?.response?.data?.code;

      if (code === 'ACCOUNT_LOCKED') {
        Alert.alert('Account Locked', msg);
      } else if (code === 'INVALID_CREDENTIALS') {
        Alert.alert('Login Failed', 'Invalid email or password.');
      } else {
        Alert.alert('Login Failed', msg);
      }
      throw err;
    }
  }, [store]);

  const logout = useCallback(async () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => store.logout() },
    ]);
  }, [store]);

  const logoutAll = useCallback(() => {
    Alert.alert('Log Out All Devices', 'This will end all your active sessions.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out All', style: 'destructive', onPress: () => store.logoutAll() },
    ]);
  }, [store]);

  return {
    user: store.user,
    loading: store.loading,
    isAuthenticated: !!store.user,
    signup,
    login,
    logout,
    logoutAll,
  };
};
