import { StateCreator } from 'zustand'
import { persist, PersistOptions, PersistStorage, StorageValue } from 'zustand/middleware'
import { z } from 'zod'
import {
  serializeAndCompress,
  decompressAndDeserialize,
  validateAndMerge,
} from '@/lib/persistence/persistence-core'
import type { DeserializedStorageValue } from '@/lib/persistence/storage-types'

/**
 * Custom storage that uses SuperJSON for serialization and Pako for compression.
 */
const createCompressedStorage = (_name: string): PersistStorage<unknown> => {
  return {
    getItem: (key: string) => {
      const val = localStorage.getItem(key)
      if (!val) return null
      let result: DeserializedStorageValue
      try {
        const deserialized = decompressAndDeserialize(val)
        if (typeof deserialized === 'string') {
          try {
            result = JSON.parse(deserialized) as {
              state: Record<string, unknown>
              version?: number
            }
          } catch {
            result = null
          }
        } else {
          result = deserialized as { state: Record<string, unknown>; version?: number }
        }
      } catch (e) {
        console.error(`[Storage] Failed to decompress/parse ${key}`, e)
        result = null
      }
      return result as StorageValue<unknown> | null
    },
    setItem: (key: string, value: unknown) => {
      try {
        const base64 = serializeAndCompress(value)
        localStorage.setItem(key, base64)
      } catch (e) {
        console.error(`[Storage] Failed to compress/save ${key}`, e)
      }
    },
    removeItem: (key: string) => localStorage.removeItem(key),
  }
}

/**
 * Wrapper for Zustand's persist middleware that adds Zod validation.
 *
 * @remarks
 * Uses internal type casting for the state creator to handle complex mutator
 * array types from Zustand's middleware.
 */
export const validatedPersist = <T>(
  schema: z.ZodType<Partial<T>>,
  config: StateCreator<T, [], []>,
  options: PersistOptions<T, unknown>,
): StateCreator<T, [], [['zustand/persist', unknown]]> => {
  return persist(
    (set, get, api) => {
      return config(set, get, api)
    },
    {
      ...options,
      storage: options.storage || createCompressedStorage(options.name),
      merge: (persistedState, currentState) => {
        const customMerge = options.merge as
          | ((persisted: Partial<T>, current: Partial<T>) => Partial<T>)
          | undefined
        return validateAndMerge(schema, persistedState, currentState, {
          name: options.name,
          merge: customMerge as (p: Partial<T>, c: Partial<T>) => Partial<T>,
        }) as T
      },
    },
  ) as StateCreator<T, [], [['zustand/persist', unknown]]>
}
