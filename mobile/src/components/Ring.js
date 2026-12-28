// Activity-ring style progress indicator.
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useColors } from '../context/AppContext';
import { Txt } from './ui';

export function Ring({ done, total, size = 112, width = 12 }) {
  const colors = useColors();
  const r = (size - width) / 2;
  const around = 2 * Math.PI * r;
  const part = total ? done / total : 0;
  return (
    <View accessible accessibilityLabel={`${done} of ${total} habits done`} style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.fill} strokeWidth={width} fill="none" />
        {part > 0 && (
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.accent} strokeWidth={width} fill="none"
            strokeLinecap="round" strokeDasharray={`${around * part} ${around}`} />
        )}
      </Svg>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Txt variant="title">{done}/{total}</Txt>
      </View>
    </View>
  );
}
