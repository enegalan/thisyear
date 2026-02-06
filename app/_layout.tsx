import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { initDatabase } from "../src/db/database";
import "../global.css";

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    initDatabase()
      .then(() => {
        if (mounted) {
          setReady(true);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err instanceof Error ? err.message : "DB init failed.");
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!ready) {
    return (
      <View style={styles.centered}>
        {error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : (
          <ActivityIndicator size="large" />
        )}
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerTitleAlign: "center",
        headerStyle: {
          backgroundColor: "#0f172a"
        },
        headerTintColor: "#f8fafc",
        headerShadowVisible: false,
        headerTitleStyle: {
          fontWeight: "700"
        }
      }}
    >
      <Stack.Screen name="index" options={{ title: "ThisYear" }} />
      <Stack.Screen name="checkins/index" options={{ title: "Check-ins" }} />
      <Stack.Screen name="goals/new" options={{ title: "New Goal" }} />
      <Stack.Screen name="goals/[id]" options={{ title: "Goal" }} />
      <Stack.Screen
        name="checkins/[goalId]"
        options={{ title: "Monthly Check-in" }}
      />
      <Stack.Screen name="review" options={{ title: "Annual Review" }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24
  },
  errorText: {
    color: "#b00020",
    textAlign: "center"
  }
});
