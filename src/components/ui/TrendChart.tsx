import { StyleSheet, Text, View } from 'react-native';
import { DesignRules } from '../../constants/theme';

type TrendChartProps = {
  title: string;
  values: number[];
  unit: string;
  color?: string;
  labels?: string[];
};

export default function TrendChart({ title, values, unit, color = DesignRules.colors.primary, labels }: TrendChartProps) {
  const maximum = Math.max(...values, 1);
  const latest = values[values.length - 1] ?? 0;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.unit}>Last 6 readings</Text>
        </View>
        <Text style={[styles.latest, { color }]}>{latest} {unit}</Text>
      </View>
      <View style={styles.chart}>
        <View style={styles.gridLine} />
        <View style={[styles.gridLine, styles.gridMiddle]} />
        <View style={[styles.gridLine, styles.gridBottom]} />
        <View style={styles.bars}>
          {values.map((value, index) => (
            <View key={`${value}-${index}`} style={styles.barColumn}>
              <View style={[styles.bar, { height: `${Math.max((value / maximum) * 100, 8)}%`, backgroundColor: color }]} />
              <Text style={styles.value}>{value}</Text>
              {labels?.[index] && <Text style={styles.label}>{labels[index]}</Text>}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: DesignRules.spacing.card,
    marginBottom: DesignRules.spacing.card,
    backgroundColor: DesignRules.colors.surface,
    borderWidth: DesignRules.borders.width,
    borderColor: DesignRules.colors.border,
    borderRadius: DesignRules.radius.medium,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: DesignRules.spacing.control,
  },
  title: {
    color: DesignRules.colors.text,
    fontSize: DesignRules.typography.body,
    fontWeight: '800',
  },
  unit: {
    marginTop: 3,
    color: DesignRules.colors.textMuted,
    fontSize: DesignRules.typography.caption,
  },
  latest: {
    fontSize: DesignRules.typography.heading,
    fontWeight: '900',
  },
  chart: {
    height: 142,
    position: 'relative',
    paddingTop: DesignRules.spacing.control,
    paddingBottom: 22,
  },
  gridLine: {
    position: 'absolute',
    top: 20,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderTopColor: DesignRules.colors.surfaceMuted,
  },
  gridMiddle: {
    top: 61,
  },
  gridBottom: {
    top: 102,
  },
  bars: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
  },
  barColumn: {
    height: '100%',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
  },
  bar: {
    width: 14,
    minHeight: 8,
    borderRadius: DesignRules.radius.small,
  },
  value: {
    color: DesignRules.colors.textMuted,
    fontSize: 9,
  },
  label: {
    color: DesignRules.colors.textMuted,
    fontSize: 9,
  },
});
