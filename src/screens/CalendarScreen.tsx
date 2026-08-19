import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';
import { Button, EmptyState, Input, LoadingScreen } from '../components/ui';
import { AddFab } from '../components/modals';
import { addEvent, deleteEvent, subscribeEvents } from '../services/calendarService';
import { CalendarEvent } from '../types';
import { formatDate, fromDateKey, toDateKey } from '../lib/format';

/**
 * The Flutter app's calendar tab rendered an EMPTY data source with a
 * "you would implement this" comment — events were saved but never shown.
 * This screen actually marks event days and lists the selected day's events.
 */
export default function CalendarScreen() {
  const { family } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[] | null>(null);
  const [selectedKey, setSelectedKey] = useState(toDateKey(new Date()));
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!family) return;
    return subscribeEvents(
      family.id,
      setEvents,
      (e) => Alert.alert('Could not load calendar', e.message)
    );
  }, [family?.id]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events ?? []) {
      const key = toDateKey(event.date.toDate());
      const arr = map.get(key) ?? [];
      arr.push(event);
      map.set(key, arr);
    }
    return map;
  }, [events]);

  const markedDates = useMemo(() => {
    const marks: Record<string, object> = {};
    for (const key of eventsByDay.keys()) {
      marks[key] = { marked: true, dotColor: colors.primary };
    }
    marks[selectedKey] = {
      ...(marks[selectedKey] ?? {}),
      selected: true,
      selectedColor: colors.primary,
    };
    return marks;
  }, [eventsByDay, selectedKey]);

  const dayEvents = eventsByDay.get(selectedKey) ?? [];

  async function handleAdd() {
    if (!family || !title.trim()) {
      Alert.alert('Missing title', 'Please give the event a title.');
      return;
    }
    setSaving(true);
    try {
      await addEvent(family.id, title, fromDateKey(selectedKey), description);
      setTitle('');
      setDescription('');
      setShowAdd(false);
    } catch (e) {
      Alert.alert('Could not add event', (e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (!family || events === null) return <LoadingScreen />;

  return (
    <View style={styles.container}>
      <Calendar
        current={selectedKey}
        onDayPress={(day: DateData) => setSelectedKey(day.dateString)}
        markedDates={markedDates}
        theme={{
          todayTextColor: colors.primary,
          arrowColor: colors.primary,
          textMonthFontWeight: '700',
        }}
        style={styles.calendar}
      />

      <View style={styles.dayHeader}>
        <Text style={styles.dayTitle}>{formatDate(fromDateKey(selectedKey))}</Text>
        <Text style={styles.dayCount}>
          {dayEvents.length === 0
            ? 'No events'
            : `${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''}`}
        </Text>
      </View>

      {dayEvents.length === 0 ? (
        <EmptyState icon="🗓️" title="Nothing planned" subtitle="Tap + to add an event on this day." />
      ) : (
        <FlatList
          data={dayEvents}
          keyExtractor={(e) => e.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.eventCard}
              onLongPress={() =>
                Alert.alert('Delete event', `Delete “${item.title}”?`, [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () =>
                      deleteEvent(family.id, item.id).catch((e) =>
                        Alert.alert('Could not delete event', e.message)
                      ),
                  },
                ])
              }
            >
              <View style={styles.eventDot} />
              <View style={{ flex: 1 }}>
                <Text style={styles.eventTitle}>{item.title}</Text>
                {item.description ? (
                  <Text style={styles.eventDescription}>{item.description}</Text>
                ) : null}
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      <AddFab onPress={() => setShowAdd(true)} />

      <Modal visible={showAdd} transparent animationType="fade" onRequestClose={() => setShowAdd(false)}>
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>New event</Text>
            <Text style={styles.sheetDate}>{formatDate(fromDateKey(selectedKey))}</Text>
            <Input value={title} onChangeText={setTitle} placeholder="Event title" autoFocus />
            <Input
              value={description}
              onChangeText={setDescription}
              placeholder="Description (optional)"
            />
            <View style={styles.row}>
              <Button
                title="Cancel"
                variant="ghost"
                onPress={() => setShowAdd(false)}
                style={styles.rowBtn}
              />
              <Button title="Add event" onPress={handleAdd} loading={saving} style={styles.rowBtn} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  calendar: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  dayTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  dayCount: { fontSize: 13, color: colors.textSecondary },
  listContent: { padding: 16, paddingBottom: 96 },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 8,
  },
  eventDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
    marginRight: 12,
  },
  eventTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  eventDescription: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  sheet: { backgroundColor: colors.card, borderRadius: 16, padding: 20 },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  sheetDate: { fontSize: 13, color: colors.textSecondary, marginBottom: 14, marginTop: 2 },
  row: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  rowBtn: { minWidth: 110 },
});
