/**
 * Photo verification component for `photo` quests.
 *
 * Two paths to submit:
 *   1) Take a fresh photo with expo-camera (rear camera, EXIF GPS preserved).
 *   2) Pick from library with expo-image-picker (EXIF preserved).
 *
 * The component uploads the resulting URI to Supabase Storage and resolves
 * with the public URL + the EXIF GPS pair when present. The caller decides
 * whether the EXIF GPS is close enough to the quest pin to count as proof.
 */
import React, { useRef, useState } from 'react';
import { Modal, View, StyleSheet, Image, Pressable, Platform } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { colors, radius, spacing } from '../../theme';
import { QCText } from '../ui/Text';
import { Button } from '../ui/Button';
import { Pill } from '../ui/Badge';
import { uploadProof } from '../../lib/storage';

interface Props {
  userId: string;
  questId: string;
  /** Optional quest GPS — used to compute EXIF distance after capture. */
  questLat?: number;
  questLng?: number;
  visible: boolean;
  onClose: () => void;
  onSubmit: (info: PhotoSubmitInfo) => void;
}

export interface PhotoSubmitInfo {
  uri: string;
  url: string;
  exifLat: number | null;
  exifLng: number | null;
  source: 'camera' | 'library';
}

export function PhotoCapture({ userId, questId, visible, onClose, onSubmit }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [preview, setPreview] = useState<PhotoSubmitInfo | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const camRef = useRef<CameraView>(null);

  const reset = () => {
    setPreview(null);
    setError(null);
  };

  const takePhoto = async () => {
    setError(null);
    if (!camRef.current) return;
    try {
      const result = await camRef.current.takePictureAsync({
        quality: 0.7,
        exif: true,
      });
      if (!result) {
        setError('Failed to capture photo.');
        return;
      }
      const exif = (result.exif as Record<string, unknown> | undefined) ?? {};
      const lat = pickExifNumber(exif, 'GPSLatitude');
      const lng = pickExifNumber(exif, 'GPSLongitude');
      setPreview({
        uri: result.uri,
        url: result.uri,
        exifLat: lat,
        exifLng: lng,
        source: 'camera',
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown camera error';
      setError(msg);
    }
  };

  const pickPhoto = async () => {
    setError(null);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setError('Photo library permission denied.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
        exif: true,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const exif = (asset.exif as Record<string, unknown> | undefined) ?? {};
      const lat = pickExifNumber(exif, 'GPSLatitude');
      const lng = pickExifNumber(exif, 'GPSLongitude');
      setPreview({
        uri: asset.uri,
        url: asset.uri,
        exifLat: lat,
        exifLng: lng,
        source: 'library',
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown picker error';
      setError(msg);
    }
  };

  const submit = async () => {
    if (!preview) return;
    setUploading(true);
    try {
      const uploaded = await uploadProof({
        userId,
        questId,
        uri: preview.uri,
        kind: 'photo',
      });
      onSubmit({ ...preview, url: uploaded.url });
      reset();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Upload failed';
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => { reset(); onClose(); }}>
      <View style={styles.container}>
        <View style={styles.header}>
          <QCText variant="h2">Photo Proof</QCText>
          <Pressable onPress={() => { reset(); onClose(); }}>
            <QCText variant="caption" color="textMuted">CLOSE</QCText>
          </Pressable>
        </View>

        {preview ? (
          <View style={styles.previewWrap}>
            <Image source={{ uri: preview.uri }} style={styles.preview} resizeMode="cover" />
            <View style={{ padding: spacing.lg, gap: spacing.sm }}>
              <Pill
                label={
                  preview.exifLat != null && preview.exifLng != null
                    ? `EXIF GPS ${preview.exifLat.toFixed(4)}, ${preview.exifLng.toFixed(4)}`
                    : 'NO EXIF GPS - manual review'
                }
                color={preview.exifLat != null ? colors.bgElevated : colors.warning}
                textColor={preview.exifLat != null ? colors.text : '#0B1020'}
              />
              {error && <Pill label={error.toUpperCase()} color={colors.danger} textColor="#1a0000" />}
              <Button title={uploading ? 'Uploading...' : 'Submit proof'} onPress={submit} loading={uploading} size="lg" />
              <Button title="Retake" variant="ghost" onPress={reset} />
            </View>
          </View>
        ) : Platform.OS === 'web' ? (
          <View style={styles.center}>
            <QCText variant="body" color="textMuted" style={{ textAlign: 'center', marginBottom: spacing.lg }}>
              Web preview cannot capture EXIF GPS. Pick a photo from disk to simulate proof.
            </QCText>
            <Button title="Pick photo" onPress={pickPhoto} />
            {error && (
              <View style={{ marginTop: spacing.md }}>
                <Pill label={error.toUpperCase()} color={colors.danger} textColor="#1a0000" />
              </View>
            )}
          </View>
        ) : !permission ? (
          <View style={styles.center}>
            <QCText>Requesting camera...</QCText>
          </View>
        ) : !permission.granted ? (
          <View style={styles.center}>
            <QCText variant="body" color="textMuted" style={{ textAlign: 'center', marginBottom: spacing.lg }}>
              We need camera access to capture photo proof.
            </QCText>
            <Button title="Allow camera" onPress={() => { void requestPermission(); }} />
            <View style={{ marginTop: spacing.md }}>
              <Button title="Pick from library instead" variant="ghost" onPress={pickPhoto} />
            </View>
          </View>
        ) : (
          <View style={styles.cameraWrap}>
            <CameraView ref={camRef} style={StyleSheet.absoluteFill} facing="back" />
            <View style={styles.bottomBar}>
              <Button title="Take photo" onPress={takePhoto} size="lg" />
              <View style={{ height: spacing.sm }} />
              <Button title="Pick from library" variant="ghost" onPress={pickPhoto} />
            </View>
            {error && (
              <View style={styles.errBar}>
                <Pill label={error.toUpperCase()} color={colors.danger} textColor="#1a0000" />
              </View>
            )}
          </View>
        )}
      </View>
    </Modal>
  );
}

function pickExifNumber(exif: Record<string, unknown>, key: string): number | null {
  const v = exif?.[key];
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const n = parseFloat(v);
    if (!isNaN(n)) return n;
  }
  return null;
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
  bottomBar: {
    position: 'absolute',
    bottom: spacing.xxxl,
    left: spacing.xl,
    right: spacing.xl,
  },
  errBar: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.lg,
    right: spacing.lg,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  previewWrap: { flex: 1 },
  preview: { flex: 1, width: '100%', backgroundColor: colors.bgElevated, borderRadius: radius.md },
});
