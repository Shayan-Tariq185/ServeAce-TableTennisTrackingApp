import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { Colors } from '@/constants/theme';
import type { RatingHistoryPoint } from '@/lib/statistics';

const CHART_HEIGHT = 160;
const PADDING_X = 12;
const PADDING_Y = 16;

export function RatingHistoryChart({ data }: { data: RatingHistoryPoint[] }) {
  const [chartWidth, setChartWidth] = useState(0);

  if (data.length < 2) {
    return (
      <View className="items-center justify-center py-8">
        <Text className="text-sm text-muted">
          Play at least 2 matches to see your rating history.
        </Text>
      </View>
    );
  }

  const values = data.map((d) => d.eloAfter);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  // Pad the range a bit so the line never touches the very top/bottom edge.
  const range = Math.max(maxValue - minValue, 20);
  const paddedMin = minValue - range * 0.1;
  const paddedMax = maxValue + range * 0.1;

  const plotWidth = Math.max(chartWidth - PADDING_X * 2, 1);
  const plotHeight = CHART_HEIGHT - PADDING_Y * 2;

  const points = data.map((point, index) => {
    const x = PADDING_X + (index / (data.length - 1)) * plotWidth;
    const normalizedY = (point.eloAfter - paddedMin) / (paddedMax - paddedMin);
    const y = PADDING_Y + (1 - normalizedY) * plotHeight;
    return { x, y };
  });

  const pathData = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const isUpOverall = data[data.length - 1].eloAfter >= data[0].eloAfter;

  return (
    <View onLayout={(e) => setChartWidth(e.nativeEvent.layout.width)}>
      {chartWidth > 0 ? (
        <Svg width={chartWidth} height={CHART_HEIGHT}>
          {/* Baseline grid line at the starting Elo, for visual reference */}
          <Line
            x1={PADDING_X}
            x2={chartWidth - PADDING_X}
            y1={
              PADDING_Y +
              (1 - (data[0].eloAfter - paddedMin) / (paddedMax - paddedMin)) * plotHeight
            }
            y2={
              PADDING_Y +
              (1 - (data[0].eloAfter - paddedMin) / (paddedMax - paddedMin)) * plotHeight
            }
            stroke={Colors.muted}
            strokeWidth={1}
            strokeDasharray="4 4"
            opacity={0.3}
          />
          <Path
            d={pathData}
            stroke={isUpOverall ? Colors.primary : Colors.danger}
            strokeWidth={2.5}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {points.map((p, i) => (
            <Circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={i === points.length - 1 ? 4 : 2.5}
              fill={isUpOverall ? Colors.primary : Colors.danger}
            />
          ))}
        </Svg>
      ) : null}

      <View className="mt-2 flex-row justify-between">
        <Text className="text-xs text-muted">{data[0].eloAfter}</Text>
        <Text className="text-xs font-semibold text-white">{data[data.length - 1].eloAfter}</Text>
      </View>
    </View>
  );
}
