import React, { useEffect, useRef } from 'react'
import { View, Text, Animated, StyleSheet, Dimensions } from 'react-native'

const { width } = Dimensions.get('window')
const ACCENT = '#1A3A5C'

export default function SplashScreen() {
  const progressWidth = useRef(new Animated.Value(0)).current
  const opacity = useRef(new Animated.Value(1)).current
  const pctRef = useRef(new Animated.Value(0)).current

  useEffect(() => {
    Animated.timing(progressWidth, {
      toValue: width * 0.45,
      duration: 2200,
      useNativeDriver: false,
    }).start()
  }, [])

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>
        Attend<Text style={styles.logoFade}>U</Text>
      </Text>
      <Text style={styles.tagline}>CAMPUS ATTENDANCE</Text>
      <View style={styles.trackBg}>
        <Animated.View style={[styles.trackFill, { width: progressWidth }]} />
      </View>
      <Text style={styles.pct}>Loading...</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    fontSize: 38,
    color: '#fff',
    letterSpacing: -1,
    marginBottom: 6,
    fontWeight: '600',
  },
  logoFade: {
    color: 'rgba(255,255,255,0.45)',
  },
  tagline: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.45)',
    letterSpacing: 2.5,
    marginBottom: 48,
  },
  trackBg: {
    width: width * 0.45,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    backgroundColor: '#fff',
    borderRadius: 2,
  },
  pct: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.35)',
    marginTop: 10,
    letterSpacing: 1,
  },
})
