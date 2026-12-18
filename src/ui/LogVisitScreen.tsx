import React, { useState } from 'react';
import {
  Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { takeShopPhoto } from '../lib/photo';
import { NewVisit, Outcome } from '../core/types';
import { c, OUTCOMES } from './theme';

interface Props {
  onSave: (v: NewVisit) => Promise<void>;
  onCancel: () => void;
}

export function LogVisitScreen({ onSave, onCancel }: Props) {
  const [shopName, setShopName] = useState('');
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [note, setNote] = useState('');
  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  const nameMissing = tried && shopName.trim() === '';
  const outcomeMissing = tried && outcome === null;

  const save = async () => {
    setTried(true);
    if (shopName.trim() === '' || outcome === null) return;
    setSaving(true);
    try {
      await onSave({ shopName, outcome, note, photoUri });
    } catch {
      setSaving(false);
      Alert.alert('Could not save', 'The visit was not saved on this phone. Try again.');
    }
  };

  const addPhoto = async () => {
    const uri = await takeShopPhoto();
    if (uri) setPhotoUri(uri);
    else Alert.alert('No photo added', 'Allow camera access in Settings to attach a shop photo.');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Text style={s.title}>Log a visit</Text>

        <Text style={s.label}>Shop name</Text>
        <TextInput
          style={[s.input, nameMissing && s.inputError]}
          value={shopName}
          onChangeText={setShopName}
          placeholder="e.g. Sharma General Store"
          placeholderTextColor={c.muted}
        />
        {nameMissing && <Text style={s.error}>Enter the shop name.</Text>}

        <Text style={s.label}>Outcome</Text>
        <View style={s.chips}>
          {OUTCOMES.map((o) => {
            const on = outcome === o.key;
            return (
              <Pressable key={o.key} onPress={() => setOutcome(o.key)} style={[s.chip, on && s.chipOn]}>
                <Text style={[s.chipText, on && s.chipTextOn]}>{o.label}</Text>
              </Pressable>
            );
          })}
        </View>
        {outcomeMissing && <Text style={s.error}>Pick an outcome.</Text>}

        <Text style={s.label}>Note (optional)</Text>
        <TextInput
          style={[s.input, { height: 90, textAlignVertical: 'top' }]}
          value={note}
          onChangeText={setNote}
          multiline
          placeholder="Anything to remember about this stop"
          placeholderTextColor={c.muted}
        />

        <Text style={s.label}>Shop front photo (optional)</Text>
        {photoUri ? <Image source={{ uri: photoUri }} style={s.photo} /> : null}
        <Pressable style={s.secondary} onPress={addPhoto}>
          <Text style={s.secondaryText}>{photoUri ? 'Retake photo' : 'Take photo'}</Text>
        </Pressable>

        <Pressable style={[s.cta, saving && { opacity: 0.6 }]} onPress={save} disabled={saving}>
          <Text style={s.ctaText}>{saving ? 'Saving…' : 'Save visit'}</Text>
        </Pressable>
        <Pressable onPress={onCancel} style={{ alignItems: 'center', padding: 12 }}>
          <Text style={s.cancel}>Cancel</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.ground },
  content: { padding: 20, paddingTop: 56, paddingBottom: 48 },
  title: { fontSize: 30, fontWeight: '800', color: c.ink, marginBottom: 8 },
  label: { fontSize: 14, fontWeight: '700', color: c.ink, marginTop: 20, marginBottom: 6 },
  input: {
    backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 6,
    padding: 14, fontSize: 16, color: c.ink,
  },
  inputError: { borderColor: c.error },
  error: { color: c.error, marginTop: 6, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: c.line, backgroundColor: c.card, borderRadius: 6, paddingVertical: 12, paddingHorizontal: 14 },
  chipOn: { backgroundColor: c.accent, borderColor: c.accent },
  chipText: { color: c.ink, fontSize: 15, fontWeight: '600' },
  chipTextOn: { color: '#fff' },
  photo: { width: '100%', height: 180, borderRadius: 6, marginBottom: 10, backgroundColor: c.line },
  secondary: { borderWidth: 1, borderColor: c.accent, borderRadius: 6, paddingVertical: 12, alignItems: 'center' },
  secondaryText: { color: c.accent, fontWeight: '700', fontSize: 15 },
  cta: { backgroundColor: c.accent, borderRadius: 6, paddingVertical: 16, alignItems: 'center', marginTop: 28 },
  ctaText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  cancel: { color: c.muted, fontSize: 16 },
});
