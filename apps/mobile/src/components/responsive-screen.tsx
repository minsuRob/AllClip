import type { ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

/** Breakpoint above which we switch from full-bleed mobile to a centered column. */
const WIDE_BREAKPOINT = 760;

/**
 * Keeps the UI comfortable on every viewport: full-width on phones, and a
 * centered, phone-width card on wide desktop/web screens (so content doesn't
 * stretch edge-to-edge on a large monitor).
 */
export function ResponsiveScreen({
  children,
  maxWidth = 500,
}: {
  children: ReactNode;
  maxWidth?: number;
}) {
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;

  return (
    <View style={[styles.outer, isWide && styles.outerWide]}>
      <View
        style={[
          styles.inner,
          isWide && styles.card,
          { maxWidth: isWide ? maxWidth : '100%' },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center' },
  outerWide: { backgroundColor: '#eef1f5', paddingVertical: 28 },
  inner: { flex: 1, width: '100%' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    overflow: 'hidden',
    ...Platform.select({
      web: { boxShadow: '0 12px 40px rgba(0,0,0,0.12)' } as object,
      default: {
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 12 },
        elevation: 8,
      },
    }),
  },
});
