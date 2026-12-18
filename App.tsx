import React, { useState } from 'react';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NewVisit } from './src/core/types';
import { useVisits } from './src/lib/useVisits';
import { LogVisitScreen } from './src/ui/LogVisitScreen';
import { TodayScreen } from './src/ui/TodayScreen';
import { c } from './src/ui/theme';

export default function App() {
  const v = useVisits();
  const [screen, setScreen] = useState<'today' | 'log'>('today');

  React.useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'log') {
        setScreen('today');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [screen]);

  if (!v.loaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: c.ground }}>
        <ActivityIndicator color={c.accent} />
      </View>
    );
  }

  const save = async (input: NewVisit) => {
    await v.addVisit(input);
    setScreen('today');
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.ground }}>
      <StatusBar style="dark" />
      {screen === 'today' ? (
        <TodayScreen
          visits={v.visits}
          syncing={v.syncing}
          online={v.online}
          simulateOffline={v.simulateOffline}
          onToggleOffline={v.setOffline}
          onSyncNow={v.syncNow}
          onAdd={() => setScreen('log')}
        />
      ) : (
        <LogVisitScreen onSave={save} onCancel={() => setScreen('today')} />
      )}
    </View>
  );
}
