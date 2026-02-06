import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import ScalePressable from "../src/components/ScalePressable";
import { getOrCreateCurrentYear, updateYear } from "../src/db/year";
import { YearRecord } from "../src/db/types";

export default function AnnualReviewScreen() {
  const [yearRecord, setYearRecord] = useState<YearRecord | null>(null);
  const [completed, setCompleted] = useState("");
  const [notCompleted, setNotCompleted] = useState("");
  const [lessons, setLessons] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const year = await getOrCreateCurrentYear();
      setYearRecord(year);
      setCompleted(year.reviewCompleted ?? "");
      setNotCompleted(year.reviewNotCompleted ?? "");
      setLessons(year.reviewLessons ?? "");
      setNotes(year.reviewNotes ?? "");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleSave = async () => {
    if (!yearRecord) {
      return;
    }
    setSaving(true);
    try {
      const updated: YearRecord = {
        ...yearRecord,
        reviewCompleted: completed.trim() ? completed.trim() : null,
        reviewNotCompleted: notCompleted.trim() ? notCompleted.trim() : null,
        reviewLessons: lessons.trim() ? lessons.trim() : null,
        reviewNotes: notes.trim() ? notes.trim() : null
      };
      await updateYear(updated);
      setYearRecord(updated);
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

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.sectionTitle}>Annual Review</Text>

      <Text style={styles.label}>Goals completed</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={completed}
        onChangeText={setCompleted}
        placeholderTextColor={colors.textMuted}
        multiline
      />

      <Text style={styles.label}>Goals not completed</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={notCompleted}
        onChangeText={setNotCompleted}
        placeholderTextColor={colors.textMuted}
        multiline
      />

      <Text style={styles.label}>Key lessons learned</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={lessons}
        onChangeText={setLessons}
        placeholderTextColor={colors.textMuted}
        multiline
      />

      <Text style={styles.label}>Notes for next year</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={notes}
        onChangeText={setNotes}
        placeholderTextColor={colors.textMuted}
        multiline
      />

      <ScalePressable
        style={styles.primaryButton}
        onPress={handleSave}
        disabled={saving}
      >
        <Text style={styles.primaryButtonText}>
          {saving ? "Saving..." : "Save Review"}
        </Text>
      </ScalePressable>
    </ScrollView>
  );
}

const colors = {
  background: "#0f172a",
  surface: "#111827",
  textPrimary: "#f8fafc",
  textSecondary: "#cbd5f5",
  textMuted: "#64748b",
  accentDark: "#0ea5e9",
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
    minHeight: 90,
    textAlignVertical: "top"
  },
  primaryButton: {
    marginTop: 24,
    backgroundColor: colors.accentDark,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: colors.accentDark,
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
