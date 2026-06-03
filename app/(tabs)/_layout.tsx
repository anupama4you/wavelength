import { Tabs } from 'expo-router';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MiniPlayer } from '../../components/MiniPlayer';
import { Colors, FontSizes } from '../../constants/theme';
import { usePlayer } from '../../hooks/usePlayer';

function TabBarWithMiniPlayer({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();
  const { currentSong } = usePlayer();

  return (
    <View style={[styles.tabBarContainer, { paddingBottom: insets.bottom }]}>
      {currentSong && <MiniPlayer />}
      <View style={styles.tabBar}>
        {state.routes.map((route: any, index: number) => {
          const { options } = descriptors[route.key];
          const label = options.tabBarLabel ?? options.title ?? route.name;
          const isFocused = state.index === index;

          const iconMap: Record<string, { active: string; inactive: string }> = {
            index: { active: 'home', inactive: 'home-outline' },
            library: { active: 'library', inactive: 'library-outline' },
            queue: { active: 'list', inactive: 'list-outline' },
          };

          const icons = iconMap[route.name] ?? { active: 'ellipse', inactive: 'ellipse-outline' };

          function onPress() {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          }

          return (
            <TouchableOpacity key={route.key} style={styles.tabItem} onPress={onPress} activeOpacity={0.7}>
              <View style={styles.tabButton}>
                <Ionicons
                  name={(isFocused ? icons.active : icons.inactive) as any}
                  size={24}
                  color={isFocused ? Colors.accent : Colors.textMuted}
                />
                <Text style={[styles.tabLabelText, { color: isFocused ? Colors.accent : Colors.textMuted }]}>
                  {typeof label === 'string' ? label : route.name}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBarWithMiniPlayer {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: Colors.background },
        headerTintColor: Colors.textPrimary,
        headerTitleStyle: { fontWeight: '700', fontSize: FontSizes.lg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Wavelength',
          tabBarLabel: 'Home',
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: 'Library',
          tabBarLabel: 'Library',
        }}
      />
      <Tabs.Screen
        name="queue"
        options={{
          title: 'Queue',
          tabBarLabel: 'Queue',
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  tabBar: {
    flexDirection: 'row',
    height: 56,
  },
  tabItem: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabelText: {
    fontSize: 10,
    marginTop: 3,
    fontWeight: '600',
  },
});
