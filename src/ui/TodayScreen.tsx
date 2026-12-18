import React from 'react';
import { FlatList, Image, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { isToday } from '../core/repo';
import { Visit } from '../core/types';
import { c, outcomeLabel } from './theme';

interface Props {
  visits: Visit[];
  syncing: boolean;
  online: boolean;
  simulateOffline: boolean;
  onToggleOffline: (v: boolean) => void;
  onSyncNow: () => void;
  onAdd: () => void;
}

const time = (ts: number) =>
  new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

function SyncBadge({ visit }: { visit: Visit }) {
  const synced = visit.syncStatus === 'synced';
  return (
    <View style={[s.badge, { backgroundColor: synced ? c.syncedBg : c.pendingBg }]}>
      <Text style={[s.badgeText, { color: synced ? c.accent : c.pending }]}>
        {synced ? 'Synced' : visit.attempts > 0 ? 'Waiting to retry' : 'Not synced yet'}
      </Text>
    </View>
  );
}

export function TodayScreen(p: Props) {
  const today = p.visits.filter((v) => isToday(v.createdAt)).sort((a, b) => b.createdAt - a.createdAt);
  const waiting = today.filter((v) => v.syncStatus === 'pending').length;

  return (
    <View style={s.screen}>
      <View style={s.header}>
        <Text style={s.title}>Today</Text>
        <Text style={s.summary}>
          {today.length === 0
            ? 'No visits logged yet'
            : `${today.length} ${today.length === 1 ? 'visit' : 'visits'}, ${
                waiting === 0 ? 'all synced' : `${waiting} waiting to sync`
              }`}
        </Text>
      </View>

      <View style={s.statusBar}>
        <View style={[s.dot, { backgroundColor: p.online ? c.accent : c.error }]} />
        <Text style={s.statusText}>{p.online ? 'Online' : 'No signal. Visits are saved on this phone.'}</Text>
        {waiting > 0 && p.online && (
          <Pressable onPress={p.onSyncNow} disabled={p.syncing} hitSlop={8}>
            <Text style={s.link}>{p.syncing ? 'Syncing…' : 'Sync now'}</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={today}
        keyExtractor={(v) => v.id}
        contentContainerStyle={{ paddingBottom: 140 }}
        ListEmptyComponent={<Text style={s.empty}>Tap “Log a visit” after your first shop stop.</Text>}
        renderItem={({ item }) => (
          <View style={s.row}>
            {item.photoUri ? <Image source={{ uri: item.photoUri }} style={s.thumb} /> : null}
            <View style={{ flex: 1 }}>
              <View style={s.rowTop}>
                <Text style={s.shop} numberOfLines={1}>{item.shopName}</Text>
                <Text style={s.time}>{time(item.createdAt)}</Text>
              </View>
              <Text style={s.outcome}>{outcomeLabel(item.outcome)}</Text>
              {item.note ? <Text style={s.note} numberOfLines={2}>{item.note}</Text> : null}
              <View style={s.rowBottom}>
                <SyncBadge visit={item} />
                {item.syncStatus === 'pending' && item.lastError ? (
                  <Text style={s.err} numberOfLines={1}>{item.lastError}</Text>
                ) : null}
              </View>
            </View>
          </View>
        )}
      />

      <View style={s.footer}>
        <View style={s.demo}>
          <Text style={s.demoText}>Simulate no signal</Text>
          <Switch value={p.simulateOffline} onValueChange={p.onToggleOffline} trackColor={{ true: c.accent }} />
        </View>
        <Pressable style={s.cta} onPress={p.onAdd} accessibilityRole="button">
          <Text style={s.ctaText}>Log a visit</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.ground, paddingTop: 56 },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  title: { fontSize: 34, fontWeight: '800', color: c.ink },
  summary: { fontSize: 16, color: c.muted, marginTop: 2 },
  statusBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 20, marginBottom: 8,
    paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line,
  },
  dot: { width: 9, height: 9, borderRadius: 5 },
  statusText: { flex: 1, color: c.ink, fontSize: 14 },
  link: { color: c.accent, fontWeight: '700', fontSize: 14 },
  empty: { textAlign: 'center', color: c.muted, marginTop: 48, paddingHorizontal: 40, fontSize: 16 },
  row: {
    flexDirection: 'row', gap: 12, paddingVertical: 14, paddingHorizontal: 20,
    borderBottomWidth: 1, borderColor: c.line,
  },
  thumb: { width: 64, height: 64, borderRadius: 4, backgroundColor: c.line },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  shop: { flex: 1, fontSize: 18, fontWeight: '700', color: c.ink },
  time: { color: c.muted, fontSize: 14 },
  outcome: { color: c.accent, fontWeight: '600', marginTop: 2 },
  note: { color: c.muted, marginTop: 4, fontSize: 14 },
  rowBottom: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  err: { flex: 1, color: c.error, fontSize: 12 },
  footer: {
    position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.ground,
    borderTopWidth: 1, borderColor: c.line, padding: 16, paddingBottom: 28, gap: 12,
  },
  demo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  demoText: { color: c.muted, fontSize: 14 },
  cta: { backgroundColor: c.accent, borderRadius: 6, paddingVertical: 16, alignItems: 'center' },
  ctaText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
