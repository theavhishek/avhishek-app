import { useMemo } from 'react';
import { View } from 'react-native';
import qrcodeGen from 'qrcode-generator';
import Svg, { Path, Rect } from 'react-native-svg';

/**
 * 100% native offline SVG QR code renderer using qrcode-generator 2.0.4.
 * Always renders dark modules on a crisp white quiet-zone plate so any UPI scanner
 * reads reliably in both light and dark modes.
 */
export function NativeQrCode({ value, size = 216 }: { value: string; size?: number }) {
  const matrix = useMemo(() => {
    const qr = qrcodeGen(0, 'M');
    qr.addData(value);
    qr.make();
    const count = qr.getModuleCount();
    const quiet = 4;
    const total = count + quiet * 2;
    let d = '';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          d += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    return { total, d };
  }, [value]);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`QR code for ${value}`}
      style={{
        width: size,
        height: size,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
      }}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${matrix.total} ${matrix.total}`}>
        <Rect width={matrix.total} height={matrix.total} fill="#FFFFFF" />
        <Path d={matrix.d} fill="#0A0B0C" />
      </Svg>
    </View>
  );
}
