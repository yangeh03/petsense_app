import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTranslation } from '@/i18n';
import { regionLabel } from '@/services/region-label';
import type { UwbMap, UwbPosition } from '@/types/uwb';

export function RegionReadout({
  position,
  map,
  fresh,
}: {
  position: UwbPosition | null;
  map: UwbMap;
  fresh: boolean;
}) {
  const { t } = useTranslation();
  return (
    <View>
      <ThemedText type="smallBold" accessibilityLiveRegion="polite">
        {regionLabel(position, map, fresh)}
      </ThemedText>
      {position?.position && (
        <ThemedText type="small" themeColor="textSecondary">
          {fresh
            ? t('坐标：X {x} m · Y {y} m', {
                x: position.position.x.toFixed(2),
                y: position.position.y.toFixed(2),
              })
            : t('上次坐标：X {x} m · Y {y} m', {
                x: position.position.x.toFixed(2),
                y: position.position.y.toFixed(2),
              })}
        </ThemedText>
      )}
    </View>
  );
}
