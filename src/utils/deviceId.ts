import * as Device from 'expo-device'
import * as Crypto from 'expo-crypto'

let cachedDeviceId: string | null = null

/**
 * Returns a stable SHA-256 hash derived from device hardware fields.
 * The result is cached in memory after first computation.
 */
export async function getDeviceId(): Promise<string> {
  if (cachedDeviceId) return cachedDeviceId

  const raw = [
    Device.deviceName ?? 'unknown-device',
    Device.modelName ?? 'unknown-model',
    Device.osVersion ?? 'unknown-os',
    Device.brand ?? 'unknown-brand',
  ].join('|')

  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    raw
  )

  cachedDeviceId = hash
  return hash
}
