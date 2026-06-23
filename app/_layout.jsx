import React from 'react';
import { Slot } from 'expo-router';
import { LanguageProvider } from '../contexts/LanguageContext';
import { AuthProvider } from '../contexts/AuthContext';

export default function RootLayout() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <Slot />
      </LanguageProvider>
    </AuthProvider>
  );
}