import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';
import { EmptyState, LoadingScreen } from '../components/ui';
import { AddFab, PromptModal } from '../components/modals';
import {
  deleteDocument,
  isLegacyEncryptedUrl,
  subscribeDocuments,
  uploadDocument,
} from '../services/documentService';
import { FamilyDocument } from '../types';
import { formatDateTime } from '../lib/format';

function iconFor(doc: FamilyDocument): string {
  const n = doc.name.toLowerCase();
  const t = doc.contentType ?? '';
  if (t.startsWith('image/') || /\.(png|jpe?g|gif|webp|heic)$/.test(n)) return '🖼️';
  if (t === 'application/pdf' || n.endsWith('.pdf')) return '📕';
  if (/\.(docx?|txt|rtf)$/.test(n)) return '📄';
  if (/\.(xlsx?|csv)$/.test(n)) return '📊';
  return '📎';
}

export default function DocumentsScreen() {
  const { family, members } = useAuth();
  const [documents, setDocuments] = useState<FamilyDocument[] | null>(null);
  const [pendingFile, setPendingFile] = useState<{
    uri: string;
    name: string;
    mimeType?: string;
  } | null>(null);

  useEffect(() => {
    if (!family) return;
    return subscribeDocuments(
      family.id,
      setDocuments,
      (e) => Alert.alert('Could not load documents', e.message)
    );
  }, [family?.id]);

  const nameByUid = useMemo(() => {
    const map = new Map<string, string>();
    members.forEach((m) => map.set(m.id, m.name ?? 'Unknown'));
    return map;
  }, [members]);

  async function pickFile() {
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    setPendingFile({
      uri: asset.uri,
      name: asset.name ?? 'Document',
      mimeType: asset.mimeType,
    });
  }

  /**
   * Opening a document actually works now — the Flutter app fetched the URL
   * and then had an "// Implement download functionality" comment.
   */
  async function openDocument(docItem: FamilyDocument) {
    if (isLegacyEncryptedUrl(docItem.url)) {
      Alert.alert(
        'Legacy document',
        'This file was uploaded by the old app, which encrypted its link with a key that only existed on the uploader\'s device. Please re-upload it.'
      );
      return;
    }
    try {
      await Linking.openURL(docItem.url);
    } catch {
      Alert.alert('Could not open document', 'No app available to open this link.');
    }
  }

  if (!family || documents === null) return <LoadingScreen />;

  return (
    <View style={styles.container}>
      {documents.length === 0 ? (
        <EmptyState
          icon="🗂️"
          title="No documents yet"
          subtitle="Store IDs, school forms, insurance papers — anything the family needs."
        />
      ) : (
        <FlatList
          data={documents}
          keyExtractor={(d) => d.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const legacy = isLegacyEncryptedUrl(item.url);
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => openDocument(item)}
                onLongPress={() =>
                  Alert.alert('Delete document', `Delete “${item.name}”?`, [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () =>
                        deleteDocument(family.id, item).catch((e) =>
                          Alert.alert('Could not delete document', e.message)
                        ),
                    },
                  ])
                }
              >
                <Text style={styles.icon}>{iconFor(item)}</Text>
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.cardSubtitle} numberOfLines={1}>
                    {legacy
                      ? '⚠️ Uploaded by old app — re-upload needed'
                      : `${nameByUid.get(item.uploadedBy ?? '') ?? 'Unknown'} · ${formatDateTime(item.uploadedAt)}`}
                  </Text>
                </View>
                <Text style={styles.open}>{legacy ? '' : 'Open'}</Text>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <AddFab label="⬆" onPress={pickFile} />
      <PromptModal
        visible={!!pendingFile}
        title="Name this document"
        placeholder="Document name"
        submitLabel="Upload"
        initialValue={pendingFile?.name ?? ''}
        onClose={() => setPendingFile(null)}
        onSubmit={async (name) => {
          if (!pendingFile) return;
          await uploadDocument(family.id, pendingFile.uri, name, pendingFile.mimeType);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { padding: 16, paddingBottom: 96 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  icon: { fontSize: 26, marginRight: 12 },
  cardBody: { flex: 1, marginRight: 8 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  cardSubtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 3 },
  open: { color: colors.primary, fontWeight: '700', fontSize: 13 },
});
