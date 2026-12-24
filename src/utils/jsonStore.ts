/**
 * Leitura e escrita de listas JSON no AsyncStorage sem perder dados.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export const CORRUPTED_SUFFIX = ':corrompido';

export interface StoredList {
  /** false quando a chave nunca foi gravada (ou o conteúdo era ilegível). */
  exists: boolean;
  items: unknown[];
}

/**
 * Lê uma lista. Lança se a leitura falhar: quem vai gravar em seguida não pode
 * confundir "não consegui ler" com "está vazio", ou apagaria tudo.
 * Conteúdo ilegível é copiado para outra chave antes de ser tratado como vazio.
 */
export async function readList(key: string): Promise<StoredList> {
  const data = await AsyncStorage.getItem(key);
  if (!data) return { exists: false, items: [] };

  try {
    const parsed: unknown = JSON.parse(data);
    if (Array.isArray(parsed)) return { exists: true, items: parsed };
  } catch {
    // Tratado abaixo, junto com JSON válido que não é lista
  }
  console.warn(`Dados ilegíveis em ${key}; cópia guardada em ${key}${CORRUPTED_SUFFIX}`);
  await AsyncStorage.setItem(key + CORRUPTED_SUFFIX, data);
  return { exists: false, items: [] };
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * Executa uma alteração por vez. Sem isso, dois toques rápidos leem a mesma
 * lista e a segunda gravação desfaz a primeira. Não aninhar chamadas.
 */
export function runExclusive<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
}
