import { useFocusEffect } from "@react-navigation/native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import ScalePressable from "../../src/components/ScalePressable";
import { getCheckInsForGoal } from "../../src/db/checkins";
import { deleteGoal, getGoalById, updateGoal } from "../../src/db/goals";
import { getOrCreateCurrentYear } from "../../src/db/year";
import { CheckInRecord, GoalRecord } from "../../src/db/types";

const categories = [
  "Health",
  "Career",
  "Finance",
  "Personal",
  "Learning",
  "Relationships",
  "Other"
];

const statuses = ["Not started", "In progress", "Completed"];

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

export default function GoalDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const goalId = Number(params.id);

  const [goal, setGoal] = useState<GoalRecord | null>(null);
  const [title, setTitle] = useState("");
  const [titleError, setTitleError] = useState<string | null>(null);
  const [category, setCategory] = useState(categories[0]);
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState(statuses[0]);
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [setupLocked, setSetupLocked] = useState(false);

  const loadData = useCallback(async () => {
    if (!goalId) {
      return;
    }
    setLoading(true);
    try {
      const record = await getGoalById(goalId);
      if (!record) {
        Alert.alert("Goal not found");
        router.back();
        return;
      }
      setGoal(record);
      setTitle(record.title);
      setCategory(record.category);
      setDescription(record.description ?? "");
      setStatus(record.status);
      const checkInItems = await getCheckInsForGoal(record.id);
      setCheckIns(checkInItems);
      const year = await getOrCreateCurrentYear();
      setSetupLocked(year.setupLocked);
    } finally {
      setLoading(false);
    }
  }, [goalId, router]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const checkInSummary = useMemo(() => {
    return checkIns.map((item) => ({
      month: months[item.month - 1],
      progress: item.progressLevel,
      note: item.note
    }));
  }, [checkIns]);

  const handleSave = async () => {
    if (!goal) {
      return;
    }
    if (setupLocked) {
      return;
    }
    if (!title.trim()) {
      setTitleError("Title is required.");
      return;
    }
    setSaving(true);
    try {
      const currentMonth = new Date().getMonth() + 1;
      const completedMonth =
        status === "Completed"
          ? goal.status === "Completed"
            ? goal.completedMonth ?? currentMonth
            : currentMonth
          : null;
      const updated: GoalRecord = {
        ...goal,
        title: title.trim(),
        category,
        description: description.trim() ? description.trim() : null,
        status,
        completedMonth
      };
      await updateGoal(updated);
      setGoal(updated);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to update goal.";
      Alert.alert("Unable to save goal", message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!goal) {
      return;
    }
    Alert.alert(
      "Delete goal?",
      "This removes the goal and its check-ins.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteGoal(goal.id);
            router.back();
          }
        }
      ]
    );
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
      <Text style={styles.sectionTitle}>Goal Detail</Text>
      <Text style={styles.label}>Title</Text>
      <TextInput
        style={[
          styles.input,
          titleError ? styles.inputError : null,
          setupLocked && styles.inputDisabled
        ]}
        value={title}
        onChangeText={(value) => {
          setTitle(value);
          if (titleError) {
            setTitleError(null);
          }
        }}
        placeholderTextColor={colors.textMuted}
        editable={!setupLocked}
      />
      {titleError ? <Text style={styles.errorText}>{titleError}</Text> : null}
      {setupLocked ? (
        <Text style={styles.lockedText}>
          Year setup is locked. Goals cannot be edited.
        </Text>
      ) : null}

      <Text style={styles.label}>Category</Text>
      <View style={styles.chipRow}>
        {categories.map((item) => (
          <ScalePressable
            key={item}
            onPress={() => setCategory(item)}
            style={[
              styles.chip,
              category === item && styles.chipSelected,
              setupLocked && styles.chipDisabled
            ]}
            scaleTo={0.96}
            disabled={setupLocked}
          >
            <Text
              style={[
                styles.chipText,
                category === item && styles.chipTextSelected
              ]}
            >
              {item}
            </Text>
          </ScalePressable>
        ))}
      </View>

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[
          styles.input,
          styles.multiline,
          setupLocked && styles.inputDisabled
        ]}
        value={description}
        onChangeText={setDescription}
        placeholderTextColor={colors.textMuted}
        multiline
        editable={!setupLocked}
      />

      <Text style={styles.label}>Status</Text>
      <View style={styles.chipRow}>
        {(setupLocked ? statuses : statuses.slice(0, 2)).map((item) => (
          <ScalePressable
            key={item}
            onPress={() => setStatus(item)}
            style={[
              styles.chip,
              status === item && styles.chipSelected
            ]}
            scaleTo={0.96}
          >
            <Text
              style={[
                styles.chipText,
                status === item && styles.chipTextSelected
              ]}
            >
              {item}
            </Text>
          </ScalePressable>
        ))}
      </View>

      {!setupLocked ? (
        <ScalePressable
          style={styles.primaryButton}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.primaryButtonText}>
            {saving ? "Saving..." : "Save Changes"}
          </Text>
        </ScalePressable>
      ) : null}

      {setupLocked ? (
        <ScalePressable
          style={styles.secondaryButton}
          onPress={() => router.push(`/checkins/${goal.id}`)}
        >
          <Text style={styles.secondaryButtonText}>Monthly Check-ins</Text>
        </ScalePressable>
      ) : null}

      {setupLocked ? (
        <>
          <Text style={styles.sectionTitle}>Monthly Progress</Text>
          {checkInSummary.length === 0 ? (
            <Text style={styles.subtleText}>No check-ins yet.</Text>
          ) : (
            checkInSummary.map((item) => (
              <View key={item.month} style={styles.checkInCard}>
                <View style={styles.checkInHeader}>
                  <Text style={styles.checkInMonth}>{item.month}</Text>
                  <View
                    style={[
                      styles.progressBadge,
                      item.progress === "Good progress" && styles.progressGood,
                      item.progress === "Some progress" && styles.progressSome,
                      item.progress === "No progress" && styles.progressNone
                    ]}
                  >
                    <Text style={styles.progressBadgeText}>
                      {item.progress}
                    </Text>
                  </View>
                </View>
                {item.note ? (
                  <Text style={styles.checkInNote}>{item.note}</Text>
                ) : null}
              </View>
            ))
          )}
        </>
      ) : null}

      {!setupLocked ? (
        <Pressable style={styles.deleteButton} onPress={handleDelete}>
          <Text style={styles.deleteButtonText}>Delete Goal</Text>
        </Pressable>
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
  danger: "#f87171",
  progressGood: "#34d399",
  progressSome: "#fbbf24",
  progressNone: "#f87171",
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
    marginTop: 12,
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
  inputError: {
    borderColor: colors.danger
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
    backgroundColor: "rgba(15, 23, 42, 0.6)"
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
    fontWeight: "600"
  },
  chipTextSelected: {
    color: colors.textPrimary,
    fontWeight: "700"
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
  secondaryButton: {
    marginTop: 12,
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
  subtleText: {
    color: colors.textSecondary
  },
  checkInCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    backgroundColor: colors.cardSoft
  },
  checkInHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6
  },
  checkInMonth: {
    fontWeight: "700",
    color: colors.textPrimary
  },
  progressBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    borderColor: "rgba(56, 189, 248, 0.4)"
  },
  progressBadgeText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.2
  },
  progressGood: {
    backgroundColor: "rgba(52, 211, 153, 0.18)",
    borderColor: "rgba(52, 211, 153, 0.5)"
  },
  progressSome: {
    backgroundColor: "rgba(251, 191, 36, 0.18)",
    borderColor: "rgba(251, 191, 36, 0.5)"
  },
  progressNone: {
    backgroundColor: "rgba(248, 113, 113, 0.18)",
    borderColor: "rgba(248, 113, 113, 0.5)"
  },
  checkInNote: {
    marginTop: 6,
    color: colors.textPrimary
  },
  deleteButton: {
    marginTop: 24,
    alignItems: "center"
  },
  deleteButtonText: {
    color: colors.danger,
    fontWeight: "700"
  },
  errorText: {
    color: colors.danger,
    marginTop: 6
  },
  lockedText: {
    color: colors.textSecondary,
    marginTop: 8
  },
  disabledButton: {
    opacity: 0.5
  }
});
