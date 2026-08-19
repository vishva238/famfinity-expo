import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { colors } from './src/theme';
import { LoadingScreen } from './src/components/ui';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import FamilySetupScreen from './src/screens/FamilySetupScreen';
import ListsScreen from './src/screens/ListsScreen';
import ListDetailScreen from './src/screens/ListDetailScreen';
import ChatScreen from './src/screens/ChatScreen';
import CalendarScreen from './src/screens/CalendarScreen';
import DocumentsScreen from './src/screens/DocumentsScreen';
import LocationScreen from './src/screens/LocationScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import type {
  AuthStackParamList,
  MainStackParamList,
  MainTabParamList,
} from './src/navigation/types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainStack = createNativeStackNavigator<MainStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();

const TAB_ICONS: Record<keyof MainTabParamList, string> = {
  Lists: '📝',
  Chat: '💬',
  Calendar: '📅',
  Documents: '🗂️',
  Location: '📍',
};

function MainTabs({ navigation }: { navigation: any }) {
  const { family } = useAuth();
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerTitle: family?.name ?? 'FamFinity',
        headerTitleStyle: { fontWeight: '700' },
        headerRight: () => (
          <TouchableOpacity
            onPress={() => navigation.navigate('Profile')}
            style={{ paddingHorizontal: 14 }}
            accessibilityLabel="Profile"
          >
            <Text style={{ fontSize: 22 }}>👤</Text>
          </TouchableOpacity>
        ),
        tabBarIcon: ({ focused }) => (
          <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.45 }}>
            {TAB_ICONS[route.name as keyof MainTabParamList]}
          </Text>
        ),
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      })}
    >
      <Tabs.Screen name="Lists" component={ListsScreen} />
      <Tabs.Screen name="Chat" component={ChatScreen} />
      <Tabs.Screen name="Calendar" component={CalendarScreen} />
      <Tabs.Screen name="Documents" component={DocumentsScreen} />
      <Tabs.Screen name="Location" component={LocationScreen} />
    </Tabs.Navigator>
  );
}

/**
 * Root switch. Everything is driven by AuthContext state, so login,
 * registration, joining/creating/leaving a family and sign-out all navigate
 * automatically — no imperative pushReplacement calls to get wrong.
 */
function RootNavigator() {
  const { user, family, profile, initializing } = useAuth();

  if (initializing) {
    return <LoadingScreen message="Loading your family…" />;
  }

  if (!user) {
    return (
      <AuthStack.Navigator>
        <AuthStack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <AuthStack.Screen name="Register" component={RegisterScreen} options={{ title: '' }} />
      </AuthStack.Navigator>
    );
  }

  const hasFamily = !!profile?.familyId && family !== null;
  if (!profile?.familyId) {
    return <FamilySetupScreen />;
  }
  if (!hasFamily) {
    // familyId set but family doc still loading (or deleted).
    return <LoadingScreen message="Loading your family…" />;
  }

  return (
    <MainStack.Navigator>
      <MainStack.Screen name="Tabs" component={MainTabs} options={{ headerShown: false }} />
      <MainStack.Screen
        name="ListDetail"
        component={ListDetailScreen}
        options={{ title: 'List' }}
      />
      <MainStack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </MainStack.Navigator>
  );
}

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    primary: colors.primary,
    card: colors.card,
    text: colors.text,
    border: colors.border,
  },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer theme={navTheme}>
          <StatusBar style="dark" />
          <RootNavigator />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
