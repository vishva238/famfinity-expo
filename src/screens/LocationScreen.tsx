import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useAuth } from '../context/AuthContext';
import { colors, memberColor } from '../theme';
import { LoadingScreen } from '../components/ui';
import { subscribeFamilyLocations } from '../services/locationService';
import { MemberLocation } from '../types';
import { initials } from '../lib/format';

/** Leaflet map with OpenStreetMap tiles (same tiles the Flutter app used). */
const MAP_HTML = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #map { height: 100%; margin: 0; padding: 0; }
  .member-marker {
    display: flex; align-items: center; justify-content: center;
    width: 38px; height: 38px; border-radius: 50% 50% 50% 4px;
    color: #fff; font: 700 13px system-ui, sans-serif;
    border: 3px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,.35);
  }
</style>
</head>
<body>
<div id="map"></div>
<script>
  var map = L.map('map', { zoomControl: true }).setView([20, 0], 2);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  var markers = {};
  var didInitialCenter = false;

  function updateMarkers(list, myId) {
    var seen = {};
    list.forEach(function (m) {
      seen[m.userId] = true;
      var html = '<div class="member-marker" style="background:' + m.color + '">' + m.initials + '</div>';
      var icon = L.divIcon({ html: html, className: '', iconSize: [38, 38], iconAnchor: [19, 34] });
      if (markers[m.userId]) {
        markers[m.userId].setLatLng([m.latitude, m.longitude]).setIcon(icon);
        markers[m.userId].getPopup().setContent(m.label);
      } else {
        markers[m.userId] = L.marker([m.latitude, m.longitude], { icon: icon })
          .addTo(map)
          .bindPopup(m.label);
      }
    });
    Object.keys(markers).forEach(function (id) {
      if (!seen[id]) { map.removeLayer(markers[id]); delete markers[id]; }
    });
    if (!didInitialCenter) {
      var mine = list.find(function (m) { return m.userId === myId; }) || list[0];
      if (mine) { map.setView([mine.latitude, mine.longitude], 15); didInitialCenter = true; }
    }
  }

  function centerOn(lat, lng) { map.setView([lat, lng], 16); }

  // Called from React Native via injectJavaScript.
  window.handleRN = function (data) {
    try {
      if (data.type === 'markers') updateMarkers(data.list, data.myId);
      if (data.type === 'center') centerOn(data.lat, data.lng);
    } catch (err) {}
  };
</script>
</body>
</html>`;

export default function LocationScreen() {
  const { family, user, members, locationSharing } = useAuth();
  const [locations, setLocations] = useState<MemberLocation[] | null>(null);
  const webViewRef = useRef<WebView>(null);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    if (!family) return;
    return subscribeFamilyLocations(
      family.id,
      setLocations,
      (e) => Alert.alert('Could not load locations', e.message)
    );
  }, [family?.id]);

  const markerPayload = useMemo(() => {
    if (!locations) return [];
    return locations.map((loc) => {
      const idx = members.findIndex((m) => m.id === loc.userId);
      const member = idx >= 0 ? members[idx] : undefined;
      const name = loc.userId === user?.uid ? 'You' : (member?.name ?? 'Family member');
      return {
        userId: loc.userId,
        latitude: loc.latitude,
        longitude: loc.longitude,
        color: loc.userId === user?.uid ? colors.primary : memberColor(Math.max(idx, 0) + 1),
        initials: loc.userId === user?.uid ? 'ME' : initials(member?.name),
        label: `<b>${name}</b>`,
      };
    });
  }, [locations, members, user?.uid]);

  function sendToMap(payload: object) {
    webViewRef.current?.injectJavaScript(
      `window.handleRN && window.handleRN(${JSON.stringify(payload)}); true;`
    );
  }

  // Push marker updates into the map whenever data or readiness changes.
  useEffect(() => {
    if (!mapReady) return;
    sendToMap({ type: 'markers', list: markerPayload, myId: user?.uid });
  }, [mapReady, markerPayload, user?.uid]);

  function centerOn(userId: string) {
    const loc = locations?.find((l) => l.userId === userId);
    if (!loc) {
      Alert.alert('No location yet', 'This family member has not shared a location yet.');
      return;
    }
    sendToMap({ type: 'center', lat: loc.latitude, lng: loc.longitude });
  }

  if (!family || locations === null) return <LoadingScreen />;

  return (
    <View style={styles.container}>
      {!locationSharing && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            📍 Location permission is off — others can't see where you are. Enable
            location access for this app in Settings to share yours.
          </Text>
        </View>
      )}

      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: MAP_HTML }}
        style={styles.map}
        onLoadEnd={() => setMapReady(true)}
        javaScriptEnabled
        domStorageEnabled
      />

      <View style={styles.chips}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsContent}>
          {members.map((member, idx) => {
            const isMe = member.id === user?.uid;
            const hasLocation = locations.some((l) => l.userId === member.id);
            return (
              <TouchableOpacity
                key={member.id}
                style={[styles.chip, !hasLocation && { opacity: 0.5 }]}
                onPress={() => centerOn(member.id)}
              >
                <View
                  style={[
                    styles.chipDot,
                    { backgroundColor: isMe ? colors.primary : memberColor(idx + 1) },
                  ]}
                />
                <Text style={styles.chipLabel}>{isMe ? 'You' : (member.name ?? 'Member')}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  banner: {
    backgroundColor: '#FEF3C7',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
    padding: 10,
  },
  bannerText: { fontSize: 12.5, color: '#92400E' },
  map: { flex: 1 },
  chips: {
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  chipsContent: { padding: 10, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  chipLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
});
