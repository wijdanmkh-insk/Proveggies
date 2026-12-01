import { theme } from '@/bundles/constants/theme';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

type ClockProps = { fullName: string };

export default function Clock({ fullName }: ClockProps) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const getGreeting = () => {
    const hour = time.getHours();

    if (hour >= 4 && hour < 10) {
      return 'Selamat Pagi';
    } else if (hour >= 10 && hour < 15) {
      return 'Selamat Siang';
    } else if (hour >= 15 && hour < 18) {
      return 'Selamat Sore';
    } else {
      return 'Selamat Malam';
    }
  };

  return (
    <View>
      <Text style={styles.greeting}>{getGreeting()}!</Text>
      <Text style={styles.username}>{fullName}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  greeting: {
    color: theme.colors.seventh,
    fontFamily: theme.fontFamily,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4
  },
  username: {
    color: theme.colors.seventh,
    fontFamily: theme.fontFamily,
    fontSize: 24,
    fontWeight: '700',
  },
});