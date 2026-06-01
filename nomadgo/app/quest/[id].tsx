import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../../src/theme';
import { QCText } from '../../src/components/ui/Text';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { Pill } from '../../src/components/ui/Badge';
import { QuestTypeIcon } from '../../src/components/quest/QuestTypeIcon';
import { TriviaPrompt } from '../../src/components/quest/TriviaPrompt';
import { QRScanner } from '../../src/components/quest/QRScanner';
import { PhotoCapture, PhotoSubmitInfo } from '../../src/components/quest/PhotoCapture';
import { SocialQuestProof } from '../../src/components/quest/SocialQuestProof';
import { CalisthenicsVideo } from '../../src/components/quest/CalisthenicsVideo';
import { useQuestStore } from '../../src/stores/questStore';
import { useLocationStore } from '../../src/stores/locationStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { fetchAllQuests, completeQuest } from '../../src/lib/data';
import {
  canCompleteQuest,
  skipProofValidation,
} from '../../src/lib/demoHelpers';
import { distanceMeters, formatDistance } from '../../src/lib/distance';
import { cancelExpiryWarning, scheduleExpiryWarning } from '../../src/lib/notifications';
import { Quest } from '../../src/types';

/** Doc Section 7.2: photo must be taken within 50 m of the pin to count. */
const PHOTO_EXIF_GATE_METERS = 50;
/** Generic GPS gate radius: max(quest.radius, 50 m). */
const GPS_GATE_FLOOR_METERS = 50;

export default function ActiveQuestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const active = useQuestStore((s) => s.active);
  const setActive = useQuestStore((s) => s.setActive);
  const lat = useLocationStore((s) => s.lat);
  const lng = useLocationStore((s) => s.lng);
  const isMocked = useLocationStore((s) => s.isMocked);
  const useDemoLocation = useSettingsStore((s) => s.useDemoLocation);
  const profile = usePlayerStore((s) => s.profile);
  const relaxedDemo = skipProofValidation(isMocked, useDemoLocation);
  const awardXp = usePlayerStore((s) => s.awardXp);
  const markComplete = usePlayerStore((s) => s.markQuestComplete);
  const [quest, setQuest] = useState<Quest | null>(active?.quest ?? null);
  const [answer, setAnswer] = useState('');
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [proofSummary, setProofSummary] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [socialOpen, setSocialOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const expiryNotifId = useRef<string | null>(null);

  useEffect(() => {
    if (quest || !id) return;
    const fromActive = active?.quest.id === id ? active.quest : null;
    if (fromActive) {
      setQuest(fromActive);
      return;
    }
    fetchAllQuests()
      .then((list) => {
        const found = list.find((q) => q.id === id);
        if (found) {
          setQuest(found);
        } else {
          setLoadFailed(true);
        }
      })
      .catch(() => setLoadFailed(true));
  }, [id, quest, active?.quest]);

  // Schedule the 15-min-before-expiry warning when this screen opens with an
  // active quest, cancel it on unmount/completion.
  useEffect(() => {
    let cancelled = false;
    if (active?.accepted.expires_at && quest) {
      scheduleExpiryWarning({ id: quest.id, title: quest.title }, active.accepted.expires_at).then((id) => {
        if (!cancelled) expiryNotifId.current = id;
      });
    }
    return () => {
      cancelled = true;
      cancelExpiryWarning(expiryNotifId.current);
      expiryNotifId.current = null;
    };
  }, [active?.accepted.expires_at, quest]);

  const distance = useMemo(() => {
    if (!quest) return 0;
    return distanceMeters(lat, lng, quest.lat, quest.lng);
  }, [quest, lat, lng]);

  if (!quest) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          {loadFailed ? (
            <>
              <QCText variant="h2">Quest not found</QCText>
              <Button title="Back to map" onPress={() => router.back()} style={{ marginTop: spacing.lg }} />
            </>
          ) : (
            <QCText>Loading quest…</QCText>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const gateMeters = Math.max(GPS_GATE_FLOOR_METERS, quest.radius_meters);
  const inRange = canCompleteQuest(distance, gateMeters, isMocked, useDemoLocation);

  const handleQRScanned = (payload: string, matched: boolean) => {
    setScanOpen(false);
    if (matched) {
      setProofUrl(payload);
      setProofSummary(`QR matched: ${payload.slice(0, 30)}`);
    } else {
      setError(`QR mismatch — expected something else, got "${payload}".`);
    }
  };

  const handlePhotoSubmit = (info: PhotoSubmitInfo) => {
    setPhotoOpen(false);
    setProofUrl(info.url);
    if (info.exifLat != null && info.exifLng != null) {
      const exifDist = distanceMeters(info.exifLat, info.exifLng, quest.lat, quest.lng);
      if (exifDist > PHOTO_EXIF_GATE_METERS) {
        setError(
          `Photo EXIF GPS is ${Math.round(exifDist)}m from the pin (max ${PHOTO_EXIF_GATE_METERS}m). Take another from the location.`,
        );
        setProofSummary(`Photo (EXIF too far: ${Math.round(exifDist)}m)`);
        return;
      }
      setProofSummary(`Photo within ${Math.round(exifDist)}m of pin`);
    } else {
      setProofSummary(`Photo (no EXIF GPS — manual review)`);
    }
  };

  const handleVideoSubmit = (url: string, durationSec: number) => {
    setVideoOpen(false);
    setProofUrl(url);
    setProofSummary(`Video proof, ${durationSec}s`);
  };

  const handleSocialSubmit = (info: { proofUrl: string | null; status: 'pending_review' | 'mock' }) => {
    setSocialOpen(false);
    setProofUrl(info.proofUrl);
    setProofSummary(`Social proof submitted (${info.status})`);
  };

  const validateAnswer = (): string | null => {
    if (relaxedDemo) return null;
    if ((quest.type === 'trivia' || quest.type === 'puzzle' || quest.type === 'boss') && quest.answer) {
      if (answer.trim().toLowerCase() !== quest.answer.trim().toLowerCase()) {
        return 'That is not the right answer. Look around for clues.';
      }
    }
    return null;
  };

  const validateProof = (): string | null => {
    if (relaxedDemo) return null;
    if (quest.type === 'scan' && !proofSummary?.startsWith('QR matched')) {
      return 'Scan the quest QR first.';
    }
    if (quest.type === 'photo' && !proofUrl) {
      return 'Capture photo proof first.';
    }
    if (quest.type === 'social' && !proofUrl && !proofSummary) {
      return 'Submit your social proof first.';
    }
    return null;
  };

  const demoFillProof = () => {
    if (quest.type === 'scan') {
      setProofSummary('QR matched: demo');
      setProofUrl('demo://qr');
    } else if (quest.type === 'photo' || quest.type === 'social') {
      setProofUrl('demo://photo');
      setProofSummary('Demo proof submitted');
    }
    setError(null);
  };

  const onComplete = async () => {
    setError(null);
    if (!inRange) {
      setError(`Walk within ${gateMeters}m of the pin first (demo allows ${800}m).`);
      return;
    }
    const answerErr = validateAnswer();
    if (answerErr) {
      setError(answerErr);
      return;
    }
    const proofErr = validateProof();
    if (proofErr) {
      setError(proofErr);
      return;
    }
    setSubmitting(true);
    try {
      const result = await completeQuest(profile.id, quest.id, proofUrl);
      const award = awardXp(result.xp_earned, result.multiplier);
      markComplete(quest.id);
      setActive(null);
      cancelExpiryWarning(expiryNotifId.current);
      expiryNotifId.current = null;
      router.replace({
        pathname: '/quest/complete',
        params: {
          xp: String(result.xp_earned),
          leveledUp: award.leveledUp ? '1' : '0',
          title: quest.title,
        },
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Something went wrong.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <View style={styles.header}>
          <QuestTypeIcon type={quest.type} chaos={quest.chaos_mode} size={64} />
          <View style={{ flex: 1, marginLeft: spacing.lg }}>
            <QCText variant="caption" color="textMuted">
              ACTIVE QUEST
            </QCText>
            <QCText variant="h1">{quest.title}</QCText>
          </View>
        </View>

        <View style={styles.statRow}>
          <Card style={styles.statCard}>
            <QCText variant="caption" color="textMuted">DISTANCE</QCText>
            <QCText variant="h2" color={inRange ? 'success' : 'warning'}>
              {formatDistance(distance)}
            </QCText>
            <QCText variant="caption" color="textDim">
              Gate {gateMeters}m
            </QCText>
          </Card>
          <Card style={styles.statCard}>
            <QCText variant="caption" color="textMuted">REWARD</QCText>
            <QCText variant="h2" color="xp">
              {quest.xp_reward} XP
            </QCText>
            <QCText variant="caption" color="textDim">
              {quest.difficulty.toUpperCase()}
            </QCText>
          </Card>
        </View>

        <Card style={{ marginTop: spacing.lg }}>
          <QCText variant="caption" color="textMuted">OBJECTIVE</QCText>
          <QCText variant="body" style={{ marginTop: spacing.xs }}>
            {quest.description}
          </QCText>
        </Card>

        {(quest.type === 'trivia' || quest.type === 'puzzle' || quest.type === 'boss') && quest.prompt && (
          <>
            <TriviaPrompt type={quest.type} prompt={quest.prompt} value={answer} onChange={setAnswer} />
            {relaxedDemo && quest.answer && (
              <QCText variant="caption" color="textDim" style={{ marginTop: spacing.xs }}>
                Demo answer: {quest.answer}
              </QCText>
            )}
          </>
        )}

        {quest.type === 'scan' && (
          <Card style={{ marginTop: spacing.lg }}>
            <QCText variant="caption" color="textMuted">QR SCAN</QCText>
            <QCText variant="body" style={{ marginTop: spacing.xs }}>
              Scan the QR code at the pin to verify your visit.
            </QCText>
            <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
              <Button
                title={proofSummary?.startsWith('QR matched') ? 'Re-scan QR' : 'Open scanner'}
                onPress={() => setScanOpen(true)}
                variant={proofSummary?.startsWith('QR matched') ? 'secondary' : 'primary'}
              />
              {relaxedDemo && (
                <Button title="Demo: mark scanned" variant="ghost" onPress={demoFillProof} />
              )}
            </View>
          </Card>
        )}

        {quest.type === 'photo' && (
          <Card style={{ marginTop: spacing.lg }}>
            <QCText variant="caption" color="textMuted">PHOTO PROOF</QCText>
            <QCText variant="body" style={{ marginTop: spacing.xs }}>
              Capture a photo from the pin. EXIF GPS is checked against the quest
              location (must be within {PHOTO_EXIF_GATE_METERS}m).
            </QCText>
            <View style={{ marginTop: spacing.md }}>
              <Button
                title={proofUrl ? 'Retake photo' : 'Capture photo'}
                onPress={() => setPhotoOpen(true)}
                variant={proofUrl ? 'secondary' : 'primary'}
              />
            </View>
          </Card>
        )}

        {quest.type === 'social' && (
          <Card style={{ marginTop: spacing.lg }}>
            <QCText variant="caption" color="textMuted">SOCIAL PROOF</QCText>
            <QCText variant="body" style={{ marginTop: spacing.xs }}>
              Photo + honor system. Stored as <QCText weight="700">pending_review</QCText> until a moderator approves.
              For calisthenics quests you can also submit a short video.
            </QCText>
            <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
              <Button
                title={proofUrl ? 'Resubmit social proof' : 'Submit social proof'}
                onPress={() => setSocialOpen(true)}
                variant={proofUrl ? 'secondary' : 'primary'}
              />
              <Button
                title="Submit video proof instead"
                onPress={() => setVideoOpen(true)}
                variant="ghost"
              />
            </View>
          </Card>
        )}

        {quest.type === 'boss' && (
          <Card style={{ marginTop: spacing.lg }}>
            <QCText variant="caption" color="textMuted">BOSS</QCText>
            <QCText variant="body" style={{ marginTop: spacing.xs }}>
              Multi-step legendary quest. Answer the riddle above to claim the 1000 XP reward.
            </QCText>
          </Card>
        )}

        {proofSummary && (
          <View style={{ marginTop: spacing.md }}>
            <Pill label={proofSummary.toUpperCase()} color={colors.bgElevated} textColor={colors.accent} />
          </View>
        )}

        {error && (
          <View style={{ marginTop: spacing.md }}>
            <Pill label={error.toUpperCase()} color={colors.danger} textColor="#1a0000" />
          </View>
        )}

        {relaxedDemo && (
          <Button
            title="Complete without proof"
            variant="secondary"
            onPress={onComplete}
            loading={submitting}
            style={{ marginTop: spacing.lg }}
          />
        )}

        <View style={{ marginTop: spacing.xl, gap: spacing.sm }}>
          <Button
            title={submitting ? 'Submitting...' : 'Complete Quest'}
            onPress={onComplete}
            loading={submitting}
            size="lg"
            disabled={submitting}
          />
          <Button
            title="Abandon"
            variant="ghost"
            onPress={() => {
              setActive(null);
              cancelExpiryWarning(expiryNotifId.current);
              expiryNotifId.current = null;
              router.back();
            }}
          />
        </View>

        <QCText variant="caption" color="textDim" style={{ marginTop: spacing.lg, textAlign: 'center' }}>
          Quest expires {active ? new Date(active.accepted.expires_at).toLocaleTimeString() : 'in 2 hours'}.
        </QCText>
      </ScrollView>

      <QRScanner
        expected={quest.answer ?? null}
        visible={scanOpen}
        onClose={() => setScanOpen(false)}
        onScan={handleQRScanned}
      />
      <PhotoCapture
        userId={profile.id}
        questId={quest.id}
        questLat={quest.lat}
        questLng={quest.lng}
        visible={photoOpen}
        onClose={() => setPhotoOpen(false)}
        onSubmit={handlePhotoSubmit}
      />
      <SocialQuestProof
        userId={profile.id}
        questId={quest.id}
        visible={socialOpen}
        onClose={() => setSocialOpen(false)}
        onSubmit={handleSocialSubmit}
      />
      <CalisthenicsVideo
        userId={profile.id}
        questId={quest.id}
        visible={videoOpen}
        onClose={() => setVideoOpen(false)}
        onSubmit={handleVideoSubmit}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  statRow: { flexDirection: 'row', gap: spacing.md },
  statCard: { flex: 1 },
});
