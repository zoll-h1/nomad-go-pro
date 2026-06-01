import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Quest } from '../../types';
import { colors } from '../../theme';
import { QCText } from '../ui/Text';
import {
  buildBishkekMapHtml,
  MapQuestPin,
  scriptFlyToPlayer,
  scriptRecenter,
  scriptSyncMap,
} from './bishkekMapHtml';

interface Props {
  player: { lat: number; lng: number };
  quests: Quest[];
  urgentIds?: Set<string>;
  onPressQuest: (quest: Quest) => void;
  recenterToken?: number;
}

export function BishkekNomadMap({
  player,
  quests,
  urgentIds,
  onPressQuest,
  recenterToken = 0,
}: Props) {
  const webRef = useRef<WebView>(null);
  const [ready, setReady] = useState(false);
  const html = useMemo(() => buildBishkekMapHtml(), []);

  const pins: MapQuestPin[] = useMemo(
    () =>
      quests.map((q) => ({
        id: q.id,
        title: q.title,
        type: q.type,
        lat: q.lat,
        lng: q.lng,
        xp: q.xp_reward,
        chaos: q.chaos_mode,
        urgent: urgentIds?.has(q.id),
      })),
    [quests, urgentIds],
  );

  const pushState = useCallback(() => {
    if (!ready || !webRef.current) return;
    webRef.current.injectJavaScript(scriptSyncMap(pins, player));
  }, [ready, pins, player]);

  useEffect(() => {
    pushState();
  }, [pushState]);

  useEffect(() => {
    if (!ready || !webRef.current || recenterToken === 0) return;
    webRef.current.injectJavaScript(scriptRecenter());
    webRef.current.injectJavaScript(scriptFlyToPlayer(player.lat, player.lng));
  }, [recenterToken, ready, player.lat, player.lng]);

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data) as { type: string; id?: string };
        if (data.type === 'ready') {
          setReady(true);
          return;
        }
        if (data.type === 'quest' && data.id) {
          const quest = quests.find((q) => q.id === data.id);
          if (quest) onPressQuest(quest);
        }
      } catch {
        // ignore malformed messages
      }
    },
    [quests, onPressQuest],
  );

  return (
    <View style={styles.wrap}>
      <WebView
        ref={webRef}
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://nomadgo.local' }}
        style={styles.webview}
        onMessage={onMessage}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        setSupportMultipleWindows={false}
        mixedContentMode="always"
        androidLayerType="hardware"
        cacheEnabled
        onError={() => setReady(false)}
      />
      {!ready && (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} />
          <QCText variant="caption" color="textMuted" style={{ marginTop: 8 }}>
            Loading Bishkek map…
          </QCText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: '#0f1419',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loading: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgElevated,
  },
});
