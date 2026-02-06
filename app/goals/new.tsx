import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import ScalePressable from "../../src/components/ScalePressable";
import { createGoal } from "../../src/db/goals";
import { getOrCreateCurrentYear } from "../../src/db/year";

const categories = [
  "Health",
  "Career",
  "Finance",
  "Personal",
  "Learning",
  "Relationships",
  "Other"
];

const statuses = ["Not started", "In progress"];

export default function NewGoalScreen() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [titleError, setTitleError] = useState<string | null>(null);
  const [category, setCategory] = useState(categories[0]);
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState(statuses[0]);
  const [saving, setSaving] = useState(false);
  const [setupLocked, setSetupLocked] = useState(false);

  const loadYearLock = async () => {
    const year = await getOrCreateCurrentYear();
    setSetupLocked(year.setupLocked);
  };

  useEffect(() => {
    loadYearLock();
  }, []);

  const handleSave = async () => {
    if (setupLocked) {
      return;
    }
    if (!title.trim()) {
      setTitleError("Title is required.");
      return;
    }
    setSaving(true);
    try {
      const year = await getOrCreateCurrentYear();
      await createGoal(
        year.id,
        title.trim(),
        category,
        description.trim() ? description.trim() : null,
        status
      );
      router.back();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to create goal.";
      Alert.alert("Unable to save goal", message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {setupLocked ? (
        <Text style={styles.lockedText}>
          Year setup is locked. You cannot add goals.
        </Text>
      ) : null}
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
        placeholder="Run a half marathon"
        placeholderTextColor={colors.textMuted}
        editable={!setupLocked}
      />
      {titleError ? <Text style={styles.errorText}>{titleError}</Text> : null}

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

      <Text style={styles.label}>Description (optional)</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={description}
        onChangeText={setDescription}
        placeholder="Short context or reminder"
        placeholderTextColor={colors.textMuted}
        multiline
        editable={!setupLocked}
      />

      <Text style={styles.label}>Status</Text>
      <View style={styles.chipRow}>
        {statuses.map((item) => (
          <ScalePressable
            key={item}
            onPress={() => setStatus(item)}
            style={[
              styles.chip,
              status === item && styles.chipSelected,
              setupLocked && styles.chipDisabled
            ]}
            scaleTo={0.96}
            disabled={setupLocked}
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

      <ScalePressable
        style={styles.primaryButton}
        onPress={handleSave}
        disabled={saving || setupLocked}
      >
        <Text style={styles.primaryButtonText}>
          {saving ? "Saving..." : "Save Goal"}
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
  danger: "#f87171",
  border: "rgba(148, 163, 184, 0.2)"
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
    backgroundColor: colors.background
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
  chipDisabled: {
    opacity: 0.6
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
  errorText: {
    color: colors.danger,
    marginTop: 6
  },
  lockedText: {
    color: colors.textSecondary,
    marginBottom: 12
  },
  disabledButton: {
    opacity: 0.5
  }
});
