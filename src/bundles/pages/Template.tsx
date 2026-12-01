import { StyleSheet, View } from 'react-native';
import { theme } from '../constants/theme';

type TemplateProps = {
  children: React.ReactNode;
};

export default function Template({ children }: TemplateProps) {
  return (
    <View style={{flex: 1}}>
        <View style={styles.screen}>
            <View style={styles.content}>
                {children}
            </View>
        </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: theme.colors.fourth, flex: 1 },
  content: { flex: 1 },
  navbarContainer: { paddingBottom: 10, paddingHorizontal: 20 },
});
