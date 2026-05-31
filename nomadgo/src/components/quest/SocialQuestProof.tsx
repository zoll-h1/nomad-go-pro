/**
 * Social-quest proof: a photo + an honor-system checkbox + an optional caption.
 * The submission is stored as `pending_review` so the quest is awarded
 * conditionally on a (later) human moderation pass.
 */
import React, { useState } from 'react';
import { Modal, View, StyleSheet, Pressable, TextInput, Image } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { QCText } from '../ui/Text';
import { Button } from '../ui/Button';
import { Pill } from '../ui/Badge';
import { Card } from '../ui/Card';
import { PhotoCapture, PhotoSubmitInfo } from './PhotoCapture';
import { recordSocialProof } from '../../lib/storage';

interface Props {
  userId: string;
  questId: string;
  visible: boolean;
  onClose: () => void;
  onSubmit: (info: { proofUrl: string | null; status: 'pending_review' | 'mock' }) => void;
}

export function SocialQuestProof({ userId, questId, visible, onClose, onSubmit }: Props) {
  const [photoOpen, setPhotoOpen] = useState(false);
  const [photo, setPhoto] = useState<PhotoSubmitInfo | null>(null);
  const [caption, setCaption] = useState('');
  const [honor, setHonor] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setPhoto(null);
    setCaption('');
    setHonor(false);
    setError(null);
  };

  const submit = async () => {
    setError(null);
    if (!honor) {
      setError('You must confirm you actually did the thing.');
      return;
    }
    setBusy(true);
    try {
      const res = await recordSocialProof({
        userId,
        questId,
        proofUrl: photo?.url ?? null,
        honorChecked: honor,
        caption,
      });
      onSubmit({ proofUrl: photo?.url ?? null, status: res.status });
      reset();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Submit failed';
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => { reset(); onClose(); }}>
      <View style={styles.container}>
        <View style={styles.header}>
          <QCText variant="h2">Social Proof</QCText>
          <Pressable onPress={() => { reset(); onClose(); }}>
            <QCText variant="caption" color="textMuted">CLOSE</QCText>
          </Pressable>
        </View>

        <View style={{ padding: spacing.lg, gap: spacing.md, flex: 1 }}>
          <Card>
            <QCText variant="caption" color="textMuted">PHOTO PROOF</QCText>
            {photo ? (
              <View style={{ marginTop: spacing.sm }}>
                <Image source={{ uri: photo.uri }} style={styles.preview} resizeMode="cover" />
                <Pressable onPress={() => setPhotoOpen(true)} style={{ marginTop: spacing.xs }}>
                  <QCText variant="bodySm" color="accent">Replace</QCText>
                </Pressable>
              </View>
            ) : (
              <View style={{ marginTop: spacing.sm }}>
                <QCText variant="bodySm" color="textMuted">
                  Photo strongly recommended. Doesn't have to show the other person's face.
                </QCText>
                <View style={{ marginTop: spacing.sm }}>
                  <Button title="Take or pick a photo" variant="secondary" onPress={() => setPhotoOpen(true)} />
                </View>
              </View>
            )}
          </Card>

          <Card>
            <QCText variant="caption" color="textMuted">CAPTION (optional)</QCText>
            <TextInput
              value={caption}
              onChangeText={setCaption}
              placeholder="What happened? Reviewers will read this."
              placeholderTextColor={colors.textDim}
              multiline
              style={styles.input}
            />
          </Card>

          <Pressable onPress={() => setHonor(!honor)}>
            <Card>
              <View style={styles.honorRow}>
                <View style={[styles.checkbox, honor && styles.checkboxOn]}>
                  {honor && <QCText variant="caption" style={{ color: '#0B1020' }}>YES</QCText>}
                </View>
                <QCText variant="body" style={{ flex: 1, marginLeft: spacing.md }}>
                  I actually did this. I understand fake submissions get my account flagged.
                </QCText>
              </View>
            </Card>
          </Pressable>

          {error && <Pill label={error.toUpperCase()} color={colors.danger} textColor="#1a0000" />}

          <View style={{ marginTop: 'auto', gap: spacing.sm }}>
            <Pill label="STATUS: PENDING REVIEW" color={colors.bgElevated} textColor={colors.warning} />
            <Button title={busy ? 'Submitting...' : 'Submit for review'} loading={busy} onPress={submit} size="lg" />
          </View>
        </View>

        <PhotoCapture
          userId={userId}
          questId={questId}
          visible={photoOpen}
          onClose={() => setPhotoOpen(false)}
          onSubmit={(info) => {
            setPhoto(info);
            setPhotoOpen(false);
          }}
        />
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
  preview: {
    width: '100%',
    height: 200,
    borderRadius: radius.md,
    backgroundColor: colors.bgElevated,
  },
  input: {
    marginTop: spacing.sm,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    color: colors.text,
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  honorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
});
