import type { CharacterDefinition, ClanId } from '../game/types'

/**
 * По три персонажа на клан. Роли чуть ироничные, умения опираются
 * на механику своей школы и реально меняют ход.
 */
export const CHARACTERS: CharacterDefinition[] = [
  {
    id: 'gelug-lobsang',
    clanId: 'gelug',
    name: 'Лобсанг Норбу',
    role: 'Судья учебных дебатов',
    quote: '«Сначала устав, потом шаг. И желательно без спешки».',
    stats: { mantra: 3, seal: 4, path: 2, defense: 5 },
    abilityId: 'ironStep',
    abilityName: 'Уставной шаг',
    abilityText: 'Раз за ход следующий шаг Гелуга не тратит действие.',
    portrait: 11,
  },
  {
    id: 'gelug-tashi',
    clanId: 'gelug',
    name: 'Геше Таши',
    role: 'Хранитель лампового круга',
    quote: '«Демон спорит громко. Круг спорит тише и дольше».',
    stats: { mantra: 4, seal: 3, path: 2, defense: 5 },
    abilityId: 'lampCircle',
    abilityName: 'Круг лампы',
    abilityText: 'Потратить действие: +2 к защите до конца хода.',
    portrait: 18,
  },
  {
    id: 'gelug-dolkar',
    clanId: 'gelug',
    name: 'Ани Долкар',
    role: 'Настоятельница неспешной кузни',
    quote: '«Печать любит, когда к ней не бегут».',
    stats: { mantra: 3, seal: 5, path: 1, defense: 4 },
    abilityId: 'quietForge',
    abilityName: 'Тихая кузня',
    abilityText: 'Если в этот ход ещё не шагали, ковка стоит 2 мантры вместо 3.',
    portrait: 23,
  },
  {
    id: 'kagyu-norbu',
    clanId: 'kagyu',
    name: 'Карма Норбу',
    role: 'Монах-детектив по джиннам',
    quote: '«Джинн всегда оставляет чек. Надо только найти слабую печать».',
    stats: { mantra: 4, seal: 3, path: 5, defense: 2 },
    abilityId: 'djinnInterview',
    abilityName: 'Допрос джинна',
    abilityText:
      'Показывает верхнюю карту колоды. Если прообраз на вашей клетке, нужная сила печатей падает на 1.',
    portrait: 31,
  },
  {
    id: 'kagyu-tsewang',
    clanId: 'kagyu',
    name: 'Лама Цеванг',
    role: 'Бегун, который бережёт печати',
    quote: '«Махамудра быстрая. Печать — нет, если я успел её поймать».',
    stats: { mantra: 3, seal: 4, path: 5, defense: 2 },
    abilityId: 'windTrace',
    abilityName: 'След ветра',
    abilityText: 'Следующий шаг в этот ход не срывает печать.',
    portrait: 37,
  },
  {
    id: 'kagyu-dechen',
    clanId: 'kagyu',
    name: 'Дечен Вангмо',
    role: 'Певица второго дыхания',
    quote: '«Первый шаг — тропа. Второй — уже песня».',
    stats: { mantra: 5, seal: 2, path: 4, defense: 3 },
    abilityId: 'pathEcho',
    abilityName: 'Эхо тропы',
    abilityText: 'Если в этот ход уже был шаг, получить 2 мантры.',
    portrait: 42,
  },
  {
    id: 'sakya-legpa',
    clanId: 'sakya',
    name: 'Кунга Легпа',
    role: 'Архивариус двух полок',
    quote: '«Третьей полки нет. Значит, одну рукопись придётся сжечь вежливо».',
    stats: { mantra: 4, seal: 4, path: 2, defense: 3 },
    abilityId: 'rewriteShelf',
    abilityName: 'Переписать полку',
    abilityText: 'Сбросить одну карту из руки и взять новую, даже если полка полна.',
    portrait: 51,
  },
  {
    id: 'sakya-rinchen',
    clanId: 'sakya',
    name: 'Джамьянг Ринчен',
    role: 'Наследник полной кладовой',
    quote: '«Род должен мне две мантры. Я пришёл взыскать».',
    stats: { mantra: 5, seal: 3, path: 2, defense: 3 },
    abilityId: 'bloodLoan',
    abilityName: 'Родовая ссуда',
    abilityText: 'Потратить действие и получить 2 мантры из родовой кладовой.',
    portrait: 56,
  },
  {
    id: 'sakya-pelmo',
    clanId: 'sakya',
    name: 'Долма Пелмо',
    role: 'Переписчица полей рукописи',
    quote: '«На полях всегда написано, чем кончится глава».',
    stats: { mantra: 4, seal: 3, path: 3, defense: 3 },
    abilityId: 'marginPeek',
    abilityName: 'Поля рукописи',
    abilityText: 'Подсмотреть верхнюю карту общей колоды, не беря её.',
    portrait: 61,
  },
  {
    id: 'nyingma-urgyen',
    clanId: 'nyingma',
    name: 'Тертон Ургьен',
    role: 'Искатель спрятанных терм',
    quote: '«Если перевод сорвался, значит, я читал его слишком вежливо».',
    stats: { mantra: 4, seal: 4, path: 3, defense: 2 },
    abilityId: 'rereadTerma',
    abilityName: 'Перечитать терму',
    abilityText: 'Если запретная печать в этот ход сорвалась, открыть её ещё раз.',
    portrait: 71,
  },
  {
    id: 'nyingma-yeshe',
    clanId: 'nyingma',
    name: 'Кхандро Еше',
    role: 'Переводчица мягкого слога',
    quote: '«Старый текст кусается меньше, если сначала с ним поздороваться».',
    stats: { mantra: 5, seal: 3, path: 3, defense: 3 },
    abilityId: 'softSyllable',
    abilityName: 'Мягкий слог',
    abilityText: 'Следующая запретная печать в этот ход удаётся чаще.',
    portrait: 76,
  },
  {
    id: 'nyingma-dorje',
    clanId: 'nyingma',
    name: 'Нгакпа Дордже',
    role: 'Заклинатель уцелевшего слога',
    quote: '«Ход можно потерять. Один слог я всё равно оставлю себе».',
    stats: { mantra: 3, seal: 5, path: 2, defense: 4 },
    abilityId: 'keepSyllable',
    abilityName: 'Удержать слог',
    abilityText: 'Если запретная печать сорвётся, останется 1 действие.',
    portrait: 81,
  },
  {
    id: 'bon-shenrab',
    clanId: 'bon',
    name: 'Шенраб Миво',
    role: 'Жрец закрытой колоды',
    quote: '«Чужая колода шумит. Моя — отвечает по имени».',
    stats: { mantra: 4, seal: 3, path: 3, defense: 3 },
    abilityId: 'callSpirits',
    abilityName: 'Зов духов',
    abilityText: 'Следующее взятие карты идёт из колоды Бон.',
    portrait: 91,
  },
  {
    id: 'bon-lhamo',
    clanId: 'bon',
    name: 'Лхамо Юнгдрунг',
    role: 'Гадалка двух отражений',
    quote: '«Озеро показывает обе колоды. Выбирать всё равно мне».',
    stats: { mantra: 5, seal: 2, path: 3, defense: 3 },
    abilityId: 'lakeMirror',
    abilityName: 'Два отражения',
    abilityText: 'Показать верх общей колоды и верх колоды Бон.',
    portrait: 96,
  },
  {
    id: 'bon-takpa',
    clanId: 'bon',
    name: 'Такпа Бонпо',
    role: 'Барабанщик ночного договора',
    quote: '«Дух кивает, если в руке уже лежит его карта».',
    stats: { mantra: 3, seal: 5, path: 3, defense: 4 },
    abilityId: 'drumPact',
    abilityName: 'Ночной договор',
    abilityText: 'Если в руке есть карта Бон, получить 1 печать.',
    portrait: 99,
  },
]

export function getCharacter(id: string | null | undefined): CharacterDefinition | null {
  if (!id) return null
  return CHARACTERS.find((item) => item.id === id) ?? null
}

export function charactersOf(clanId: ClanId): CharacterDefinition[] {
  return CHARACTERS.filter((item) => item.clanId === clanId)
}

export function defaultCharacterId(clanId: ClanId): string {
  const first = charactersOf(clanId)[0]
  if (!first) {
    throw new Error(`Нет персонажей клана ${clanId}`)
  }
  return first.id
}
