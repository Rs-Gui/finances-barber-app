import { useSyncExternalStore } from 'react'
import type { Estado, Store } from './store'

export function useEstado(store: Store): Estado {
  return useSyncExternalStore(store.inscrever, store.obter, store.obter)
}
