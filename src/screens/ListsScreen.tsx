import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';
import { EmptyState, LoadingScreen } from '../components/ui';
import { createList, deleteList, subscribeLists } from '../services/listService';
import { FamilyList } from '../types';
import { AddFab, PromptModal } from '../components/modals';
import type { MainStackParamList } from '../navigation/types';

export default function ListsScreen() {
  const { family } = useAuth();
  const navigation =
    useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const [lists, setLists] = useState<FamilyList[] | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    if (!family) return;
    return subscribeLists(
      family.id,
      setLists,
      (e) => Alert.alert('Could not load lists', e.message)
    );
  }, [family?.id]);

  if (!family || lists === null) return <LoadingScreen />;

  return (
    <View style={styles.container}>
      {lists.length === 0 ? (
        <EmptyState
          icon="📝"
          title="No lists yet"
          subtitle="Create a shopping list, to-dos, packing list — anything your family shares."
        />
      ) : (
        <FlatList
          data={lists}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const total = Object.keys(item.items).length;
            const done = Object.values(item.items).filter((i) => i.completed).length;
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() =>
                  navigation.navigate('ListDetail', {
                    listId: item.id,
                    listName: item.name,
                  })
                }
                onLongPress={() =>
                  Alert.alert('Delete list', `Delete “${item.name}” and all its items?`, [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () =>
                        deleteList(family.id, item.id).catch((e) =>
                          Alert.alert('Could not delete list', e.message)
                        ),
                    },
                  ])
                }
              >
                <View style={styles.cardIcon}>
                  <Text style={{ fontSize: 20 }}>🗒️</Text>
                </View>
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.cardSubtitle}>
                    {total === 0 ? 'Empty' : `${done}/${total} done`}
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <AddFab onPress={() => setShowAdd(true)} />
      <PromptModal
        visible={showAdd}
        title="New list"
        placeholder="List name"
        submitLabel="Create"
        onClose={() => setShowAdd(false)}
        onSubmit={async (name) => {
          await createList(family.id, name);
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
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  cardSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  chevron: { fontSize: 24, color: colors.textSecondary },
});
