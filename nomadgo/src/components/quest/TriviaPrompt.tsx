/**
 * Compact prompt + answer card used for trivia, puzzle and boss quests.
 * Doc Section 4.4 calls for a clean question card with a text field; here
 * it is, with light visual differentiation per type.
 */
import React from 'react';
import { TextInput, StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { Card } from '../ui/Card';
import { Pill } from '../ui/Badge';
import { QCText } from '../ui/Text';
import { QuestType } from '../../types';

interface Props {
  type: QuestType;
  prompt: string;
  value: string;
  onChange: (v: string) => void;
  /** Optional hint shown under the input. */
  hint?: string;
}

const LABEL: Partial<Record<QuestType, string>> = {
  trivia: 'TRIVIA QUESTION',
  puzzle: 'PUZZLE',
  boss: 'BOSS RIDDLE',
};

export function TriviaPrompt({ type, prompt, value, onChange, hint }: Props) {
  return (
    <Card style={{ marginTop: spacing.lg }}>
      <View style={styles.row}>
        <QCText variant="caption" color="textMuted">
          {LABEL[type] ?? 'PROMPT'}
        </QCText>
        {type === 'boss' && (
          <Pill label="LEGENDARY" color={colors.gold} textColor="#0B1020" />
        )}
      </View>
      <QCText variant="body" style={{ marginTop: spacing.xs }}>
        {prompt}
      </QCText>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Type your answer..."
        placeholderTextColor={colors.textDim}
        style={styles.input}
        autoCapitalize="characters"
      />
      {hint && (
        <QCText variant="caption" color="textDim" style={{ marginTop: spacing.xs }}>
          {hint}
        </QCText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  input: {
    marginTop: spacing.md,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    color: colors.text,
    fontSize: 18,
  },
});
