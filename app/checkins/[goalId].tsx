import { useFocusEffect } from "@react-navigation/native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import ScalePressable from "../../src/components/ScalePressable";
import { getCheckInsForGoal, upsertCheckIn } from "../../src/db/checkins";
import { getGoalById } from "../../src/db/goals";
import { CheckInRecord, GoalRecord } from "../../src/db/types";

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

const progressLevels = ["No progress", "Some progress", "Good progress"];

export default function CheckInScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const goalId = Number(params.goalId);

  const [goal, setGoal] = useState<GoalRecord | null>(null);
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().getMonth() + 1
  );
  const [progressLevel, setProgressLevel] = useState(progressLevels[0]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const currentMonth = useMemo(() => new Date().getMonth() + 1, []);

  const loadData = useCallback(async () => {
    if (!goalId) {
      return;
    }
    setLoading(true);
    try {
      const record = await getGoalById(goalId);
      if (!record) {
        router.back();
        return;
      }
      setGoal(record);
      const checkInItems = await getCheckInsForGoal(record.id);
      setCheckIns(checkInItems);
    } finally {
      setLoading(false);
    }
  }, [goalId, router]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const checkInMap = useMemo(() => {
    const map = new Map<number, CheckInRecord>();
    checkIns.forEach((item) => {
      map.set(item.month, item);
    });
    return map;
  }, [checkIns]);

  useEffect(() => {
    const existing = checkInMap.get(selectedMonth);
    if (existing) {
      setProgressLevel(existing.progressLevel);
      setNote(existing.note ?? "");
    } else {
      setProgressLevel(progressLevels[0]);
      setNote("");
    }
  }, [checkInMap, selectedMonth]);

  const maxAllowedMonth = goal?.completedMonth
    ? Math.min(currentMonth, goal.completedMonth)
    : currentMonth;

  const handleSave = async () => {
    if (!goal) {
      return;
    }
    if (selectedMonth > maxAllowedMonth) {
      return;
    }
    setSaving(true);
    try {
      await upsertCheckIn(
        goal.id,
        selectedMonth,
        progressLevel,
        note.trim() ? note.trim() : null
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!goal) {
    return null;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.sectionTitle}>{goal.title}</Text>
      <Text style={styles.subtleText}>{goal.category}</Text>

      <Text style={styles.label}>Month</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.monthRow}
      >
        {months.map((month, index) => {
          const value = index + 1;
          const hasCheckIn = checkInMap.has(value);
          const isFuture = value > maxAllowedMonth;
          return (
            <ScalePressable
              key={month}
              onPress={() => setSelectedMonth(value)}
              style={[
                styles.monthChip,
                selectedMonth === value && styles.monthChipSelected,
                isFuture && styles.monthChipDisabled
              ]}
              scaleTo={0.96}
              disabled={isFuture}
            >
              <Text
                style={[
                  styles.monthText,
                  selectedMonth === value && styles.monthTextSelected,
                  isFuture && styles.monthTextDisabled
                ]}
              >
                {month}
              </Text>
              {hasCheckIn ? <View style={styles.monthDot} /> : null}
            </ScalePressable>
          );
        })}
      </ScrollView>

      <Text style={styles.label}>Progress</Text>
      <View style={styles.chipRow}>
        {progressLevels.map((level) => (
          <ScalePressable
            key={level}
            onPress={() => setProgressLevel(level)}
            style={[
              styles.chip,
              progressLevel === level && styles.chipSelected
            ]}
            scaleTo={0.96}
          >
            <Text
              style={[
                styles.chipText,
                progressLevel === level && styles.chipTextSelected
              ]}
            >
              {level}
            </Text>
          </ScalePressable>
        ))}
      </View>

      <Text style={styles.label}>Note (optional)</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={note}
        onChangeText={setNote}
        placeholder="Short reflection for the month"
        placeholderTextColor={colors.textMuted}
        multiline
      />

      <ScalePressable
        style={styles.primaryButton}
        onPress={handleSave}
        disabled={saving}
      >
        <Text style={styles.primaryButtonText}>
          {saving ? "Saving..." : "Save Check-in"}
        </Text>
      </ScalePressable>
    </ScrollView>
  );
}

const colors = {
  background: "#0f172a",
  surface: "#111827",
  card: "#1f2937",
  textPrimary: "#f8fafc",
  textSecondary: "#cbd5f5",
  textMuted: "#64748b",
  accent: "#38bdf8",
  accentDark: "#0ea5e9",
  success: "#34d399",
  border: "rgba(148, 163, 184, 0.2)"
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
    backgroundColor: colors.background
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
    color: colors.textPrimary
  },
  subtleText: {
    color: colors.textSecondary,
    marginBottom: 12
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 10,
    color: colors.textSecondary
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.surface,
    color: colors.textPrimary
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: "top"
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap"
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    flexDirection: "row",
    alignItems: "center"
  },
  chipSelected: {
    backgroundColor: "rgba(56, 189, 248, 0.2)",
    borderColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },
  chipText: {
    color: colors.textSecondary,
    marginRight: 6,
    fontWeight: "600"
  },
  chipTextSelected: {
    color: colors.textPrimary,
    fontWeight: "700"
  },
  monthRow: {
    paddingVertical: 6,
    paddingRight: 6
  },
  monthChip: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    marginRight: 10,
    backgroundColor: "rgba(15, 23, 42, 0.7)"
  },
  monthChipSelected: {
    borderColor: colors.accent,
    backgroundColor: "rgba(56, 189, 248, 0.2)",
    shadowColor: colors.accent,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },
  monthChipDisabled: {
    opacity: 0.4
  },
  monthText: {
    color: colors.textSecondary,
    fontWeight: "600"
  },
  monthTextSelected: {
    color: colors.textPrimary,
    fontWeight: "700"
  },
  monthTextDisabled: {
    color: colors.textMuted
  },
  monthDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.success,
    marginLeft: 8
  },
  primaryButton: {
    marginTop: 24,
    backgroundColor: colors.accentDark,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: colors.accent,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4
  },
  primaryButtonText: {
    color: colors.textPrimary,
    fontWeight: "700",
    letterSpacing: 0.4
  },
  disabledButton: {
    opacity: 0.5
  }
});
