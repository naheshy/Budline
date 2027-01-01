import type { ClanDefinition } from '../game/types'

/** Пять кланов с рабочими механиками каркаса. */
export const CLANS: ClanDefinition[] = [
  {
    id: 'gelug',
    name: 'Гелуг',
    school: 'Дисциплина и дебаты',
    description:
      'Жёлтый устав держит строй. Клан спорит о дхарме так же твёрдо, как держит печать.',
    mechanicTitle: 'Защита, медленный шаг',
    mechanicText:
      'Дебаты дают мантры и +1 к защите. В бою сила прообраза ниже на 1. Шаг стоит ещё и действие.',
    startLocationId: 'ganden',
    startMantras: 3,
    startSeals: 2,
    startHand: 0,
    handLimit: 4,
    movesPerTurn: 1,
    moveCostsAction: true,
    moveSealRisk: 0,
    defenseBonus: 1,
    hasDebate: true,
    hasForbiddenSeal: false,
    usesBonDeck: false,
  },
  {
    id: 'kagyu',
    name: 'Кагью',
    school: 'Махамудра и скорость',
    description:
      'Линия передачи идёт быстро, почти без опоры. За скорость платят печатями.',
    mechanicTitle: 'Два шага, риск печати',
    mechanicText:
      'За ход можно шагнуть дважды. Каждый шаг с шансом 40% срывает одну печать.',
    startLocationId: 'tsurphu',
    startMantras: 3,
    startSeals: 2,
    startHand: 0,
    handLimit: 4,
    movesPerTurn: 2,
    moveCostsAction: false,
    moveSealRisk: 0.4,
    defenseBonus: 0,
    hasDebate: false,
    hasForbiddenSeal: false,
    usesBonDeck: false,
  },
  {
    id: 'sakya',
    name: 'Сакья',
    school: 'Наследственный дом',
    description:
      'Клан входит в игру с полными кладовыми, но архив не держит лишних свитков.',
    mechanicTitle: 'Богатый старт, узкая рука',
    mechanicText:
      'Старт: 6 мантр, 3 печати и 2 карты. В руке можно держать только 2 карты событий.',
    startLocationId: 'sakya',
    startMantras: 6,
    startSeals: 3,
    startHand: 2,
    handLimit: 2,
    movesPerTurn: 1,
    moveCostsAction: false,
    moveSealRisk: 0,
    defenseBonus: 0,
    hasDebate: false,
    hasForbiddenSeal: false,
    usesBonDeck: false,
  },
  {
    id: 'nyingma',
    name: 'Ньингма',
    school: 'Старые переводы',
    description:
      'Древние термы открывают силу рано — или сжигают весь оставшийся ход.',
    mechanicTitle: 'Запретная печать',
    mechanicText:
      'Раз за ход: открыть старый перевод. Успех даёт печати и мантры, провал обрывает ход.',
    startLocationId: 'samye',
    startMantras: 4,
    startSeals: 1,
    startHand: 0,
    handLimit: 4,
    movesPerTurn: 1,
    moveCostsAction: false,
    moveSealRisk: 0,
    defenseBonus: 0,
    hasDebate: false,
    hasForbiddenSeal: true,
    usesBonDeck: false,
  },
  {
    id: 'bon',
    name: 'Бон',
    school: 'Добуддийская магия',
    description:
      'Изначальный путь говорит с озёрами и ветром. Чужие школы этих карт не видят.',
    mechanicTitle: 'Своя колода событий',
    mechanicText:
      'При взятии карты Бон часто тянет из закрытой колоды духов, недоступной другим кланам.',
    startLocationId: 'yungdrung',
    startMantras: 3,
    startSeals: 1,
    startHand: 1,
    handLimit: 4,
    movesPerTurn: 1,
    moveCostsAction: false,
    moveSealRisk: 0,
    defenseBonus: 0,
    hasDebate: false,
    hasForbiddenSeal: false,
    usesBonDeck: true,
  },
]

export function getClan(id: ClanDefinition['id']): ClanDefinition {
  const clan = CLANS.find((item) => item.id === id)
  if (!clan) {
    throw new Error(`Неизвестный клан: ${id}`)
  }
  return clan
}
