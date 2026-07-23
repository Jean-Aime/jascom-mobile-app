import { Link, Stack } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { Compass } from 'lucide-react-native';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not Found' }} />
      <View style={styles.container}>
        <Compass size={64} color="#2563EB" strokeWidth={1.5} />
        <Text variant="h2" weight="bold" style={styles.title}>
          Page not found
        </Text>
        <Text variant="body" style={styles.text}>
          The screen you're looking for doesn't exist or has moved.
        </Text>
        <Link href="/" asChild>
          <Button variant="primary" style={styles.button}>
            Go to home
          </Button>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#F8FAFC',
  },
  title: {
    color: '#0F172A',
    marginTop: 16,
  },
  text: {
    color: '#64748B',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  button: {
    minWidth: 180,
  },
});
