import type { LocationDefinition } from '../game/types'

/**
 * Карта обета. Координаты — проценты поля, чтобы доска жила на узком экране.
 */
export const LOCATIONS: LocationDefinition[] = [
  {
    id: 'samye',
    name: 'Самье',
    kind: 'monastery',
    x: 22,
    y: 16,
    neighbors: ['tho', 'milarepa'],
    visitText: 'Первый монастырь. Здесь прячут старые переводы.',
    clanHome: 'nyingma',
  },
  {
    id: 'ganden',
    name: 'Ганден',
    kind: 'monastery',
    x: 76,
    y: 14,
    neighbors: ['tho', 'tsurphu'],
    visitText: 'Обитель жёлтого устава. Слышны учебные дебаты.',
    clanHome: 'gelug',
  },
  {
    id: 'tho',
    name: 'Перевал Тхо',
    kind: 'pass',
    x: 48,
    y: 30,
    neighbors: ['samye', 'ganden', 'tsurphu', 'milarepa', 'manasarovar'],
    visitText: 'Ветер срывает флаги. Отсюда видны все долины.',
  },
  {
    id: 'tsurphu',
    name: 'Цурпху',
    kind: 'monastery',
    x: 80,
    y: 38,
    neighbors: ['ganden', 'tho', 'sakya'],
    visitText: 'Резиденция Кагью. Шаг здесь всегда чуть быстрее мысли.',
    clanHome: 'kagyu',
  },
  {
    id: 'milarepa',
    name: 'Келья Миларепы',
    kind: 'hermitage',
    x: 18,
    y: 42,
    neighbors: ['samye', 'tho', 'mara'],
    visitText: 'Пустая чаша и след на камне.',
  },
  {
    id: 'sakya',
    name: 'Сакья',
    kind: 'monastery',
    x: 82,
    y: 60,
    neighbors: ['tsurphu', 'gyalpo'],
    visitText: 'Серые стены архива. Лишним свиткам места нет.',
    clanHome: 'sakya',
  },
  {
    id: 'manasarovar',
    name: 'Манасаровар',
    kind: 'lake',
    x: 48,
    y: 54,
    neighbors: ['tho', 'mara', 'gyalpo', 'bodhnath'],
    visitText: 'Священное озеро. Вода помнит добуддийские имена.',
  },
  {
    id: 'mara',
    name: 'Чёрная расщелина',
    kind: 'lair',
    x: 20,
    y: 68,
    neighbors: ['milarepa', 'manasarovar', 'yungdrung'],
    visitText: 'Сюда любит садиться тень прообраза.',
  },
  {
    id: 'gyalpo',
    name: 'Красный трон',
    kind: 'lair',
    x: 74,
    y: 76,
    neighbors: ['sakya', 'manasarovar', 'yungdrung'],
    visitText: 'Камни сложены в кривой трон.',
  },
  {
    id: 'bodhnath',
    name: 'Ступа путей',
    kind: 'shrine',
    x: 48,
    y: 74,
    neighbors: ['manasarovar', 'yungdrung'],
    visitText: 'Паломники крутят барабаны и поют короткую мантру.',
  },
  {
    id: 'yungdrung',
    name: 'Юндрунг',
    kind: 'monastery',
    x: 46,
    y: 90,
    neighbors: ['mara', 'gyalpo', 'bodhnath'],
    visitText: 'Врата Бон. Знак высечен до прихода новых школ.',
    clanHome: 'bon',
  },
]

export function getLocation(id: string): LocationDefinition {
  const location = LOCATIONS.find((item) => item.id === id)
  if (!location) {
    throw new Error(`Неизвестная клетка: ${id}`)
  }
  return location
}

/** Уникальные тропы для отрисовки. */
export function listTrails(): Array<[string, string]> {
  const seen = new Set<string>()
  const trails: Array<[string, string]> = []
  for (const location of LOCATIONS) {
    for (const neighborId of location.neighbors) {
      const key = [location.id, neighborId].sort().join(':')
      if (!seen.has(key)) {
        seen.add(key)
        trails.push([location.id, neighborId])
      }
    }
  }
  return trails
}
