/**
 * 5-10s video capture for calisthenics-style social/boss quests.
 * Records via expo-camera in video mode, uploads to Supabase Storage,
 * resolves with the public URL.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, StyleSheet, Pressable, Platform } from 'react-native';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { colors, radius, spacing } from '../../theme';
import { QCText } from '../ui/Text';
import { Button } from '../ui/Button';
import { Pill } from '../ui/Badge';
import { uploadProof } from '../../lib/storage';

interface Props {
  userId: string;
  questId: string;
  visible: boolean;
  onClose: () => void;
  onSubmit: (url: string, durationSec: number) => void;
  /** Hard cap on recording length. Defaults to 10 s per the doc. */
  maxDurationSec?: number;
}

export function CalisthenicsVideo({
  userId,
  questId,
  visible,
  onClose,
  onSubmit,
  maxDurationSec = 10,
}: Props) {
  const [camPermission, requestCamPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [recording, setRecording] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const camRef = useRef<CameraView>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tickTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (stopTimer.current) clearTimeout(stopTimer.current);
      if (tickTimer.current) clearInterval(tickTimer.current);
    };
  }, []);

  const startRecording = async () => {
    if (!camRef.current) return;
    setError(null);
    setElapsedSec(0);
    setRecording(true);
    tickTimer.current = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    stopTimer.current = setTimeout(() => {
      stopRecording();
    }, maxDurationSec * 1000);
    try {
      const res = await camRef.current.recordAsync({ maxDuration: maxDurationSec });
      setRecording(false);
      if (tickTimer.current) clearInterval(tickTimer.current);
      if (stopTimer.current) clearTimeout(stopTimer.current);
      if (res?.uri) {
        setCapturedUri(res.uri);
      }
    } catch (e: unknown) {
      setRecording(false);
      if (tickTimer.current) clearInterval(tickTimer.current);
      if (stopTimer.current) clearTimeout(stopTimer.current);
      const msg = e instanceof Error ? e.message : 'Recording failed';
      setError(msg);
    }
  };

  const stopRecording = () => {
    if (!camRef.current) return;
    camRef.current.stopRecording();
  };

  const submit = async () => {
    if (!capturedUri) return;
    setUploading(true);
    try {
      const uploaded = await uploadProof({
        userId,
        questId,
        uri: capturedUri,
        kind: 'video',
      });
      onSubmit(uploaded.url, elapsedSec);
      setCapturedUri(null);
      setElapsedSec(0);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Upload failed';
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  const reset = () => {
    setCapturedUri(null);
    setElapsedSec(0);
    setError(null);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => { reset(); onClose(); }}>
      <View style={styles.container}>
        <View style={styles.header}>
          <QCText variant="h2">Video Proof</QCText>
          <Pressable onPress={() => { reset(); onClose(); }}>
            <QCText variant="caption" color="textMuted">CLOSE</QCText>
          </Pressable>
        </View>

        {Platform.OS === 'web' ? (
          <View style={styles.center}>
            <QCText variant="body" color="textMuted" style={{ textAlign: 'center' }}>
              Web preview cannot record video. Use a phone build to capture a {maxDurationSec}s proof clip.
            </QCText>
          </View>
        ) : !camPermission || !micPermission ? (
          <View style={styles.center}>
            <QCText>Requesting permissions...</QCText>
          </View>
        ) : !camPermission.granted || !micPermission.granted ? (
          <View style={styles.center}>
            <QCText variant="body" color="textMuted" style={{ textAlign: 'center', marginBottom: spacing.lg }}>
              We need camera and microphone access to record proof video.
            </QCText>
            <Button
              title="Allow camera + mic"
              onPress={async () => {
                await requestCamPermission();
                await requestMicPermission();
              }}
            />
          </View>
        ) : (
          <View style={styles.cameraWrap}>
            <CameraView
              ref={camRef}
              style={StyleSheet.absoluteFill}
              facing="back"
              mode="video"
            />
            <View style={styles.statusBar}>
              <Pill
                label={
                  capturedUri
                    ? `READY · ${elapsedSec}s`
                    : recording
                      ? `REC · ${elapsedSec}s / ${maxDurationSec}s`
                      : `MAX ${maxDurationSec}s`
                }
                color={recording ? colors.danger : colors.bgCard}
                textColor={recording ? '#1a0000' : colors.text}
              />
            </View>
            <View style={styles.bottomBar}>
              {capturedUri ? (
                <>
                  <Button title={uploading ? 'Uploading...' : 'Submit proof'} loading={uploading} onPress={submit} size="lg" />
                  <View style={{ height: spacing.sm }} />
                  <Button title="Re-record" variant="ghost" onPress={reset} />
                </>
              ) : recording ? (
                <Button title="Stop" variant="danger" onPress={stopRecording} size="lg" />
              ) : (
                <Button title={`Record up to ${maxDurationSec}s`} onPress={startRecording} size="lg" />
              )}
              {error && (
                <View style={{ marginTop: spacing.sm }}>
                  <Pill label={error.toUpperCase()} color={colors.danger} textColor="#1a0000" />
                </View>
              )}
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cameraWrap: { flex: 1 },
  statusBar: {
    position: 'absolute',
    top: spacing.lg,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bottomBar: {
    position: 'absolute',
    bottom: spacing.xxxl,
    left: spacing.xl,
    right: spacing.xl,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  // unused style kept to silence "borderRadius mapping" hints
  videoPreview: { flex: 1, backgroundColor: colors.bgElevated, borderRadius: radius.md },
});
