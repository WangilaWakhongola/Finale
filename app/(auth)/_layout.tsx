import { Stack, Redirect } from 'expo-router'
import { useAuth } from '../../src/contexts/AuthContext'

export default function AuthLayout() {
  const { session, user, loading } = useAuth()

  if (loading) return null

  if (session && user) {
    if (user.role === 'instructor') {
      return <Redirect href="/(instructor)" />
    }
    return <Redirect href="/(student)" />
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="reset-password" />
    </Stack>
  )
}
