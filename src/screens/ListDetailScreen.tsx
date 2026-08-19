import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';
import { EmptyState, LoadingScreen } from '../components/ui';
import { AddFab, PromptModal } from '../components/modals';
import {
  addItem,
  removeItem,
  setItemCompleted,
  subscribeList,
} from '../services/listService';
import { FamilyList } from '../types';
import type { MainStackParamList } from '../navigation/types';

export default function ListDetailScreen() {
  const route = useRoute<RouteProp<MainStackParamList, 'ListDetail'>>();
  const navigation = useNavigation();
  const { family } = useAuth();
  const [list, setList] = useState<FamilyList | null | undefined>(undefined);
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: route.params.listName });
  }, [route.params.listName]);

  useEffect(() => {
    if (!family) return;
    return subscribeList(
      family.id,
      route.params.listId,
      setList,
      (e) => Alert.alert('Could not load list', e.message)
    );
  }, [family?.id, route.params.listId]);

  const items = useMemo(() => {
    if (!list) return [];
    return Object.entries(list.items)
      .map(([name, item]) => ({ name, ...item }))
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return (a.addedAt?.toMillis() ?? 0) - (b.addedAt?.toMillis() ?? 0);
      });
  }, [list]);

  if (!family || list === undefined) return <LoadingScreen />;
  if (list === null) {
    return <EmptyState icon="🫥" title="This list was deleted" />;
  }

  return (
    <View style={styles.container}>
      {items.length === 0 ? (
        <EmptyState
          icon="🛒"
          title="Nothing here yet"
          subtitle="Tap + to add the first item."
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.name}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.itemRow}
              onPress={() =>
                setItemCompleted(family.id, list.id, item.name, !item.completed).catch(
                  (e) => Alert.alert('Could not update item', e.message)
                )
              }
              onLongPress={() =>
                Alert.alert('Remove item', `Remove “${item.name}” from the list?`, [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: () =>
                      removeItem(family.id, list.id, item.name).catch((e) =>
                        Alert.alert('Could not remove item', e.message)
                      ),
                  },
                ])
              }
            >
              <View style={[styles.checkbox, item.completed && styles.checkboxDone]}>
                {item.completed ? <Text style={styles.check}>✓</Text> : null}
              </View>
              <Text style={[styles.itemText, item.completed && styles.itemTextDone]}>
                {item.name}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}

      <AddFab onPress={() => setShowAdd(true)} />
      <PromptModal
        visible={showAdd}
        title="Add item"
        placeholder="e.g. Milk"
        submitLabel="Add"
        onClose={() => setShowAdd(false)}
        onSubmit={async (name) => {
          if (list.items[name]) {
            throw new Error('That item is already on the list.');
          }
          await addItem(family.id, list.id, name);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { padding: 16, paddingBottom: 96 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.border,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDone: { backgroundColor: colors.success, borderColor: colors.success },
  check: { color: '#fff', fontWeight: '800', fontSize: 14 },
  itemText: { fontSize: 16, color: colors.text, flex: 1 },
  itemTextDone: { color: colors.textSecondary, textDecorationLine: 'line-through' },
});
