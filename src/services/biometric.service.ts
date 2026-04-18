import * as LocalAuthentication from 'expo-local-authentication'

export const BiometricService = {
  /**
   * Returns true if the device has biometric or PIN hardware available and enrolled.
   */
  async isAvailable(): Promise<boolean> {
    const hasHardware = await LocalAuthentication.hasHardwareAsync()
    const isEnrolled = await LocalAuthentication.isEnrolledAsync()
    return hasHardware && isEnrolled
  },

  /**
   * Prompts the user for biometric or PIN authentication.
   * Falls back to device PIN/passcode when biometric hardware is unavailable.
   * Never transmits biometric data - returns boolean only.
   */
  async authenticate(reason: string): Promise<boolean> {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: reason,
      fallbackLabel: 'Use PIN',
      disableDeviceFallback: false, // allow PIN fallback
      cancelLabel: 'Cancel',
    })

    return result.success
  },
}
