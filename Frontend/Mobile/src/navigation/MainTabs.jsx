import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from '@expo/vector-icons/Ionicons';

import { colors } from '../theme';
import HomeScreen from '../screens/HomeScreen';
import SearchScreen from '../screens/SearchScreen';
import PostAdScreen from '../screens/PostAdScreen';
import MessagesStack from './MessagesStack';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();

const tabs = [
  { name: 'Home', component: HomeScreen, icon: 'home-outline', activeIcon: 'home' },
  { name: 'Search', component: SearchScreen, icon: 'search-outline', activeIcon: 'search' },
  { name: 'PostAd', component: PostAdScreen, icon: 'add-circle-outline', activeIcon: 'add-circle', label: 'Post' },
  { name: 'Messages', component: MessagesStack, icon: 'chatbubbles-outline', activeIcon: 'chatbubbles' },
  { name: 'Profile', component: ProfileScreen, icon: 'person-outline', activeIcon: 'person' },
];

export default function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopColor: colors.border,
          paddingBottom: 6,
          paddingTop: 6,
          height: 64,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      {tabs.map((tab) => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          options={{
            tabBarLabel: tab.label || tab.name,
            tabBarIcon: ({ focused, size }) => (
              <Ionicons
                name={focused ? tab.activeIcon : tab.icon}
                size={size}
                color={focused ? colors.brand : colors.muted}
              />
            ),
          }}
        />
      ))}
    </Tab.Navigator>
  );
}
