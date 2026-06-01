/**
 * QR Scanner used by Scan-type quests.
 *
 * Uses the new expo-camera CameraView with barcodeScannerSettings={ barcodeTypes: ['qr'] }.
 * Calls back exactly once with the decoded payload. On web (where CameraView is
 * essentially a no-op) we render a textbox so the demo still works in browsers.
 *
 * The Active Quest screen passes the expected payload (or null = any QR) and
 * the component decides whether the scan counts.
 */
import React, { useState } from 'react';
import { Modal, View, StyleSheet, Pressable, Platform, TextInput } from 'react-native';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { colors, radius, spacing } from '../../theme';
import { QCText } from '../ui/Text';
import { Button } from '../ui/Button';
import { Pill } from '../ui/Badge';

interface Props {
  /** Optional expected QR payload. When set, only this exact string counts as a match. */
  expected?: string | null;
  visible: boolean;
  onClose: () => void;
  onScan: (payload: string, matched: boolean) => void;
}

export function QRScanner({ expected, visible, onClose, onScan }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [manualInput, setManualInput] = useState('');

  const handleResult = (payload: string) => {
    if (scanned) return;
    setScanned(true);
    const matched = expected == null || payload.trim() === expected.trim();
    onScan(payload, matched);
  };

  const reset = () => {
    setScanned(false);
    setManualInput('');
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => { reset(); onClose(); }}>
      <View style={styles.container}>
        <View style={styles.header}>
          <QCText variant="h2">Scan the QR</QCText>
          <Pressable onPress={() => { reset(); onClose(); }}>
            <QCText variant="caption" color="textMuted">CLOSE</QCText>
          </Pressable>
        </View>

        {Platform.OS === 'web' ? (
          <View style={styles.webFallback}>
            <QCText variant="body" color="textMuted">
              Web preview cannot access the rear camera. Type the QR payload manually
              to simulate a scan.
            </QCText>
            <TextInput
              value={manualInput}
              onChangeText={setManualInput}
              placeholder="QR contents"
              placeholderTextColor={colors.textDim}
              style={styles.input}
              autoCapitalize="none"
            />
            <Button
              title="Submit"
              onPress={() => handleResult(manualInput.trim() || 'NOMADGO_QR_DEMO')}
            />
          </View>
        ) : !permission ? (
          <View style={styles.center}>
            <QCText>Requesting camera...</QCText>
          </View>
        ) : !permission.granted ? (
          <View style={styles.center}>
            <QCText variant="body" color="textMuted" style={{ textAlign: 'center', marginBottom: spacing.lg }}>
              We need camera access to scan QR codes.
            </QCText>
            <Button title="Allow camera" onPress={() => { void requestPermission(); }} />
          </View>
        ) : (
          <View style={styles.cameraWrap}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={(result: BarcodeScanningResult) => handleResult(result.data)}
            />
            <View pointerEvents="none" style={styles.reticle} />
            <View style={styles.bottomBar}>
              {expected ? (
                <Pill label={`EXPECTED: ${expected}`} color={colors.bgCard} textColor={colors.textMuted} />
              ) : (
                <Pill label="ANY QR ACCEPTED" color={colors.bgCard} textColor={colors.textMuted} />
              )}
              {scanned && (
                <View style={{ marginTop: spacing.md }}>
                  <Button title="Scan again" variant="ghost" onPress={reset} />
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
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cameraWrap: {
    flex: 1,
  },
  reticle: {
    position: 'absolute',
    left: '15%',
    right: '15%',
    top: '25%',
    bottom: '25%',
    borderWidth: 3,
    borderColor: colors.accent,
    borderRadius: radius.lg,
    backgroundColor: 'transparent',
  },
  bottomBar: {
    position: 'absolute',
    bottom: spacing.xxxl,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  webFallback: {
    flex: 1,
    padding: spacing.xl,
    gap: spacing.md,
  },
  input: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    color: colors.text,
    fontSize: 16,
  },
});
