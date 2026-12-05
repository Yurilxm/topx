/**
 * Root layout com providers globais.
 */

import React from 'react';
import { Stack } from 'expo-router';
import { WorkoutProvider } from '../context/WorkoutContext';
import { Colors } from '../constants/theme';

export default function RootLayout() {
  return (
    <WorkoutProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)/editor" />
        <Stack.Screen name="(auth)/workout" />
        <Stack.Screen name="(auth)/summary" />
      </Stack>
    </WorkoutProvider>
  );
}