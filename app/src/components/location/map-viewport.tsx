/* PanResponder refs are read/written only inside gesture callbacks. */
/* eslint-disable react-hooks/refs */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { ActivityIndicator, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Polyline, Text as SvgText } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { PositionMarker } from '@/components/location/position-marker';
import { RegionReadout } from '@/components/location/region-readout';
import type { MapPet } from '@/services/map-pet';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { type MapImageLoad, updateMapImageLoad } from '@/services/map-image';
import { backgroundImageRect, clampMapPan, mapBounds } from '@/services/map-viewport';
import type { UwbMap, UwbPosition } from '@/types/uwb';

export function MapViewport({
  map,
  position,
  trail,
  fresh,
  onDragging,
  onRetry,
  onImageReady,
  preview = false,
  pet,
  backgroundAsset,
}: {
  map: UwbMap;
  position: UwbPosition | null;
  trail: { x: number; y: number }[];
  fresh: boolean;
  onDragging: (value: boolean) => void;
  onRetry: () => void;
  onImageReady?: (ready: boolean) => void;
  preview?: boolean;
  pet?: MapPet;
  backgroundAsset?: number;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [imageLoad, setImageLoad] = useState<MapImageLoad | null>(null);
  const [showImageInfo, setShowImageInfo] = useState(false);
  const [showRegions, setShowRegions] = useState(false);
  const bg = map.background;
  const source = bg.imageDataUri;
  const currentSource = useRef(source);
  useLayoutEffect(() => {
    currentSource.current = source;
  }, [source]);
  const currentLoad = imageLoad?.source === source ? imageLoad : null;
  const imageError = currentLoad?.error ?? '';
  const imageReady = !!currentLoad?.decoded && !!currentLoad.displayed && !imageError;
  useEffect(() => {
    onImageReady?.(imageReady);
    return () => onImageReady?.(false);
  }, [imageReady, onImageReady]);
  useEffect(() => {
    if (imageReady || imageError) return;
    const timeout = setTimeout(() => {
      setImageLoad((old) =>
        updateMapImageLoad(old, source, 'error', t('底图加载超时，请重新加载')),
      );
    }, 12000);
    return () => clearTimeout(timeout);
  }, [source, imageReady, imageError, t]);
  const dragStart = useRef({ x: 0, y: 0, pageX: 0, pageY: 0 });
  const bounds = useMemo(() => mapBounds(map), [map]);
  // Stage follows the map aspect ratio so 1.0x fills the view without letterbox bands.
  const stageHeight = useMemo(() => {
    if (!width || !bounds.width || !bounds.height) return 340;
    const fit = Math.round((width * bounds.height) / bounds.width);
    return Math.min(460, Math.max(180, fit));
  }, [width, bounds]);
  const viewport = useMemo(() => ({ width, height: stageHeight }), [width, stageHeight]);
  const rasterRect = backgroundImageRect(map, bounds, viewport);
  const limited = clampMapPan(pan, viewport, bounds, zoom);
  const gestureState = useRef({ pan: limited, viewport, bounds, zoom, onDragging });
  useLayoutEffect(() => {
    gestureState.current = { pan: limited, viewport, bounds, zoom, onDragging };
  }, [limited, viewport, bounds, zoom, onDragging]);
  useEffect(() => () => onDragging(false), [onDragging]);
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => gestureState.current.zoom > 1,
        onMoveShouldSetPanResponder: (_, gesture) =>
          gestureState.current.zoom > 1 && Math.hypot(gesture.dx, gesture.dy) > 4,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (event) => {
          dragStart.current = {
            ...gestureState.current.pan,
            pageX: event.nativeEvent.pageX,
            pageY: event.nativeEvent.pageY,
          };
          gestureState.current.onDragging(true);
        },
        onPanResponderMove: (event) => {
          const state = gestureState.current;
          const next = clampMapPan(
            {
              x: dragStart.current.x + event.nativeEvent.pageX - dragStart.current.pageX,
              y: dragStart.current.y + event.nativeEvent.pageY - dragStart.current.pageY,
            },
            state.viewport,
            state.bounds,
            state.zoom,
          );
          state.pan = next;
          setPan(next);
        },
        onPanResponderRelease: () => gestureState.current.onDragging(false),
        onPanResponderTerminate: () => gestureState.current.onDragging(false),
      }),
    [],
  );
  const point = position?.position;
  const stroke = Math.max(bounds.width, bounds.height) / 350;
  return (
    <View style={styles.wrapper}>
      <View
        accessibilityLabel={t('室内定位地图，放大后可拖动查看')}
        style={[styles.stage, { height: stageHeight, backgroundColor: theme.backgroundSelected }]}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        {...responder.panHandlers}
      >
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { transform: [{ translateX: limited.x }, { translateY: limited.y }, { scale: zoom }] },
          ]}
        >
          {rasterRect && (
            <Image
              key={source}
              accessibilityLabel={t('重建空间俯视底图')}
              source={backgroundAsset ?? { uri: source, width: bg.width, height: bg.height }}
              style={[styles.raster, rasterRect]}
              contentFit="fill"
              allowDownscaling={false}
              cachePolicy="none"
              transition={0}
              onLoad={({ source: decoded }) => {
                if (currentSource.current !== source) return;
                setImageLoad((old) =>
                  decoded.width === bg.width && decoded.height === bg.height
                    ? updateMapImageLoad(old, source, 'decoded')
                    : updateMapImageLoad(
                        old,
                        source,
                        'error',
                        t('底图解码尺寸与原图不一致，请重新加载'),
                      ),
                );
              }}
              onDisplay={() => {
                if (currentSource.current !== source) return;
                setImageLoad((old) => updateMapImageLoad(old, source, 'displayed'));
              }}
              onError={() => {
                if (currentSource.current !== source) return;
                setImageLoad((old) =>
                  updateMapImageLoad(old, source, 'error', t('底图无法解码，请重新加载')),
                );
              }}
            />
          )}
          <Svg
            width="100%"
            height="100%"
            style={styles.overlay}
            viewBox={`${bounds.minX} ${-(bounds.minY + bounds.height)} ${bounds.width} ${bounds.height}`}
            preserveAspectRatio="xMidYMid meet"
            opacity={imageReady ? 1 : 0}
          >
            <Polyline
              points={[...map.polygon, map.polygon[0]].map(([x, y]) => `${x},${-y}`).join(' ')}
              fill="none"
              stroke={theme.tint}
              strokeWidth={stroke}
              opacity={0.6}
            />
            {preview && (
              <Polyline
                points={trail.map((p) => `${p.x},${-p.y}`).join(' ')}
                fill="none"
                stroke={theme.tint}
                strokeWidth={stroke * 1.5}
                opacity={fresh ? 0.8 : 0.25}
              />
            )}
            {showRegions &&
              map.regions
                ?.filter((r) => r.confirmed)
                .map((region) => (
                  <Polyline
                    key={region.id}
                    points={[...region.polygon, region.polygon[0]]
                      .map(([x, y]) => `${x},${-y}`)
                      .join(' ')}
                    fill={theme.tint}
                    fillOpacity={0.08}
                    stroke={theme.tint}
                    strokeWidth={stroke}
                    strokeDasharray={`${stroke * 3} ${stroke * 2}`}
                  />
                ))}
            {map.anchors.map((anchor) => (
              <SvgText
                key={anchor.id}
                x={anchor.position[0]}
                y={-anchor.position[1]}
                fontSize={stroke * 7}
                fill={theme.text}
                stroke={theme.background}
                strokeWidth={stroke * 0.1}
              >
                A{anchor.id}
              </SvgText>
            ))}
          </Svg>
          {point && imageReady && width > 0 && (
            <PositionMarker
              key={`${map.mapId}:${map.version}:${map.revision ?? ''}:${position.deviceId}`}
              point={point}
              polygon={map.polygon}
              fresh={fresh}
              remainingMs={position.remainingMs}
              bounds={bounds}
              viewport={viewport}
              zoom={zoom}
              pet={pet}
            />
          )}
        </View>
        {!imageReady && (
          <View
            pointerEvents="none"
            style={[styles.loading, { backgroundColor: theme.backgroundSelected }]}
          >
            {!imageError && <ActivityIndicator color={theme.tint} />}
            <ThemedText type="small" themeColor="textSecondary">
              {imageError || t('正在加载底图…')}
            </ThemedText>
          </View>
        )}
      </View>
      <View style={styles.toolbar}>
        <ThemedText type="small" themeColor="textSecondary">
          {t('放大后拖动查看 · {zoom}×', { zoom: zoom.toFixed(1) })}
        </ThemedText>
        <View style={styles.buttons}>
          {[
            {
              text: '−',
              label: t('缩小地图'),
              action: () => setZoom((z) => Math.max(1, z - 0.5)),
            },
            {
              text: '＋',
              label: t('放大地图'),
              action: () => setZoom((z) => Math.min(4, z + 0.5)),
            },
            {
              text: t('回正'),
              label: t('显示完整地图'),
              action: () => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              },
            },
          ].map((button) => (
            <Pressable
              key={button.label}
              accessibilityRole="button"
              accessibilityLabel={button.label}
              onPress={button.action}
              style={[styles.button, { backgroundColor: theme.backgroundSelected }]}
            >
              <ThemedText type="smallBold">{button.text}</ThemedText>
            </Pressable>
          ))}
        </View>
      </View>
      {!preview && pet && (
        <ThemedText type="smallBold" accessibilityLiveRegion="polite">
          {t(pet.name)} · {t(pet.label)}
        </ThemedText>
      )}
      {!preview && <RegionReadout position={position} map={map} fresh={fresh} />}
      {!!map.regions?.some((r) => r.confirmed) && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showRegions }}
          onPress={() => setShowRegions((v) => !v)}
        >
          <ThemedText type="small" themeColor="textSecondary">
            {showRegions ? t('隐藏区域边界') : t('查看区域边界')}
          </ThemedText>
        </Pressable>
      )}
      {imageError ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('重新加载底图')}
          onPress={onRetry}
        >
          <ThemedText type="smallBold" themeColor="tintForeground">
            {t('重新加载底图')}
          </ThemedText>
        </Pressable>
      ) : imageReady ? (
        <ThemedText type="small" themeColor="textSecondary">
          {preview
            ? t('绕边轨迹配准预览 · 尚未启用为实时地图')
            : !position?.position
              ? t('已加载标定地图，等待项圈提供位置')
              : !fresh
                ? t('定位已超时，灰色点为最后位置')
                : position.status === 'low_quality'
                  ? t('当前测距质量偏低，请参考实际环境')
                  : position.boundary?.constrained
                    ? t('定位点已限制在场地边界内，请留意测距漂移')
                    : t('正在显示项圈的真实位置')}
        </ThemedText>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('查看底图信息')}
        accessibilityState={{ expanded: showImageInfo }}
        onPress={() => setShowImageInfo((value) => !value)}
      >
        <ThemedText type="small" themeColor="textSecondary">
          {t('底图信息')}
        </ThemedText>
      </Pressable>
      {showImageInfo && (
        <View style={styles.toolbar}>
          <ThemedText type="small" themeColor="textSecondary" selectable>
            {[
              t('原图：{width} × {height} 像素', { width: bg.width, height: bg.height }),
              t('地图：{mapId} / {version}', { mapId: map.mapId, version: map.version }),
              t('PNG 校验：通过') +
                (bg.byteLength ? t(' · {bytes} 字节', { bytes: bg.byteLength }) : ''),
              t('校验码：{crc32}', { crc32: bg.crc32 ?? t('未提供') }),
              t('解码与显示：{status}', {
                status: imageError ? t('失败') : imageReady ? t('成功') : t('等待中'),
              }),
            ].join('\n')}
          </ThemedText>
          {!imageError && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('重新加载底图')}
              onPress={onRetry}
            >
              <ThemedText type="smallBold" themeColor="tintForeground">
                {t('重新加载底图')}
              </ThemedText>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { width: '100%', gap: 12 },
  stage: { width: '100%', borderRadius: 18, overflow: 'hidden' },
  raster: { position: 'absolute', zIndex: 0 },
  overlay: { position: 'absolute', top: 0, left: 0, zIndex: 1 },
  loading: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  toolbar: { gap: 10 },
  buttons: { flexDirection: 'row', gap: 10 },
  button: { minHeight: 44, minWidth: 44, borderRadius: 12, padding: 12, alignItems: 'center' },
});
