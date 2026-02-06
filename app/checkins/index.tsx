import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";

import ScalePressable from "../../src/components/ScalePressable";
import { getCheckInsForGoal } from "../../src/db/checkins";
import { getGoals } from "../../src/db/goals";
import { getOrCreateCurrentYear } from "../../src/db/year";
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

export default function CheckInsOverviewScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [goals, setGoals] = useState<GoalRecord[]>([]);
  const [checkinsByGoal, setCheckinsByGoal] = useState<
    Record<number, CheckInRecord[]>
  >({});
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().getMonth() + 1
  );
  const currentMonth = useMemo(() => new Date().getMonth() + 1, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const year = await getOrCreateCurrentYear();
      const goalList = await getGoals(year.id);
      setGoals(goalList);
      const entries = await Promise.all(
        goalList.map(async (goal) => {
          const items = await getCheckInsForGoal(goal.id);
          return [goal.id, items] as const;
        })
      );
      const map: Record<number, CheckInRecord[]> = {};
      entries.forEach(([id, items]) => {
        map[id] = items;
      });
      setCheckinsByGoal(map);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const getMonthlyProgress = useCallback(
    (goalId: number): CheckInRecord | null => {
      const items = checkinsByGoal[goalId] ?? [];
      return (
        items.find((item) => item.month === selectedMonth) ?? null
      );
    },
    [checkinsByGoal, selectedMonth]
  );

  const getImportance = useCallback(
    (goalId: number): "Low" | "Medium" | "High" => {
      const items = checkinsByGoal[goalId] ?? [];
      const latestProgress = items
        .filter((item) => item.progressLevel !== "No progress")
        .sort((left, right) => right.month - left.month)[0];
      const monthsSince = latestProgress
        ? currentMonth - latestProgress.month
        : currentMonth;
      if (monthsSince >= 3) {
        return "High";
      }
      if (monthsSince >= 2) {
        return "Medium";
      }
      return "Low";
    },
    [checkinsByGoal, currentMonth]
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.sectionTitle}>Monthly Check-ins</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.monthRow}
      >
        {months.map((month, index) => {
          const value = index + 1;
          const isFuture = value > currentMonth;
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
            </ScalePressable>
          );
        })}
      </ScrollView>

      {goals.length === 0 ? (
        <Text style={styles.subtleText}>No goals available.</Text>
      ) : (
        goals.map((goal) => {
          const progress = getMonthlyProgress(goal.id);
          const importance = getImportance(goal.id);
          const completedMonth =
            goal.completedMonth === undefined ? null : goal.completedMonth;
          const isAfterCompletion =
            completedMonth !== null && selectedMonth > completedMonth;
          return (
            <View key={goal.id} style={styles.goalCard}>
              <View style={styles.goalHeader}>
                <Text style={styles.goalTitle}>{goal.title}</Text>
                <View
                  style={[
                    styles.importanceBadge,
                    importance === "High" && styles.importanceHigh,
                    importance === "Medium" && styles.importanceMedium
                  ]}
                >
                  <Text style={styles.importanceText}>{importance}</Text>
                </View>
              </View>
              <Text style={styles.goalMeta}>{goal.category}</Text>
              <View style={styles.progressRow}>
                <Text style={styles.progressLabel}>
                  {isAfterCompletion
                    ? "Completed"
                    : progress
                      ? progress.progressLevel
                      : "No progress"}
                </Text>
                <ScalePressable
                  style={[
                    styles.updateButton,
                    isAfterCompletion && styles.updateButtonDisabled
                  ]}
                  onPress={() =>
                    isAfterCompletion ? null : router.push(`/checkins/${goal.id}`)
                  }
                  disabled={isAfterCompletion}
                >
                  <Text style={styles.updateButtonText}>Update</Text>
                </ScalePressable>
              </View>
              {progress?.note ? (
                <Text style={styles.progressNote}>{progress.note}</Text>
              ) : null}
            </View>
          );
        })
      )}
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
    marginBottom: 8,
    color: colors.textPrimary
  },
  monthRow: {
    paddingVertical: 6,
    paddingRight: 6,
    marginBottom: 12
  },
  monthChip: {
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
  goalMeta: {
    marginTop: 4,
    color: colors.textSecondary
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    justifyContent: "space-between"
  },
  progressLabel: {
    color: colors.textPrimary,
    fontWeight: "600"
  },
  progressNote: {
    marginTop: 8,
    color: colors.textSecondary
  },
  updateButton: {
    backgroundColor: colors.accentDark,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2
  },
  updateButtonDisabled: {
    opacity: 0.5
  },
  updateButtonText: {
    color: colors.textPrimary,
    fontWeight: "700"
  },
  importanceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(148, 163, 184, 0.18)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.4)"
  },
  importanceHigh: {
    backgroundColor: "rgba(248, 113, 113, 0.2)",
    borderColor: "rgba(248, 113, 113, 0.5)"
  },
  importanceMedium: {
    backgroundColor: "rgba(251, 191, 36, 0.2)",
    borderColor: "rgba(251, 191, 36, 0.5)"
  },
  importanceText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.2
  },
  subtleText: {
    color: colors.textSecondary
  }
});
