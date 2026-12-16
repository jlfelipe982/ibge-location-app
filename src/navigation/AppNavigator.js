import React from 'react';
import { Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import MapaScreen from '../screens/MapaScreen';
import LocaisSalvosScreen from '../screens/LocaisSalvosScreen';

const Tab = createBottomTabNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: '#2563EB',
          tabBarInactiveTintColor: '#64748B',
          tabBarStyle: { height: 60, paddingBottom: 8, paddingTop: 6 },
        }}
      >
        <Tab.Screen
          name="Mapa"
          component={MapaScreen}
          options={{
            tabBarLabel: 'Mapa',
            tabBarIcon: () => <Text style={{ fontSize: 18 }}>🗺️</Text>,
          }}
        />
        <Tab.Screen
          name="LocaisSalvos"
          component={LocaisSalvosScreen}
          options={{
            tabBarLabel: 'Locais Salvos',
            tabBarIcon: () => <Text style={{ fontSize: 18 }}>🔖</Text>,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}