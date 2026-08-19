import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../context/AuthContext';
import { colors, memberColor } from '../theme';
import { Avatar, Button, Input, LoadingScreen } from '../components/ui';
import { PromptModal } from '../components/modals';
import { updateMyProfile } from '../services/profileService';
import { signOut } from '../services/authService';
import {
  inviteByEmail,
  leaveFamily,
  removeMember,
  renameFamily,
} from '../services/familyService';

export default function ProfileScreen() {
  const { user, profile, family, members } = useAuth();
  const [name, setName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [newImageUri, setNewImageUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showInvite, setShowInvite] = useState(false);

  // Initialize the fields once from loaded data. Unlike the Flutter app,
  // background snapshots never clobber what the user is typing.
  useEffect(() => {
    setName(profile?.name ?? user?.displayName ?? '');
  }, [profile?.id]);

  useEffect(() => {
    setFamilyName(family?.name ?? '');
  }, [family?.id]);

  if (!user) return <LoadingScreen />;

  const isOwner = family?.createdBy === user.uid;
  const dirty =
    name.trim() !== (profile?.name ?? '') ||
    (family ? familyName.trim() !== family.name : false) ||
    !!newImageUri;

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets?.length) {
      setNewImageUri(result.assets[0].uri);
    }
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('Missing name', 'Your name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateMyProfile(name, newImageUri);
      if (family && familyName.trim() && familyName.trim() !== family.name) {
        await renameFamily(family.id, familyName);
      }
      setNewImageUri(null);
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (e) {
      Alert.alert('Could not save profile', (e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function confirmSignOut() {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
    ]);
  }

  function confirmLeaveFamily() {
    if (!family) return;
    Alert.alert(
      'Leave family',
      `Leave “${family.name}”? You'll need an invite code to rejoin.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: () =>
            leaveFamily(family.id).catch((e) =>
              Alert.alert('Could not leave family', e.message)
            ),
        },
      ]
    );
  }

  function confirmRemove(memberId: string, memberName: string) {
    if (!family) return;
    Alert.alert('Remove member', `Remove ${memberName} from the family?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () =>
          removeMember(family.id, memberId).catch((e) =>
            Alert.alert('Could not remove member', e.message)
          ),
      },
    ]);
  }

  async function shareInviteCode() {
    if (!family) return;
    await Share.share({
      message: `Join our family “${family.name}” on FamFinity! Open the app, choose “Join an existing family”, and enter this code: ${family.id}`,
    });
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Me */}
      <View style={styles.avatarWrap}>
        <TouchableOpacity onPress={pickImage}>
          <Avatar
            name={name || profile?.name}
            photoUrl={newImageUri ?? profile?.photoUrl ?? user.photoURL}
            size={96}
          />
          <View style={styles.cameraBadge}>
            <Text style={{ fontSize: 13 }}>📷</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.email}>{profile?.email ?? user.email}</Text>
      </View>

      <Input label="Your name" value={name} onChangeText={setName} placeholder="Your name" />

      {family && (
        <Input
          label="Family name"
          value={familyName}
          onChangeText={setFamilyName}
          placeholder="Family name"
        />
      )}

      {dirty && <Button title="Save changes" onPress={handleSave} loading={saving} />}

      {/* Family */}
      {family && (
        <>
          <Text style={styles.sectionTitle}>Family members</Text>
          <View style={styles.card}>
            {members.map((member, idx) => {
              const isMe = member.id === user.uid;
              return (
                <View
                  key={member.id}
                  style={[styles.memberRow, idx > 0 && styles.memberRowBorder]}
                >
                  <Avatar
                    name={member.name}
                    photoUrl={member.photoUrl}
                    size={40}
                    color={memberColor(idx)}
                  />
                  <View style={styles.memberBody}>
                    <Text style={styles.memberName}>
                      {member.name ?? 'Unknown'}
                      {isMe ? '  (You)' : ''}
                    </Text>
                    {member.email ? (
                      <Text style={styles.memberEmail}>{member.email}</Text>
                    ) : null}
                  </View>
                  {!isMe && isOwner && (
                    <TouchableOpacity
                      onPress={() => confirmRemove(member.id, member.name ?? 'this member')}
                    >
                      <Text style={styles.remove}>Remove</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
            {(family.pendingMembers ?? []).map((email) => (
              <View key={email} style={[styles.memberRow, styles.memberRowBorder]}>
                <View style={styles.pendingDot}>
                  <Text style={{ fontSize: 16 }}>✉️</Text>
                </View>
                <View style={styles.memberBody}>
                  <Text style={styles.memberName}>{email}</Text>
                  <Text style={styles.memberEmail}>Invited — waiting to join</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.inviteRow}>
            <Button
              title="Invite by email"
              variant="secondary"
              onPress={() => setShowInvite(true)}
              style={styles.inviteBtn}
            />
            <Button
              title="Share invite code"
              variant="secondary"
              onPress={shareInviteCode}
              style={styles.inviteBtn}
            />
          </View>
          <Text style={styles.codeHint}>
            Invite code: <Text style={styles.code}>{family.id}</Text>
          </Text>
        </>
      )}

      <View style={styles.dangerZone}>
        {family && (
          <Button title="Leave family" variant="ghost" onPress={confirmLeaveFamily} />
        )}
        <Button title="Sign out" variant="danger" onPress={confirmSignOut} />
      </View>

      <PromptModal
        visible={showInvite}
        title="Invite by email"
        placeholder="member@example.com"
        submitLabel="Invite"
        onClose={() => setShowInvite(false)}
        onSubmit={async (email) => {
          if (!family) return;
          await inviteByEmail(family.id, email, members);
          Alert.alert(
            'Invite recorded',
            `${email} has been added to pending invites. Share the invite code with them so they can join: ${family.id}`
          );
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 48 },
  avatarWrap: { alignItems: 'center', marginBottom: 20 },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    backgroundColor: colors.card,
    borderRadius: 14,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  email: { marginTop: 10, color: colors.textSecondary, fontSize: 14 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 24,
    marginBottom: 10,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  memberRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  memberRowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  memberBody: { flex: 1, marginLeft: 12 },
  memberName: { fontSize: 15, fontWeight: '600', color: colors.text },
  memberEmail: { fontSize: 12.5, color: colors.textSecondary, marginTop: 1 },
  remove: { color: colors.danger, fontWeight: '600', fontSize: 13 },
  pendingDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  inviteBtn: { flex: 1 },
  codeHint: {
    marginTop: 10,
    fontSize: 12.5,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  code: { fontWeight: '700', color: colors.text },
  dangerZone: { marginTop: 32, gap: 8 },
});
