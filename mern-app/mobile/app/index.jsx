import { Redirect } from 'expo-router';
import { View } from 'react-native';
import useAuthStore from '../src/store/authStore';
import { FullScreenLoader } from '../src/components/UI';

export default function Index() {
  const { user, loading } = useAuthStore();

  if (loading) return <FullScreenLoader message="Starting up..." />;
  if (user)    return <Redirect href="/(app)/home" />;
  return             <Redirect href="/(auth)/login" />;
}
