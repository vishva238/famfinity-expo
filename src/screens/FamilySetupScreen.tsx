import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Button, Input } from '../components/ui';
import { colors } from '../theme';
import { createFamily, joinFamily } from '../services/familyService';
import { signOut } from '../services/authService';
import { useAuth } from '../context/AuthContext';

/**
 * Shown after sign-in when the user has no family yet.
 * Replaces the Flutter InviteScreen, where "Create Family" popped a
 * navigator with nothing to pop and left the user stuck — here the
 * AuthContext notices the new familyId and App.tsx switches to the tabs.
 */
export default function FamilySetupScreen() {
  const { profile, user } = useAuth();
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);

  async function handleCreate() {
    setCreating(true);
    try {
      await createFamily(familyName || 'My Family');
    } catch (e) {
      Alert.alert('Could not create family', (e as Error).message);
    } finally {
      setCreating(false);
    }
  }

  async function handleJoin() {
    if (!inviteCode.trim()) {
      Alert.alert('Missing code', 'Please enter the invite code you received.');
      return;
    }
    setJoining(true);
    try {
      await joinFamily(inviteCode);
    } catch (e) {
      Alert.alert('Could not join family', (e as Error).message);
    } finally {
      setJoining(false);
    }
  }

  const firstName =
    (profile?.name ?? user?.displayName ?? '').split(' ')[0] || 'there';

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Hi {firstName} 👋</Text>
        <Text style={styles.subtitle}>
          Set up your family space to start sharing lists, chat, calendar and more.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Join an existing family</Text>
          <Text style={styles.cardHint}>
            Ask a family member for the invite code (shown on their Profile screen).
          </Text>
          <Input
            value={inviteCode}
            onChangeText={setInviteCode}
            placeholder="Paste invite code"
            autoCapitalize="none"
          />
          <Button title="Join family" onPress={handleJoin} loading={joining} />
        </View>

        <Text style={styles.or}>or</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Create a new family</Text>
          <Input
            value={familyName}
            onChangeText={setFamilyName}
            placeholder="Family name (e.g. The Sharmas)"
          />
          <Button
            title="Create family"
            variant="secondary"
            onPress={handleCreate}
            loading={creating}
          />
        </View>

        <Button title="Sign out" variant="ghost" onPress={() => signOut()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 8,
    marginBottom: 24,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 6 },
  cardHint: { fontSize: 13, color: colors.textSecondary, marginBottom: 12 },
  or: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginVertical: 16,
    fontWeight: '600',
  },
});
