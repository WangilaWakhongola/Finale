import { Tabs, Redirect } from 'expo-router'
import { useAuth } from '../../src/contexts/AuthContext'
import Svg, { Path, Polyline, Line, Circle } from 'react-native-svg'

const ACCENT = '#1A3A5C'
const MUTED2 = '#B0A99F'

function HomeIcon({ focused }: { focused: boolean }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={focused ? ACCENT : MUTED2} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <Polyline points="9 22 9 12 15 12 15 22" />
    </Svg>
  )
}

function ReportsIcon({ focused }: { focused: boolean }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={focused ? ACCENT : MUTED2} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Line x1="18" y1="20" x2="18" y2="10" />
      <Line x1="12" y1="20" x2="12" y2="4" />
      <Line x1="6" y1="20" x2="6" y2="14" />
    </Svg>
  )
}

function ProfileIcon({ focused }: { focused: boolean }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={focused ? ACCENT : MUTED2} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <Circle cx="12" cy="7" r="4" />
    </Svg>
  )
}

export default function InstructorLayout() {
  const { session, user, loading } = useAuth()
  if (loading) return null
  if (!session || !user) return <Redirect href="/(auth)/login" />
  if (user.role !== 'instructor') return <Redirect href="/(auth)/login" />

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: 'rgba(0,0,0,0.13)',
          height: 68,
          paddingBottom: 12,
          paddingTop: 6,
        },
        tabBarShowLabel: true,
        tabBarLabelStyle: { fontSize: 10, letterSpacing: 0.3 },
        tabBarActiveTintColor: ACCENT,
        tabBarInactiveTintColor: MUTED2,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: ({ focused }) => <HomeIcon focused={focused} /> }}
      />
      <Tabs.Screen
        name="reports"
        options={{ title: 'Reports', tabBarIcon: ({ focused }) => <ReportsIcon focused={focused} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: ({ focused }) => <ProfileIcon focused={focused} /> }}
      />
      <Tabs.Screen name="session/[id]" options={{ href: null }} />
      <Tabs.Screen name="report/[id]" options={{ href: null }} />
    </Tabs>
  )
}
