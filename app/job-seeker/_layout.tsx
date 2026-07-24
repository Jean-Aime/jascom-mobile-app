import { Stack } from 'expo-router';

export default function JobSeekerLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="profile-wizard" />
      <Stack.Screen name="apply-check" />
    </Stack>
  );
}
