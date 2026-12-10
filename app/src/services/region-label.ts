import { t } from '@/i18n';
import type { UwbMap, UwbPosition } from '@/types/uwb';

/**
 * 区域读数：状态说法按语言翻译；服务端下发的区域名（position.region.label）原样显示。
 */
export function regionLabel(position: UwbPosition | null, map: UwbMap, fresh: boolean): string {
  if (!position?.position) return t('等待定位');
  if (
    position.mapId !== map.mapId ||
    position.mapVersion !== map.version ||
    (position.regionsRevision ?? 'none') !== (map.regionsRevision ?? 'none')
  )
    return t('区域信息更新中');
  if (!fresh)
    return position.region
      ? t('上次所在：{region}', { region: position.region.label })
      : t('定位已过期，区域待确认');
  switch (position.regionStatus) {
    case 'known':
      return position.region?.label ?? t('区域待确认');
    case 'transition':
      return t('区域边界附近');
    case 'unmapped':
      return t('未命名区域');
    case 'uncertain':
      return t('定位质量不足，区域待确认');
    case 'waiting':
      return t('等待新定位确认区域');
    default:
      return t('尚未设置区域');
  }
}
