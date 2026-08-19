import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as GoogleAuth from 'expo-auth-session/providers/google';
import { colors } from '../theme';
import { googleAuthConfig, googleSignInEnabled } from '../config';
import { signInWithGoogleIdToken } from '../services/authService';

WebBrowser.maybeCompleteAuthSession();

/**
 * Google sign-in via expo-auth-session. Hidden until native OAuth client IDs
 * are configured in src/config.ts — see README "Enabling Google Sign-In".
 */
export function GoogleSignInButton() {
  const [busy, setBusy] = useState(false);
  const [request, response, promptAsync] = GoogleAuth.useIdTokenAuthRequest({
    clientId: googleAuthConfig.webClientId,
    androidClientId: googleAuthConfig.androidClientId || undefined,
    iosClientId: googleAuthConfig.iosClientId || undefined,
  });

  useEffect(() => {
    async function finish() {
      if (response?.type !== 'success') return;
      const idToken = response.params?.id_token;
      if (!idToken) return;
      setBusy(true);
      try {
        await signInWithGoogleIdToken(idToken);
      } catch (e) {
        Alert.alert('Google sign-in failed', (e as Error).message);
      } finally {
        setBusy(false);
      }
    }
    finish();
  }, [response]);

  if (!googleSignInEnabled) return null;

  return (
    <TouchableOpacity
      style={styles.button}
      disabled={!request || busy}
      onPress={() => promptAsync()}
    >
      <Text style={styles.g}>G</Text>
      <Text style={styles.label}>{busy ? 'Signing in…' : 'Continue with Google'}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 13,
    marginTop: 12,
  },
  g: { fontSize: 18, fontWeight: '800', color: '#4285F4', marginRight: 10 },
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
});
