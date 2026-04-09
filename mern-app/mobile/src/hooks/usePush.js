import { useState, useCallback, useRef } from 'react';
import { Platform, Alert } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import api, { getErrorMessage } from '../api/axios';

// Configure how notifications appear when app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge:  true,
  }),
});

export const usePush = () => {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading]           = useState(false);
  const notificationListener            = useRef(null);
  const responseListener                = useRef(null);

  const isSupported = Device.isDevice; // Push only works on real devices

  // ── Register and subscribe ─────────────────────────────────────────────────
  const subscribe = useCallback(async (onNotificationReceived) => {
    if (!isSupported) {
      Alert.alert(
        'Push Notifications',
        'Push notifications require a physical device. They won\'t work in the simulator.'
      );
      return;
    }

    setLoading(true);
    try {
      // 1. Request permission
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'Please enable notifications in your device settings to receive alerts.',
          [{ text: 'OK' }]
        );
        return;
      }

      // 2. Android channel setup
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#4f46e5',
        });
      }

      // 3. Get Expo push token
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
      const expoPushToken = tokenData.data;

      // 4. Save to backend
      await api.post('/notifications/subscribe', {
        endpoint: expoPushToken,
        keys: {
          p256dh: 'expo',   // Placeholder — backend should detect Expo tokens
          auth:   'expo',
        },
        platform: Platform.OS,
        type: 'expo',
      });

      setIsSubscribed(true);

      // 5. Listen for incoming notifications (foreground)
      notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
        onNotificationReceived?.(notification);
      });

      // 6. Listen for notification taps
      responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
        const screen = response.notification.request.content.data?.screen;
        // Navigation handled by caller via callback
        onNotificationReceived?.(response.notification, screen);
      });

      Alert.alert('Notifications Enabled', 'You\'ll receive alerts for payments and updates.');
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err) || 'Failed to enable notifications.');
    } finally {
      setLoading(false);
    }
  }, [isSupported]);

  // ── Unsubscribe ───────────────────────────────────────────────────────────
  const unsubscribe = useCallback(async () => {
    setLoading(true);
    try {
      const tokenData = await Notifications.getExpoPushTokenAsync();
      await api.delete('/notifications/unsubscribe', {
        data: { endpoint: tokenData.data },
      });

      // Remove listeners
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }

      setIsSubscribed(false);
      Alert.alert('Done', 'Push notifications disabled.');
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  return { isSubscribed, isSupported, loading, subscribe, unsubscribe };
};
