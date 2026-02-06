import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import ScalePressable from "../src/components/ScalePressable";
import { getCheckInsForGoal } from "../src/db/checkins";
import { getGoals, moveGoal } from "../src/db/goals";
import {
  getOrCreateCurrentYear,
  lockYear,
  resetForNewYear,
  updateYear
} from "../src/db/year";
import { GoalRecord, YearRecord } from "../src/db/types";

export default function HomeScreen() {
  const router = useRouter();
  const scrollRef = useRef<ScrollView | null>(null);
  const scrollY = useRef(0);
  const [yearRecord, setYearRecord] = useState<YearRecord | null>(null);
  const [wordOfYear, setWordOfYear] = useState("");
  const [note, setNote] = useState("");
  const [goals, setGoals] = useState<GoalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progressedCount, setProgressedCount] = useState(0);
  const [noProgressCount, setNoProgressCount] = useState(0);
  const [overdueGoals, setOverdueGoals] = useState<GoalRecord[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const currentYear = new Date().getFullYear();
      let year = await getOrCreateCurrentYear();
      if (year.year !== currentYear) {
        year = await resetForNewYear(currentYear);
      }
      setYearRecord(year);
      setWordOfYear(year.wordOfYear ?? "");
      setNote(year.note ?? "");
      const goalList = await getGoals(year.id);
      setGoals(goalList);
      const currentMonth = new Date().getMonth() + 1;
      let progressed = 0;
      let noProgress = 0;
      const overdue: GoalRecord[] = [];
      for (const goal of goalList) {
        const checkIns = await getCheckInsForGoal(goal.id);
        const current = checkIns.find((item) => item.month === currentMonth);
        if (current && current.progressLevel !== "No progress") {
          progressed += 1;
        } else {
          noProgress += 1;
        }
        const lastProgress = checkIns
          .filter((item) => item.progressLevel !== "No progress")
          .sort((left, right) => right.month - left.month)[0];
        const monthsSince =
          lastProgress ? currentMonth - lastProgress.month : currentMonth;
        if (monthsSince >= 2) {
          overdue.push(goal);
        }
      }
      setProgressedCount(progressed);
      setNoProgressCount(noProgress);
      setOverdueGoals(overdue);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const completedCount = useMemo(() => {
    return goals.filter((goal) => goal.status === "Completed").length;
  }, [goals]);

  const now = useMemo(() => new Date(), []);
  const isEndOfMonth = now.getDate() >= 25;
  const isEndOfYear = now.getMonth() === 11 && now.getDate() >= 15;
  const allCompleted =
    goals.length > 0 &&
    goals.every((goal) => goal.status === "Completed");
  const hasIncomplete = goals.some((goal) => goal.status !== "Completed");
  const setupLocked = yearRecord?.setupLocked ?? false;

  const handleSaveYear = useCallback(async () => {
    if (!yearRecord) {
      return;
    }
    if (setupLocked) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const updated: YearRecord = {
        ...yearRecord,
        year: yearRecord.year,
        wordOfYear: wordOfYear.trim() ? wordOfYear.trim() : null,
        note: note.trim() ? note.trim() : null
      };
      await updateYear(updated);
      setYearRecord(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save year.");
    } finally {
      setSaving(false);
    }
  }, [note, wordOfYear, yearRecord, setupLocked]);

  const handleFinalizeSetup = useCallback(async () => {
    if (!yearRecord) {
      return;
    }
    if (goals.length === 0) {
      setError("Add at least one goal before finishing setup.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const updated = await lockYear(yearRecord);
      setYearRecord(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to lock year.");
    } finally {
      setSaving(false);
    }
  }, [goals.length, yearRecord]);

  const handleMoveGoal = useCallback(
    async (goalId: number, direction: "up" | "down") => {
      const previousScroll = scrollY.current;
      await moveGoal(goalId, direction);
      await loadData();
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ y: previousScroll, animated: false });
      });
    },
    [loadData]
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      ref={scrollRef}
      contentContainerStyle={styles.container}
      onScroll={(event) => {
        scrollY.current = event.nativeEvent.contentOffset.y;
      }}
      scrollEventThrottle={16}
    >
      {!setupLocked ? (
        <>
          <Text style={styles.sectionTitle}>Year Setup</Text>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <View style={styles.card}>
            <Text style={styles.label}>Current Year</Text>
            <Text style={styles.yearValue}>
              {yearRecord ? yearRecord.year : new Date().getFullYear()}
            </Text>
            <Text style={styles.label}>Word of the Year (optional)</Text>
            <TextInput
              style={styles.input}
              value={wordOfYear}
              onChangeText={setWordOfYear}
              placeholder="Focus"
              placeholderTextColor={colors.textMuted}
            />
            <Text style={styles.label}>Year Intention / Note (optional)</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              value={note}
              onChangeText={setNote}
              placeholder="What matters most this year?"
              placeholderTextColor={colors.textMuted}
              multiline
            />
            <ScalePressable
              style={styles.primaryButton}
              onPress={handleSaveYear}
              disabled={saving}
            >
              <Text style={styles.primaryButtonText}>
                {saving ? "Saving..." : "Save Details"}
              </Text>
            </ScalePressable>
            <ScalePressable
              style={styles.finishButton}
              onPress={handleFinalizeSetup}
              disabled={saving}
            >
              <Text style={styles.finishButtonText}>
                {saving ? "Saving..." : "Finish Year Setup"}
              </Text>
            </ScalePressable>
          </View>
        </>
      ) : (
        <>
          <Text style={styles.sectionTitle}>This Month</Text>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <View style={styles.card}>
            <Text style={styles.monthTitle}>
              {new Date().toLocaleString("en-US", { month: "long" })}
            </Text>
            <Text style={styles.subtleText}>
              Update each goal with monthly progress.
            </Text>
            <ScalePressable
              style={styles.primaryButton}
              onPress={() => (goals.length > 0 ? router.push("/checkins") : null)}
              disabled={goals.length === 0}
            >
              <Text style={styles.primaryButtonText}>
                {goals.length === 0 ? "No goals yet" : "Start Check-ins"}
              </Text>
            </ScalePressable>
          </View>
          <View style={[styles.card, styles.summaryCard]}>
            <Text style={styles.sectionTitle}>Monthly Summary</Text>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{progressedCount}</Text>
                <Text style={styles.summaryLabel}>Progressed</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{noProgressCount}</Text>
                <Text style={styles.summaryLabel}>No update</Text>
              </View>
            </View>
            {overdueGoals.length > 0 ? (
              <View style={styles.overdueList}>
                <Text style={styles.overdueTitle}>
                  Needs attention ({overdueGoals.length})
                </Text>
                {overdueGoals.slice(0, 3).map((goal) => (
                  <Text key={goal.id} style={styles.overdueItem}>
                    • {goal.title}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        </>
      )}

      {!setupLocked && goals.length === 0 ? (
        <View style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>Start the year</Text>
          <Text style={styles.noticeText}>
            Add your goals for the current year to get started.
          </Text>
          <ScalePressable
            style={styles.secondaryButton}
            onPress={() => router.push("/goals/new")}
          >
            <Text style={styles.secondaryButtonText}>Add First Goal</Text>
          </ScalePressable>
        </View>
      ) : null}

      {allCompleted ? (
        <View style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>All goals completed</Text>
          <Text style={styles.noticeText}>
            You have completed every goal for this year.
          </Text>
          <ScalePressable
            style={styles.secondaryButton}
            onPress={() => router.push("/review")}
          >
            <Text style={styles.secondaryButtonText}>Open Annual Review</Text>
          </ScalePressable>
        </View>
      ) : null}

      {isEndOfMonth && goals.length > 0 ? (
        <View style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>End of month check-in</Text>
          <Text style={styles.noticeText}>
            Log monthly progress for each goal before the month ends.
          </Text>
          <ScalePressable
            style={styles.secondaryButton}
            onPress={() => router.push(`/checkins/${goals[0].id}`)}
          >
            <Text style={styles.secondaryButtonText}>Start Check-in</Text>
          </ScalePressable>
        </View>
      ) : null}

      {isEndOfYear && hasIncomplete ? (
        <View style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>Year ending soon</Text>
          <Text style={styles.noticeText}>
            Some goals are still incomplete. Review your year and capture
            learnings.
          </Text>
          <ScalePressable
            style={styles.secondaryButton}
            onPress={() => router.push("/review")}
          >
            <Text style={styles.secondaryButtonText}>Open Annual Review</Text>
          </ScalePressable>
        </View>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {setupLocked ? "Monthly Progress" : "Goals"}
        </Text>
        {!setupLocked ? (
          <ScalePressable
            style={styles.secondaryButton}
            onPress={() => router.push("/goals/new")}
          >
            <Text style={styles.secondaryButtonText}>Add Goal</Text>
          </ScalePressable>
        ) : null}
      </View>
      <Text style={styles.subtleText}>
        Progress: {completedCount}/{goals.length} completed
      </Text>
      {goals.length === 0 ? (
        <Text style={styles.subtleText}>
          No goals yet. Add up to 7 goals for the year.
        </Text>
      ) : null}
      {goals.map((goal, index) => (
        <View key={goal.id} style={styles.goalCard}>
          <View style={styles.goalHeader}>
            <Text style={styles.goalTitle}>{goal.title}</Text>
            <View
              style={[
                styles.statusBadge,
                goal.status === "Completed" && styles.statusBadgeCompleted,
                goal.status === "In progress" && styles.statusBadgeInProgress,
                goal.status === "Not started" && styles.statusBadgeNotStarted
              ]}
            >
              <Text style={styles.goalStatus}>{goal.status}</Text>
            </View>
          </View>
          <Text style={styles.goalMeta}>{goal.category}</Text>
          {goal.description ? (
            <Text style={styles.goalDescription}>{goal.description}</Text>
          ) : null}
          <View style={styles.goalActions}>
            <Pressable
              style={styles.linkButton}
              onPress={() => router.push(`/goals/${goal.id}`)}
            >
              <Text style={styles.linkButtonText}>Details</Text>
            </Pressable>
            <Pressable
              style={styles.linkButton}
              onPress={() => router.push(`/checkins/${goal.id}`)}
            >
              <Text style={styles.linkButtonText}>
                {setupLocked ? "Update Month" : "Check-ins"}
              </Text>
            </Pressable>
            {!setupLocked ? (
              <View style={styles.reorderGroup}>
                <ScalePressable
                  style={[
                    styles.reorderButton,
                    index === 0 && styles.disabledButton
                  ]}
                  onPress={() => handleMoveGoal(goal.id, "up")}
                  disabled={index === 0}
                  accessibilityRole="button"
                  accessibilityLabel="Move goal up"
                  scaleTo={0.95}
                >
                  <Ionicons
                    name="chevron-up"
                    size={16}
                    color={colors.textPrimary}
                  />
                </ScalePressable>
                <ScalePressable
                  style={[
                    styles.reorderButton,
                    index === goals.length - 1 && styles.disabledButton
                  ]}
                  onPress={() => handleMoveGoal(goal.id, "down")}
                  disabled={index === goals.length - 1}
                  accessibilityRole="button"
                  accessibilityLabel="Move goal down"
                  scaleTo={0.95}
                >
                  <Ionicons
                    name="chevron-down"
                    size={16}
                    color={colors.textPrimary}
                  />
                </ScalePressable>
              </View>
            ) : null}
          </View>
        </View>
      ))}

      {setupLocked && (isEndOfYear || allCompleted) ? (
        <ScalePressable
          style={styles.secondaryButton}
          onPress={() => router.push("/review")}
        >
          <Text style={styles.secondaryButtonText}>Annual Review</Text>
        </ScalePressable>
      ) : null}
    </ScrollView>
  );
}

const colors = {
  background: "#0f172a",
  surface: "#111827",
  card: "#1f2937",
  cardSoft: "#223046",
  textPrimary: "#f8fafc",
  textSecondary: "#cbd5f5",
  textMuted: "#64748b",
  accent: "#38bdf8",
  accentDark: "#0ea5e9",
  success: "#34d399",
  warning: "#fbbf24",
  danger: "#f87171",
  border: "rgba(148, 163, 184, 0.2)"
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
    backgroundColor: colors.background
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 24,
    marginBottom: 8
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
    color: colors.textPrimary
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
  inputDisabled: {
    opacity: 0.6
  },
  yearValue: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 4
  },
  monthTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 4
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: "top"
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4
  },
  primaryButton: {
    marginTop: 16,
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
  secondaryButton: {
    backgroundColor: colors.accent,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: "center"
  },
  secondaryButtonText: {
    color: "#0b1220",
    fontWeight: "700"
  },
  errorText: {
    color: colors.danger,
    marginBottom: 8
  },
  lockedText: {
    marginTop: 12,
    color: colors.textSecondary,
    fontWeight: "600"
  },
  finishButton: {
    marginTop: 12,
    backgroundColor: "rgba(52, 211, 153, 0.2)",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(52, 211, 153, 0.4)"
  },
  finishButtonText: {
    color: colors.textPrimary,
    fontWeight: "700",
    letterSpacing: 0.3
  },
  noticeCard: {
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.3)"
  },
  summaryCard: {
    marginTop: 16
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8
  },
  summaryItem: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.textPrimary
  },
  summaryLabel: {
    marginTop: 4,
    color: colors.textSecondary,
    fontWeight: "600"
  },
  overdueList: {
    marginTop: 12
  },
  overdueTitle: {
    color: colors.textPrimary,
    fontWeight: "700",
    marginBottom: 6
  },
  overdueItem: {
    color: colors.textSecondary,
    marginBottom: 4
  },
  noticeTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 6,
    color: colors.textPrimary
  },
  noticeText: {
    color: colors.textSecondary,
    marginBottom: 12
  },
  subtleText: {
    color: colors.textSecondary,
    marginBottom: 12
  },
  goalCard: {
    backgroundColor: colors.cardSoft,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12
  },
  goalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  goalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary
  },
  goalStatus: {
    fontSize: 12,
    color: colors.textPrimary,
    fontWeight: "700",
    letterSpacing: 0.3
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(56, 189, 248, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.4)"
  },
  statusBadgeCompleted: {
    backgroundColor: "rgba(52, 211, 153, 0.2)",
    borderColor: "rgba(52, 211, 153, 0.45)"
  },
  statusBadgeInProgress: {
    backgroundColor: "rgba(56, 189, 248, 0.2)",
    borderColor: "rgba(56, 189, 248, 0.45)"
  },
  statusBadgeNotStarted: {
    backgroundColor: "rgba(148, 163, 184, 0.18)",
    borderColor: "rgba(148, 163, 184, 0.4)"
  },
  goalMeta: {
    marginTop: 4,
    color: colors.textSecondary
  },
  goalDescription: {
    marginTop: 6,
    color: colors.textPrimary
  },
  goalActions: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10
  },
  linkButton: {
    marginRight: 12
  },
  linkButtonText: {
    color: colors.accent,
    fontWeight: "700"
  },
  reorderGroup: {
    flexDirection: "row",
    marginLeft: "auto"
  },
  reorderButton: {
    backgroundColor: "rgba(148, 163, 184, 0.15)",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginLeft: 6
  },
  disabledButton: {
    opacity: 0.5
  }
});
