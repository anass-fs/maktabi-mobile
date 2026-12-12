import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SessionProvider } from './src/context/Session';
import { PreferencesProvider } from './src/context/Preferences';
import { useTheme } from './src/ui';
import Home from './src/screens/Home';
import Section from './src/screens/Section';
import SignUp from './src/screens/SignUp';
import Detail from './src/screens/Detail';

const Stack = createNativeStackNavigator();
const screens = [
  ['clients', 'Clients'],
  ['cases', 'Dossiers'],
  ['hearings', 'Agenda et audiences'],
  ['finances', 'Honoraires et finances'],
  ['settings', 'Paramètres'],
];

function AppNavigator() {
  const { darkMode, colors } = useTheme();
  const baseNavTheme = darkMode ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...baseNavTheme,
    colors: {
      ...baseNavTheme.colors,
      background: colors.bg,
      card: colors.headerBg,
      text: '#ffffff',
      border: colors.border,
      primary: colors.gold,
    },
  };

  return (
    <>
      <StatusBar style="light" />
      <NavigationContainer theme={navTheme}>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: colors.headerBg },
            headerTintColor: '#ffffff',
            headerBackTitle: 'Retour',
          }}
        >
          <Stack.Screen name="Accueil" component={Home} options={{ title: 'Maktabi' }} />
          <Stack.Screen name="Inscription" component={SignUp} options={{ title: 'Créer un compte' }} />
          {screens.map(([name, title]) => (
            <Stack.Screen
              key={name}
              name={name}
              component={Section}
              initialParams={{ section: name }}
              options={{ title }}
            />
          ))}
          <Stack.Screen
            name="FicheDetail"
            component={Detail}
            options={({ route }) => ({
              title: route.params?.kind === 'client' ? 'Fiche client' : 'Fiche dossier',
            })}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <PreferencesProvider>
          <AppNavigator />
        </PreferencesProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
