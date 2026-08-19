import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button, Input } from './ui';
import { colors } from '../theme';

/** Floating action button. */
export function AddFab({ onPress, label = '+' }: { onPress: () => void; label?: string }) {
  return (
    <TouchableOpacity style={styles.fab} onPress={onPress} accessibilityRole="button">
      <Text style={styles.fabLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

/** Simple one-field prompt modal (new list, new item, …). */
export function PromptModal({
  visible,
  title,
  placeholder,
  submitLabel,
  initialValue = '',
  onClose,
  onSubmit,
}: {
  visible: boolean;
  title: string;
  placeholder: string;
  submitLabel: string;
  initialValue?: string;
  onClose: () => void;
  onSubmit: (value: string) => Promise<void> | void;
}) {
  const [value, setValue] = useState(initialValue);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (visible) setValue(initialValue);
  }, [visible, initialValue]);

  async function submit() {
    const v = value.trim();
    if (!v) return;
    setBusy(true);
    try {
      await onSubmit(v);
      onClose();
    } catch (e) {
      Alert.alert('Something went wrong', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <Text style={styles.title}>{title}</Text>
          <Input
            value={value}
            onChangeText={setValue}
            placeholder={placeholder}
            autoFocus
            onSubmitEditing={submit}
            returnKeyType="done"
          />
          <View style={styles.row}>
            <Button title="Cancel" variant="ghost" onPress={onClose} style={styles.rowBtn} />
            <Button title={submitLabel} onPress={submit} loading={busy} style={styles.rowBtn} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  fabLabel: { color: '#fff', fontSize: 28, lineHeight: 32, fontWeight: '600' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  sheet: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 14 },
  row: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  rowBtn: { minWidth: 110 },
});
