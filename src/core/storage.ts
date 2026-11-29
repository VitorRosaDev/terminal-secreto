export interface SafeStorage {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

/**
 * localStorage pode lançar (modo privado, dados bloqueados, cota cheia).
 * Preferência é conveniência: se falhar, o site continua sem persistir.
 * O acesso é preguiçoso porque só ler `window.localStorage` já pode lançar.
 */
export function createStorage(backend: () => Storage = () => window.localStorage): SafeStorage {
  return {
    get(key) {
      try {
        return backend().getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        backend().setItem(key, value);
      } catch {
        // Sem persistência: a escolha vale só para esta visita.
      }
    },
  };
}
