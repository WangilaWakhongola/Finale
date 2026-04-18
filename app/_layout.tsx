import React, { useEffect, useRef, useState } from 'react'
import { Animated, Easing, StyleSheet, View } from 'react-native'
import { Slot, useRouter, useSegments } from 'expo-router'
import { AuthProvider, useAuth } from '../src/contexts/AuthContext'
import { LocationProvider } from '../src/contexts/LocationContext'
import { AttendanceProvider } from '../src/contexts/AttendanceContext'
import SplashScreen from '../src/components/SplashScreen'

//  Inner navigator 
function RootNavigator() {
  const { session, user, loading } = useAuth()
  const router = useRouter()
  const segments = useSegments()

  const [showSplash, setShowSplash] = useState(true)
  const fadeAnim = useRef(new Animated.Value(1)).current
  const hasFaded = useRef(false)

  // Dismiss splash after minimum 2.5s AND auth is resolved
  useEffect(() => {
    if (loading) return // wait for auth to finish

    const delay = setTimeout(() => {
      if (hasFaded.current) return
      hasFaded.current = true

      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start(() => setShowSplash(false))
    }, 2500)

    return () => clearTimeout(delay)
  }, [loading])

  // Role-based routing - only after splash is gone
  useEffect(() => {
    if (showSplash || loading) return

    const inAuth = segments[0] === '(auth)'
    const inStudent = segments[0] === '(student)'
    const inInstructor = segments[0] === '(instructor)'

    // Defer navigation to next tick to avoid History.pushState crash on web
    const t = setTimeout(() => {
      if (!session || !user) {
        if (!inAuth) router.replace('/(auth)/login')
        return
      }

      if (user.role === 'instructor') {
        if (!inInstructor) router.replace('/(instructor)')
      } else {
        if (!inStudent) router.replace('/(student)')
      }
    }, 0)

    return () => clearTimeout(t)
  }, [showSplash, session, user, loading, segments, router])

  return (
    <View style={styles.root}>
      {/* App content always rendered underneath */}
      <Slot />

      {/* Splash overlay fades out on top */}
      {showSplash && (
        <Animated.View
          style={[styles.splashOverlay, { opacity: fadeAnim }]}
          // On web, use pointer-events CSS; on native, block touches while visible
          pointerEvents="auto"
        >
          <SplashScreen />
        </Animated.View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  splashOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
  },
})

//  Root layout 
export default function RootLayout() {
  return (
    <AuthProvider>
      <LocationProvider>
        <AttendanceProvider classroomId={null}>
          <RootNavigator />
        </AttendanceProvider>
      </LocationProvider>
    </AuthProvider>
  )
}
