import { ReactNode } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import Navbar from '../components/ui/Navbar';
import { DesignRules } from '../constants/theme';

type TemplateProps = {
  children: ReactNode;
};

export default function Template({ children }: TemplateProps) {
  return (
    <SafeAreaView style={styles.frame}>
      <View style={styles.content}>{children}</View>
      <Navbar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    backgroundColor: DesignRules.colors.background,
  },
  content: {
    flex: 1,
  },
});