// Полная интерактивная база для RPG-квеста «Академия Алхимии: Путь к Философскому камню»
// Все 34 задания ЕГЭ (№1–34) + 7 комнат замка + награды + справочные свитки

const CASTLE_ROOMS = [
  {
    id: 'hall',
    name: 'Зал Элементов',
    subtitle: 'Входной холл · Задания №1–5',
    npcName: 'Магистр Аргон',
    npcRole: 'Хранитель Зала Элементов',
    npcGreeting: 'Приветствую, юный алхимик! Прежде чем варить эликсиры, докажи, что знаешь основы строения атома и периодического закона. За каждый верный ответ я вручу тебе инструмент или свиток!',
    npcColor: '#0284c7',
    floorColor: '#2c2a35',
    tileAlt: '#32303d',
    wallColor: '#1e1c24',
    accentColor: '#38bdf8',
    doors: [
      { to: 'dungeon', label: 'Подземелье', x: 560, y: 195, side: 'right' },
      { to: 'greenhouse', label: 'Оранжерея', x: 287, y: 54, side: 'top' },
      { to: 'lab', label: 'Главная Лаборатория', x: 34, y: 195, side: 'left', lockedByKey: true }
    ]
  },
  {
    id: 'dungeon',
    name: 'Подземелье Неорганики',
    subtitle: 'Минеральный погреб · Задания №6–9',
    npcName: 'Мастер Феррум',
    npcRole: 'Смотритель Подземелий',
    npcGreeting: 'Осторожнее у котлов! Здесь хранятся соли, оксиды и редкие минералы. Справишься с неорганикой — получишь медный купорос, серу, киноварь и крепкий штатив.',
    npcColor: '#ea580c',
    floorColor: '#292524',
    tileAlt: '#302b29',
    wallColor: '#1c1917',
    accentColor: '#fb923c',
    doors: [
      { to: 'hall', label: 'Зал Элементов', x: 34, y: 195, side: 'left' },
      { to: 'tower', label: 'Часовая Башня', x: 287, y: 54, side: 'top' }
    ]
  },
  {
    id: 'greenhouse',
    name: 'Оранжерея Органики',
    subtitle: 'Стеклянная теплица · Задания №10–16',
    npcName: 'Травница Флора',
    npcRole: 'Мастер Органических Смесей',
    npcGreeting: 'Добро пожаловать в теплицу! Все тайны углеводородов, спиртов, кислот и аминов живут здесь. Реши мои 7 испытаний — и заберёшь колбу Вюрца, спиртовку и холодильник Либиха.',
    npcColor: '#059669',
    floorColor: '#1e2f26',
    tileAlt: '#24382d',
    wallColor: '#14221b',
    accentColor: '#34d399',
    doors: [
      { to: 'hall', label: 'Зал Элементов', x: 287, y: 360, side: 'bottom' },
      { to: 'tower', label: 'Часовая Башня', x: 560, y: 195, side: 'right' },
      { to: 'library', label: 'Библиотека', x: 34, y: 195, side: 'left' }
    ]
  },
  {
    id: 'tower',
    name: 'Часовая Башня Равновесия',
    subtitle: 'Обсерватория · Задания №17–23',
    npcName: 'Магистр Хронос',
    npcRole: 'Астроном-Кинетик',
    npcGreeting: 'Время, скорость реакций, электролиз и равновесие Ле Шателье — вот сердце алхимии! Ответь на вопросы башни, чтобы добыть катализатор, электроды и термометр.',
    npcColor: '#7c3aed',
    floorColor: '#252136',
    tileAlt: '#2c2740',
    wallColor: '#191626',
    accentColor: '#a78bfa',
    doors: [
      { to: 'dungeon', label: 'Подземелье', x: 287, y: 360, side: 'bottom' },
      { to: 'greenhouse', label: 'Оранжерея', x: 34, y: 195, side: 'left' }
    ]
  },
  {
    id: 'library',
    name: 'Большая Библиотека',
    subtitle: 'Зал Свитков · Задания №24–28',
    npcName: 'Аурелия',
    npcRole: 'Хранительница Свитков',
    npcGreeting: 'Тише, свитки не любят спешки! Проверь себя в качественных реакциях и точных расчётах — и получишь реактив Толленса, фарфоровый тигель и мерный цилиндр.',
    npcColor: '#d97706',
    floorColor: '#33281f',
    tileAlt: '#3b2f24',
    wallColor: '#231b14',
    accentColor: '#fbbf24',
    doors: [
      { to: 'greenhouse', label: 'Оранжерея', x: 560, y: 195, side: 'right' },
      { to: 'scriptorium', label: 'Тайный Скрипторий', x: 287, y: 54, side: 'top' }
    ]
  },
  {
    id: 'scriptorium',
    name: 'Тайный Скрипторий',
    subtitle: 'Высшие испытания · №29–34',
    npcName: 'Магистр Солярис',
    npcRole: 'Глава Академии Алхимии',
    npcGreeting: 'Ты дошёл до самых сложных испытаний Великого Делания! Пройди пошаговые задачи №29–34 — когда будут пройдены все 34 испытания замка, откроется Ключ от Главной Лаборатории!',
    npcColor: '#e11d48',
    floorColor: '#2e1f27',
    tileAlt: '#38252f',
    wallColor: '#1f141a',
    accentColor: '#fb7185',
    doors: [
      { to: 'library', label: 'Библиотека', x: 287, y: 360, side: 'bottom' },
      { to: 'lab', label: 'Главная Лаборатория', x: 560, y: 195, side: 'right', lockedByKey: true }
    ]
  },
  {
    id: 'lab',
    name: 'Главная Лаборатория',
    subtitle: 'Финал · Синтез Философского камня',
    npcName: 'Алхимический Стол',
    npcRole: 'Установка Великого Делания',
    npcGreeting: 'Всё готово для синтеза! Собери алхимическую установку из добытого оборудования и смешай реактивы в верном порядке, чтобы создать Философский камень.',
    npcColor: '#eab308',
    floorColor: '#27231d',
    tileAlt: '#302b23',
    wallColor: '#1a1712',
    accentColor: '#facc15',
    doors: [
      { to: 'hall', label: 'Зал Элементов', x: 560, y: 185, side: 'right' }
    ]
  }
];

// Справочные свитки, которые открываются в Рюкзаке как реальные шпаргалки!
const REFERENCE_SCROLLS = {
  'scroll-ptable': {
    title: '📜 Свиток периодического закона',
    body: '• В периоде (слева направо): радиус атома ↓, электроотрицательность ↑, неметаллические свойства ↑.\n• В группе (сверху вниз): радиус ↑, металлические свойства ↑, восстановительные свойства ↑.\n• 3-й период: Na, Mg, Al, Si, P, S, Cl, Ar.\n• Провал электрона: Cr (3d⁵4s¹ — 6 неспаренных e⁻), Cu (3d¹⁰4s¹ — 1 неспаренный e⁻).'
  },
  'scroll-salts': {
    title: '📜 Свиток классификации веществ',
    body: '• Несолеобразующие оксиды: CO, NO, N₂O, SiO.\n• Амфотерные оксиды: BeO, ZnO, Al₂O₃, Cr₂O₃, Fe₂O₃, PbO.\n• Кислые соли содержат H в анионе: NaHCO₃, KHSO₄, Ca(H₂PO₄)₂.\n• Основные соли содержат OH: (CuOH)₂CO₃ (малахит).'
  },
  'scroll-lechatelier': {
    title: '📜 Свиток принципа Ле Шателье',
    body: '• Повышение температуры → смещает равновесие в сторону эндотермической реакции (−Q).\n• Повышение давления → в сторону меньшего числа молей ГАЗОВ.\n• Добавление реагента → в сторону продуктов; добавление продукта → в обратную сторону.\n• Катализатор равновесие НЕ смещает (ускоряет обе реакции одинаково).'
  },
  'scroll-molar': {
    title: '📜 Свиток молярных масс (г/моль)',
    body: 'H = 1, C = 12, N = 14, O = 16, Na = 23, S = 32, Cl = 35,5, K = 39, Ca = 40, Fe = 56, Cu = 64, Ba = 137.\n• M(CaCO₃) = 100 · M(CaO) = 56\n• M(BaCl₂) = 208 · M(Na₂SO₄) = 142 · M(BaSO₄) = 233\n• Молярный объём газа (н.у.): Vm = 22,4 л/моль.'
  },
  'scroll-opus': {
    title: '📖 Манускрипт Великого Делания',
    body: 'Порядок сборки установки в Главной Лаборатории:\n1) Железный штатив → 2) Спиртовка → 3) Колба Вюрца → 4) Холодильник Либиха → 5) Фарфоровый тигель.\n\nПорядок смешивания реактивов:\n1) Царская водка → 2) Золотая пыль → 3) Киноварь → 4) Философская ртуть → 5) Кристалл-затравка.'
  }
};

// Все 34 интерактивных задания ЕГЭ по химии
// Типы UI:
// - 'multi': выбор N правильных номеров (answer: [1,3], exactOrder: false/true)
// - 'match': сопоставление пар А/Б/В/Г с вариантами из выпадающего списка
// - 'number': ввод числа (допускает запятую или точку)
// - 'steps': пошаговый интерактив 2-й части (массив подшагов типа choice / number)
const ALCHEMY_TASKS = [
  // ================= ЗАЛ ЭЛЕМЕНТОВ (№1–5) =================
  {
    num: 1, room: 'hall', topic: 'Строение электронной оболочки',
    reward: { id: 'scroll-ptable', icon: '📜', name: 'Свиток периодического закона', kind: 'scroll' },
    type: 'multi', pickCount: 2, ordered: false,
    question: 'Дан ряд элементов: 1) Na  2) Si  3) Cl  4) Cr  5) O.\nВыберите ДВА элемента, атомы которых в основном состоянии имеют ровно ОДИН неспаренный электрон:',
    options: [
      { id: '1', text: '1) Na' },
      { id: '2', text: '2) Si' },
      { id: '3', text: '3) Cl' },
      { id: '4', text: '4) Cr' },
      { id: '5', text: '5) O' }
    ],
    answer: ['1', '3'],
    explanation: 'Na: 3s¹ (1 неспаренный e⁻); Cl: 3s²3p⁵ (1 неспаренный e⁻). У Si — 2, у Cr (3d⁵4s¹) — 6, у O — 2.'
  },
  {
    num: 2, room: 'hall', topic: 'Периодический закон',
    reward: { id: 'eq-scales', icon: '⚖️', name: 'Латунные весы', kind: 'equip' },
    type: 'match',
    question: 'Из ряда (1) Na  2) Si  3) Cl  4) Cr  5) O выберите три элемента одного периода и расставьте их в порядке УСИЛЕНИЯ неметаллических свойств:',
    rows: [
      { label: '1-й (самые слабые)', answer: '1' },
      { label: '2-й (средние)', answer: '2' },
      { label: '3-й (самые сильные)', answer: '3' }
    ],
    choices: [
      { id: '1', text: '1) Na' },
      { id: '2', text: '2) Si' },
      { id: '3', text: '3) Cl' },
      { id: '4', text: '4) Cr' },
      { id: '5', text: '5) O' }
    ],
    explanation: 'В 3-м периоде находятся Na, Si, Cl. Слева направо по периоду неметаллические свойства усиливаются: Na → Si → Cl.'
  },
  {
    num: 3, room: 'hall', topic: 'Степени окисления',
    reward: { id: 'eq-mortar', icon: '🥣', name: 'Кварцевая ступка с пестиком', kind: 'equip' },
    type: 'multi', pickCount: 2, ordered: false,
    question: 'Из ряда (1) Na  2) Si  3) Cl  4) Cr  5) O выберите ДВА элемента, которые в химических соединениях НЕ проявляют отрицательных степеней окисления:',
    options: [
      { id: '1', text: '1) Na' },
      { id: '2', text: '2) Si' },
      { id: '3', text: '3) Cl' },
      { id: '4', text: '4) Cr' },
      { id: '5', text: '5) O' }
    ],
    answer: ['1', '4'],
    explanation: 'Металлы (Na и Cr) в химических соединениях никогда не проявляют отрицательных степеней окисления.'
  },
  {
    num: 4, room: 'hall', topic: 'Химическая связь и решётки',
    reward: { id: 'reag-crystal', icon: '💎', name: 'Кристалл-затравка', kind: 'reagent', labOrder: 5 },
    type: 'multi', pickCount: 2, ordered: false,
    question: 'Выберите ДВА вещества с молекулярной кристаллической решёткой и ковалентной полярной связью:',
    options: [
      { id: '1', text: '1) SiO₂' },
      { id: '2', text: '2) H₂S' },
      { id: '3', text: '3) NaCl' },
      { id: '4', text: '4) NH₃' },
      { id: '5', text: '5) O₂' }
    ],
    answer: ['2', '4'],
    explanation: 'H₂S и NH₃ имеют молекулярную решётку и ковалентную полярную связь. У O₂ решётка молекулярная, но связь ковалентная неполярная; у SiO₂ — атомная; у NaCl — ионная.'
  },
  {
    num: 5, room: 'hall', topic: 'Классификация веществ',
    reward: { id: 'scroll-salts', icon: '📜', name: 'Свиток классификации солей', kind: 'scroll' },
    type: 'match',
    question: 'Подберите из списка вещество для каждой категории:',
    rows: [
      { label: 'А) Кислая соль', answer: '2' },
      { label: 'Б) Амфотерный оксид', answer: '3' },
      { label: 'В) Несолеобразующий оксид', answer: '1' }
    ],
    choices: [
      { id: '1', text: '1) CO' },
      { id: '2', text: '2) NaHCO₃' },
      { id: '3', text: '3) ZnO' },
      { id: '4', text: '4) CaO' },
      { id: '5', text: '5) Na₂SO₄' },
      { id: '6', text: '6) (CuOH)₂CO₃' }
    ],
    explanation: 'NaHCO₃ — кислая соль, ZnO — амфотерный оксид, CO — несолеобразующий оксид.'
  },

  // ================= ПОДЗЕМЕЛЬЕ НЕОРГАНИКИ (№6–9) =================
  {
    num: 6, room: 'dungeon', topic: 'Пробирки X и Y',
    reward: { id: 'reag-cuso4', icon: '🧪', name: 'Медный купорос CuSO₄·5H₂O', kind: 'reagent' },
    type: 'match',
    question: 'В две пробирки с раствором CuCl₂ добавили растворы X и Y. В первой выпал голубой студенистый осадок, во второй — белый творожистый. Определите X и Y:',
    rows: [
      { label: 'Вещество X (голубой осадок)', answer: '1' },
      { label: 'Вещество Y (белый осадок)', answer: '3' }
    ],
    choices: [
      { id: '1', text: '1) NaOH' },
      { id: '2', text: '2) HCl' },
      { id: '3', text: '3) AgNO₃' },
      { id: '4', text: '4) KNO₃' },
      { id: '5', text: '5) Ba(NO₃)₂' }
    ],
    explanation: 'CuCl₂ + 2NaOH = Cu(OH)₂↓(голубой); CuCl₂ + 2AgNO₃ = 2AgCl↓(белый).'
  },
  {
    num: 7, room: 'dungeon', topic: 'Вещество ↔ набор реагентов',
    reward: { id: 'reag-sulfur', icon: '🟡', name: 'Очищенная сера S', kind: 'reagent' },
    type: 'match',
    question: 'Установите соответствие между веществом и набором реагентов, с каждым из которых оно реагирует:',
    rows: [
      { label: 'А) S', answer: '2' },
      { label: 'Б) Fe₂O₃', answer: '3' },
      { label: 'В) NaOH', answer: '4' },
      { label: 'Г) BaCl₂', answer: '1' }
    ],
    choices: [
      { id: '1', text: '1) H₂SO₄, AgNO₃, Na₂CO₃' },
      { id: '2', text: '2) H₂, O₂, Fe' },
      { id: '3', text: '3) HCl, CO, Al' },
      { id: '4', text: '4) CO₂, CuSO₄, HCl' },
      { id: '5', text: '5) N₂, Au, Ne' }
    ],
    explanation: 'S реагирует с H₂, O₂, Fe (2); Fe₂O₃ — с HCl, CO, Al (3); NaOH — с CO₂, CuSO₄, HCl (4); BaCl₂ — с H₂SO₄, AgNO₃, Na₂CO₃ (1).'
  },
  {
    num: 8, room: 'dungeon', topic: 'Исходные вещества ↔ продукты',
    reward: { id: 'reag-cinnabar', icon: '🔴', name: 'Киноварь HgS', kind: 'reagent', labOrder: 3 },
    type: 'match',
    question: 'Установите соответствие между исходными веществами и продуктами реакции:',
    rows: [
      { label: 'А) Fe + HCl(р-р)', answer: '1' },
      { label: 'Б) Fe + Cl₂', answer: '2' },
      { label: 'В) FeO + HCl', answer: '3' },
      { label: 'Г) Fe₂O₃ + HCl', answer: '4' }
    ],
    choices: [
      { id: '1', text: '1) FeCl₂ + H₂' },
      { id: '2', text: '2) FeCl₃' },
      { id: '3', text: '3) FeCl₂ + H₂O' },
      { id: '4', text: '4) FeCl₃ + H₂O' },
      { id: '5', text: '5) FeCl₃ + H₂' }
    ],
    explanation: 'С HCl железо даёт FeCl₂ + H₂ (1); с Cl₂ — FeCl₃ (2); оксиды дают соли той же степени окисления и воду (3, 4).'
  },
  {
    num: 9, room: 'dungeon', topic: 'Неорганическая цепочка X → Y',
    reward: { id: 'eq-stand', icon: '🔧', name: 'Железный штатив с лапкой', kind: 'equip', labOrder: 1 },
    type: 'match',
    question: 'Задана схема превращений: Fe →(+Cl₂) X →(+Na₂CO₃, H₂O) Y →(t) Fe₂O₃. Определите вещества X и Y:',
    rows: [
      { label: 'Вещество X', answer: '2' },
      { label: 'Вещество Y', answer: '4' }
    ],
    choices: [
      { id: '1', text: '1) FeCl₂' },
      { id: '2', text: '2) FeCl₃' },
      { id: '3', text: '3) Fe(OH)₂' },
      { id: '4', text: '4) Fe(OH)₃' },
      { id: '5', text: '5) Fe₂(CO₃)₃' }
    ],
    explanation: 'Хлор окисляет железо до FeCl₃ (2). При добавлении раствора Na₂CO₃ идёт совместный гидролиз с образованием Fe(OH)₃↓ (4), при прокаливании которого получается Fe₂O₃.'
  },

  // ================= ОРАНЖЕРЕЯ ОРГАНИКИ (№10–16) =================
  {
    num: 10, room: 'greenhouse', topic: 'Классификация органики',
    reward: { id: 'reag-ethanol', icon: '🧴', name: 'Винный спирт (этанол)', kind: 'reagent' },
    type: 'match',
    question: 'Установите соответствие между тривиальным названием и классом органического вещества:',
    rows: [
      { label: 'А) Ацетон', answer: '2' },
      { label: 'Б) Изопрен', answer: '1' },
      { label: 'В) Глицин', answer: '3' }
    ],
    choices: [
      { id: '1', text: '1) Алкадиены' },
      { id: '2', text: '2) Кетоны' },
      { id: '3', text: '3) Аминокислоты' },
      { id: '4', text: '4) Альдегиды' }
    ],
    explanation: 'Ацетон — кетон (2), изопрен — алкадиен (1), глицин — аминокислота (3).'
  },
  {
    num: 11, room: 'greenhouse', topic: 'Изомерия',
    reward: { id: 'eq-funnel', icon: '🔻', name: 'Стеклянная воронка с фильтром', kind: 'equip' },
    type: 'multi', pickCount: 2, ordered: false,
    question: 'Выберите ДВА вещества, которые являются структурными изомерами бутена-1 (C₄H₈):',
    options: [
      { id: '1', text: '1) Бутан' },
      { id: '2', text: '2) Циклобутан' },
      { id: '3', text: '3) Метилпропен' },
      { id: '4', text: '4) Бутин-1' },
      { id: '5', text: '5) Пентадиен-1,3' }
    ],
    answer: ['2', '3'],
    explanation: 'Циклобутан и метилпропен имеют ту же молекулярную формулу C₄H₈.'
  },
  {
    num: 12, room: 'greenhouse', topic: 'Свойства углеводородов',
    reward: { id: 'eq-burner', icon: '🔥', name: 'Спиртовка с фитилём', kind: 'equip', labOrder: 2 },
    type: 'multi', pickCount: 0, ordered: false,
    question: 'Выберите ВСЕ вещества, которые обесцвечивают бромную воду при обычных условиях:',
    options: [
      { id: '1', text: '1) Этан' },
      { id: '2', text: '2) Этилен' },
      { id: '3', text: '3) Ацетилен' },
      { id: '4', text: '4) Бензол' },
      { id: '5', text: '5) Стирол' }
    ],
    answer: ['2', '3', '5'],
    explanation: 'Бромную воду обесцвечивают этилен, ацетилен и стирол (есть кратные связи C=C / C≡C).'
  },
  {
    num: 13, room: 'greenhouse', topic: 'Азотсодержащие соединения',
    reward: { id: 'reag-nh3', icon: '🧪', name: 'Вытяжка аммиака', kind: 'reagent' },
    type: 'multi', pickCount: 2, ordered: false,
    question: 'Выберите ДВА вещества, с которыми реагирует анилин (C₆H₅NH₂):',
    options: [
      { id: '1', text: '1) NaOH' },
      { id: '2', text: '2) HCl' },
      { id: '3', text: '3) Br₂ (водн.)' },
      { id: '4', text: '4) CH₄' },
      { id: '5', text: '5) K₂SO₄' }
    ],
    answer: ['2', '3'],
    explanation: 'Анилин реагирует с HCl (основные свойства) и с бромной водой (белый осадок 2,4,6-триброманилина).'
  },
  {
    num: 14, room: 'greenhouse', topic: 'Реакции углеводородов',
    reward: { id: 'eq-flask', icon: '⚗️', name: 'Колба Вюрца', kind: 'equip', labOrder: 3 },
    type: 'match',
    question: 'Установите соответствие между реакцией и её основным органическим продуктом:',
    rows: [
      { label: 'А) Пропен + HBr', answer: '1' },
      { label: 'Б) Пропен + H₂O (H⁺)', answer: '3' },
      { label: 'В) Ацетилен + H₂O (Hg²⁺)', answer: '4' },
      { label: 'Г) Толуол + KMnO₄ (H₂SO₄, t)', answer: '5' }
    ],
    choices: [
      { id: '1', text: '1) 2-бромпропан' },
      { id: '2', text: '2) 1-бромпропан' },
      { id: '3', text: '3) Пропанол-2' },
      { id: '4', text: '4) Ацетальдегид' },
      { id: '5', text: '5) Бензойная кислота' },
      { id: '6', text: '6) Фенол' }
    ],
    explanation: 'По правилу Марковникова пропен даёт 2-бромпропан (1) и пропанол-2 (3); реакция Кучерова — ацетальдегид (4); окисление толуола — бензойную кислоту (5).'
  },
  {
    num: 15, room: 'greenhouse', topic: 'Реакции кислородсодержащих',
    reward: { id: 'reag-acetic', icon: '🧪', name: 'Ледяная уксусная кислота', kind: 'reagent' },
    type: 'match',
    question: 'Установите соответствие между реагентами и основным органическим продуктом:',
    rows: [
      { label: 'А) Этанол + CuO (t)', answer: '1' },
      { label: 'Б) Этаналь + Cu(OH)₂ (t)', answer: '2' },
      { label: 'В) CH₃COOH + C₂H₅OH (H⁺)', answer: '3' },
      { label: 'Г) Фенол + NaOH', answer: '4' }
    ],
    choices: [
      { id: '1', text: '1) Этаналь' },
      { id: '2', text: '2) Уксусная кислота' },
      { id: '3', text: '3) Этилацетат' },
      { id: '4', text: '4) Фенолят натрия' },
      { id: '5', text: '5) Диэтиловый эфир' }
    ],
    explanation: 'Этанол + CuO → этаналь (1); этаналь + Cu(OH)₂(t) → уксусная кислота + Cu₂O↓ (2); этерификация → этилацетат (3); фенол + NaOH → фенолят натрия (4).'
  },
  {
    num: 16, room: 'greenhouse', topic: 'Органическая цепочка X → Y',
    reward: { id: 'eq-condenser', icon: '🧊', name: 'Холодильник Либиха', kind: 'equip', labOrder: 4 },
    type: 'match',
    question: 'Задана схема: CH₂=CH₂ →(+H₂O, H⁺) X →(+Na) Y. Определите вещества X и Y:',
    rows: [
      { label: 'Вещество X', answer: '1' },
      { label: 'Вещество Y', answer: '3' }
    ],
    choices: [
      { id: '1', text: '1) Этанол' },
      { id: '2', text: '2) Этаналь' },
      { id: '3', text: '3) Этилат натрия' },
      { id: '4', text: '4) Ацетат натрия' },
      { id: '5', text: '5) Этан' }
    ],
    explanation: 'Гидратация этилена даёт этанол (1), реакция с Na — этилат натрия (3).'
  },

  // ================= ЧАСОВАЯ БАШНЯ РАВНОВЕСИЯ (№17–23) =================
  {
    num: 17, room: 'tower', topic: 'Классификация реакций',
    reward: { id: 'eq-hourglass', icon: '⏳', name: 'Песочные часы кинетики', kind: 'equip' },
    type: 'multi', pickCount: 0, ordered: false,
    question: 'Выберите ВСЕ реакции, которые являются окислительно-восстановительными:',
    options: [
      { id: '1', text: '1) CaCO₃ = CaO + CO₂' },
      { id: '2', text: '2) Zn + 2HCl = ZnCl₂ + H₂' },
      { id: '3', text: '3) NaOH + HCl = NaCl + H₂O' },
      { id: '4', text: '4) 2KClO₃ = 2KCl + 3O₂' },
      { id: '5', text: '5) BaCl₂ + Na₂SO₄ = BaSO₄ + 2NaCl' }
    ],
    answer: ['2', '4'],
    explanation: 'Степени окисления меняются только в реакциях 2 (Zn, H) и 4 (Cl, O).'
  },
  {
    num: 18, room: 'tower', topic: 'Скорость реакции',
    reward: { id: 'eq-catalyst', icon: '🕸️', name: 'Платиновая сетка-катализатор', kind: 'equip' },
    type: 'multi', pickCount: 0, ordered: false,
    question: 'Выберите ВСЕ воздействия, которые УВЕЛИЧИВАЮТ скорость реакции Fe(тв) + 2HCl(р-р) = FeCl₂ + H₂↑:',
    options: [
      { id: '1', text: '1) Измельчение железа' },
      { id: '2', text: '2) Повышение температуры' },
      { id: '3', text: '3) Разбавление кислоты водой' },
      { id: '4', text: '4) Увеличение концентрации HCl' },
      { id: '5', text: '5) Повышение давления' }
    ],
    answer: ['1', '2', '4'],
    explanation: 'Скорость растёт при измельчении твёрдого Fe (1), нагреве (2) и росте концентрации HCl (4).'
  },
  {
    num: 19, room: 'tower', topic: 'Окислитель и восстановитель',
    reward: { id: 'reag-kmno4', icon: '🟣', name: 'Перманганат калия KMnO₄', kind: 'reagent' },
    type: 'match',
    question: 'Определите роль серы (S) в реакциях:',
    rows: [
      { label: 'А) S + O₂ = SO₂', answer: '2' },
      { label: 'Б) S + Fe = FeS', answer: '1' },
      { label: 'В) 3S + 6KOH = 2K₂S + K₂SO₃ + 3H₂O', answer: '3' }
    ],
    choices: [
      { id: '1', text: '1) Только окислитель' },
      { id: '2', text: '2) Только восстановитель' },
      { id: '3', text: '3) И окислитель, и восстановитель' },
      { id: '4', text: '4) Не меняет ст. окисления' }
    ],
    explanation: 'А: S⁰→S⁺⁴ (восстановитель, 2); Б: S⁰→S⁻² (окислитель, 1); В: S⁰→S⁻² и S⁺⁴ (3).'
  },
  {
    num: 20, room: 'tower', topic: 'Электролиз растворов',
    reward: { id: 'eq-electrodes', icon: '⚡', name: 'Графитовые электроды', kind: 'equip' },
    type: 'match',
    question: 'Установите соответствие между солью и продуктом на КАТОДЕ при электролизе водного раствора:',
    rows: [
      { label: 'А) NaCl', answer: '1' },
      { label: 'Б) CuSO₄', answer: '2' },
      { label: 'В) AgNO₃', answer: '3' }
    ],
    choices: [
      { id: '1', text: '1) Водород' },
      { id: '2', text: '2) Медь' },
      { id: '3', text: '3) Серебро' },
      { id: '4', text: '4) Натрий' }
    ],
    explanation: 'Активный Na⁺ не восстанавливается в воде → H₂ (1); Cu²⁺ → Cu (2); Ag⁺ → Ag (3).'
  },
  {
    num: 21, room: 'tower', topic: 'Гидролиз и шкала pH',
    reward: { id: 'eq-ph', icon: '📏', name: 'Индикаторная pH-бумага', kind: 'equip' },
    type: 'match',
    question: 'Расположите растворы одинаковой концентрации в порядке ВОЗРАСТАНИЯ pH (от кислой к щелочной):',
    rows: [
      { label: '1-й (самый низкий pH)', answer: '1' },
      { label: '2-й', answer: '2' },
      { label: '3-й', answer: '3' },
      { label: '4-й (самый высокий pH)', answer: '4' }
    ],
    choices: [
      { id: '1', text: '1) HCl' },
      { id: '2', text: '2) AlCl₃' },
      { id: '3', text: '3) NaCl' },
      { id: '4', text: '4) Na₂CO₃' }
    ],
    explanation: 'HCl (сильная к-та) < AlCl₃ (гидролиз по катиону) < NaCl (нейтральная) < Na₂CO₃ (гидролиз по аниону).'
  },
  {
    num: 22, room: 'tower', topic: 'Смещение равновесия',
    reward: { id: 'scroll-lechatelier', icon: '📜', name: 'Свиток принципа Ле Шателье', kind: 'scroll' },
    type: 'match',
    question: 'Дана система: N₂(г) + 3H₂(г) ⇄ 2NH₃(г) + Q. Куда сместится равновесие при воздействиях?',
    rows: [
      { label: 'А) Повышение давления', answer: '1' },
      { label: 'Б) Повышение температуры', answer: '2' },
      { label: 'В) Добавление NH₃', answer: '2' },
      { label: 'Г) Добавление катализатора', answer: '3' }
    ],
    choices: [
      { id: '1', text: '1) В сторону прямой реакции' },
      { id: '2', text: '2) В сторону обратной реакции' },
      { id: '3', text: '3) Практически не смещается' }
    ],
    explanation: 'Давление → прямая (4→2 газа); нагрев → обратная (−Q); добавление NH₃ → обратная; катализатор → не смещает.'
  },
  {
    num: 23, room: 'tower', topic: 'Расчётная таблица равновесия',
    reward: { id: 'eq-thermo', icon: '🌡️', name: 'Ртутный термометр', kind: 'equip' },
    type: 'match',
    question: 'Реакция N₂ + 3H₂ ⇄ 2NH₃. В реактор поместили азот и водород: исходные [N₂]=0,8; [H₂]=X. Равновесные концентрации: [N₂]=0,5; [H₂]=0,6; [NH₃]=Y (моль/л). Найдите X и Y:',
    rows: [
      { label: 'X = [H₂] исх.', answer: '5' },
      { label: 'Y = [NH₃] равн.', answer: '2' }
    ],
    choices: [
      { id: '1', text: '1) 0,3' },
      { id: '2', text: '2) 0,6' },
      { id: '3', text: '3) 0,9' },
      { id: '4', text: '4) 1,2' },
      { id: '5', text: '5) 1,5' },
      { id: '6', text: '6) 1,8' }
    ],
    explanation: 'Δ[N₂]=0,3 → Δ[H₂]=0,9 → X=0,6+0,9=1,5 (5); Y=2×0,3=0,6 (2).'
  },

  // ================= БИБЛИОТЕКА РЕАКТИВОВ (№24–28) =================
  {
    num: 24, room: 'library', topic: 'Качественные реакции',
    reward: { id: 'reag-tollens', icon: '🪞', name: 'Реактив Толленса (Ag₂O в NH₃)', kind: 'reagent' },
    type: 'match',
    question: 'Выберите реактив, с помощью которого можно различить каждую пару веществ:',
    rows: [
      { label: 'А) Этанол и глицерин', answer: '1' },
      { label: 'Б) Глюкоза и сахароза', answer: '4' },
      { label: 'В) NaCl и NaNO₃', answer: '2' },
      { label: 'Г) Этилен и этан', answer: '3' }
    ],
    choices: [
      { id: '1', text: '1) Cu(OH)₂ (свежеосажд.)' },
      { id: '2', text: '2) AgNO₃' },
      { id: '3', text: '3) Br₂ (водн.)' },
      { id: '4', text: '4) Ag₂O (аммиачный р-р, t)' },
      { id: '5', text: '5) NaOH' }
    ],
    explanation: 'Глицерин + Cu(OH)₂ → ярко-синий р-р (1); глюкоза → серебряное зеркало (4); NaCl + AgNO₃ → белый творожистый осадок AgCl↓, с NaNO₃ реакции нет (2); этилен обесцвечивает Br₂ (3).'
  },
  {
    num: 25, room: 'library', topic: 'Лабораторная посуда и приборы',
    reward: { id: 'eq-crucible', icon: '🏺', name: 'Фарфоровый тигель со щипцами', kind: 'equip', labOrder: 5 },
    type: 'match',
    question: 'Установите соответствие между лабораторной посудой и её основным назначением:',
    rows: [
      { label: 'А) Делительная воронка', answer: '2' },
      { label: 'Б) Фарфоровая ступка с пестиком', answer: '3' },
      { label: 'В) Холодильник Либиха', answer: '1' },
      { label: 'Г) Выпарительная чашка', answer: '4' }
    ],
    choices: [
      { id: '1', text: '1) Конденсация паров при перегонке' },
      { id: '2', text: '2) Разделение несмешивающихся жидкостей' },
      { id: '3', text: '3) Измельчение твёрдых веществ' },
      { id: '4', text: '4) Выпаривание растворов и выделение солей' },
      { id: '5', text: '5) Измерение температуры кипения' }
    ],
    explanation: 'Делительная воронка разделяет несмешивающиеся жидкости (2); ступка измельчает твёрдые вещества (3); холодильник Либиха конденсирует пары при перегонке (1); выпарительная чашка служит для выпаривания растворов (4).'
  },
  {
    num: 26, room: 'library', topic: 'Задача на массовую долю',
    reward: { id: 'eq-cylinder', icon: '🧪', name: 'Мерный цилиндр', kind: 'equip' },
    type: 'number',
    question: 'К 160 г 15%-го раствора хлорида натрия добавили 40 г воды. Вычислите массовую долю соли (в %) в полученном растворе (введите целое число):',
    answer: 12, tolerance: 0.05, unit: '%',
    explanation: 'm(NaCl) = 160 × 0,15 = 24 г. Масса нового раствора = 200 г. ω = 24 / 200 × 100% = 12%.'
  },
  {
    num: 27, room: 'library', topic: 'Термохимическая задача',
    reward: { id: 'reag-kno3', icon: '💥', name: 'Кристалл селитры KNO₃', kind: 'reagent' },
    type: 'number',
    question: 'По уравнению 2H₂(г) + O₂(г) = 2H₂O(ж) + 572 кДж вычислите количество теплоты (в кДж), которое выделится при сгорании 11,2 л (н.у.) водорода:',
    answer: 143, tolerance: 0.5, unit: 'кДж',
    explanation: 'n(H₂) = 11,2 / 22,4 = 0,5 моль. Q = 572 × (0,5 / 2) = 143 кДж.'
  },
  {
    num: 28, room: 'library', topic: 'Задача на примеси',
    reward: { id: 'scroll-molar', icon: '📜', name: 'Свиток молярных масс', kind: 'scroll' },
    type: 'number',
    question: 'Вычислите массу (в г) оксида кальция, полученного при полном разложении 250 г известняка (CaCO₃), содержащего 20% некарбонатных примесей:',
    answer: 112, tolerance: 0.5, unit: 'г',
    explanation: 'm(CaCO₃) = 250 × 0,8 = 200 г (2 моль) → n(CaO) = 2 моль → m(CaO) = 2 × 56 = 112 г.'
  },

  // ================= ТАЙНЫЙ СКРИПТОРИЙ — 2-Я ЧАСТЬ (№29–34) =================
  {
    num: 29, room: 'scriptorium', topic: 'ОВР (2-я часть — пошагово)',
    reward: { id: 'reag-gold', icon: '✨', name: 'Золотая пыль Au', kind: 'reagent', labOrder: 2 },
    type: 'steps',
    question: 'Перечень: KMnO₄, KBr, H₂SO₄, BaCl₂, Na₂CO₃, Cu(OH)₂. Проведите ОВР в кислой среде с обесцвечиванием фиолетового раствора и выделением бурой жидкости:',
    steps: [
      {
        prompt: 'Шаг 1 из 3: Выберите пару «Окислитель + Восстановитель»:',
        kind: 'choice',
        options: [
          { id: 'a', text: 'KMnO₄ + KBr' },
          { id: 'b', text: 'KBr + H₂SO₄' },
          { id: 'c', text: 'KMnO₄ + BaCl₂' },
          { id: 'd', text: 'Na₂CO₃ + KBr' }
        ],
        answer: 'a'
      },
      {
        prompt: 'Шаг 2 из 3: Какой электронный баланс соответствует этой реакции?',
        kind: 'choice',
        options: [
          { id: 'a', text: 'Mn⁺⁷ + 5e⁻ → Mn⁺² и 2Br⁻ − 2e⁻ → Br₂⁰' },
          { id: 'b', text: 'Mn⁺⁷ + 3e⁻ → Mn⁺⁴ и 2Br⁻ − 2e⁻ → Br₂⁰' },
          { id: 'c', text: 'Mn⁺⁷ + 1e⁻ → Mn⁺⁶ и 2Br⁻ − 2e⁻ → Br₂⁰' }
        ],
        answer: 'a'
      },
      {
        prompt: 'Шаг 3 из 3: Выберите уравнение с верными коэффициентами:',
        kind: 'choice',
        options: [
          { id: 'a', text: '2KMnO₄ + 10KBr + 8H₂SO₄ = 2MnSO₄ + 5Br₂ + 6K₂SO₄ + 8H₂O' },
          { id: 'b', text: '2KMnO₄ + 6KBr + 4H₂SO₄ = 2MnO₂ + 3Br₂ + 4K₂SO₄ + 4H₂O' },
          { id: 'c', text: 'KMnO₄ + 5KBr + 4H₂SO₄ = MnSO₄ + 2,5Br₂ + 3K₂SO₄ + 4H₂O' }
        ],
        answer: 'a'
      }
    ],
    explanation: '2KMnO₄ + 10KBr + 8H₂SO₄ = 2MnSO₄ + 5Br₂ + 6K₂SO₄ + 8H₂O.'
  },
  {
    num: 30, room: 'scriptorium', topic: 'РИО (2-я часть — пошагово)',
    reward: { id: 'reag-aqua', icon: '🧪', name: 'Царская водка (HNO₃ + 3HCl)', kind: 'reagent', labOrder: 1 },
    type: 'steps',
    question: 'Из того же перечня (KMnO₄, KBr, H₂SO₄, BaCl₂, Na₂CO₃, Cu(OH)₂) выберите два сильных электролита для РИО с образованием белого осадка, нерастворимого в кислотах:',
    steps: [
      {
        prompt: 'Шаг 1 из 2: Какие два сильных электролита вступают в реакцию?',
        kind: 'choice',
        options: [
          { id: 'a', text: 'BaCl₂ и H₂SO₄' },
          { id: 'b', text: 'BaCl₂ и Na₂CO₃' },
          { id: 'c', text: 'Cu(OH)₂ и H₂SO₄' }
        ],
        answer: 'a'
      },
      {
        prompt: 'Шаг 2 из 2: Выберите верное сокращённое ионное уравнение:',
        kind: 'choice',
        options: [
          { id: 'a', text: 'Ba²⁺ + SO₄²⁻ = BaSO₄↓' },
          { id: 'b', text: 'Ba²⁺ + 2Cl⁻ + 2H⁺ + SO₄²⁻ = BaSO₄↓ + 2HCl' },
          { id: 'c', text: 'H⁺ + Cl⁻ = HCl' }
        ],
        answer: 'a'
      }
    ],
    explanation: 'BaCl₂ + H₂SO₄ = BaSO₄↓ + 2HCl; сокращённое ионное: Ba²⁺ + SO₄²⁻ = BaSO₄↓.'
  },
  {
    num: 31, room: 'scriptorium', topic: '4 неорганические реакции (2-я часть)',
    reward: { id: 'reag-mercury', icon: '💧', name: 'Философская ртуть (эликсир)', kind: 'reagent', labOrder: 4 },
    type: 'steps',
    question: 'Соберите последовательно 4 уравнения реакций с железной окалиной:',
    steps: [
      {
        prompt: 'Реакция 1: Fe₃O₄ растворили в конц. HNO₃ при нагревании (выделился бурый газ):',
        kind: 'choice',
        options: [
          { id: 'a', text: 'Fe₃O₄ + 10HNO₃ = 3Fe(NO₃)₃ + NO₂↑ + 5H₂O' },
          { id: 'b', text: 'Fe₃O₄ + 8HNO₃ = Fe(NO₃)₂ + 2Fe(NO₃)₃ + 4H₂O' },
          { id: 'c', text: 'Fe₃O₄ + 6HNO₃ = 3Fe(NO₃)₂ + 3H₂O' }
        ],
        answer: 'a'
      },
      {
        prompt: 'Реакция 2: К раствору Fe(NO₃)₃ добавили раствор Na₂CO₃:',
        kind: 'choice',
        options: [
          { id: 'a', text: '2Fe(NO₃)₃ + 3Na₂CO₃ + 3H₂O = 2Fe(OH)₃↓ + 3CO₂↑ + 6NaNO₃' },
          { id: 'b', text: '2Fe(NO₃)₃ + 3Na₂CO₃ = Fe₂(CO₃)₃↓ + 6NaNO₃' },
          { id: 'c', text: '2Fe(NO₃)₃ + 3Na₂CO₃ = Fe₂O₃↓ + 3CO₂↑ + 6NaNO₃' },
          { id: 'd', text: 'Fe(NO₃)₃ + Na₂CO₃ + H₂O = Fe(OH)CO₃↓ + 2NaNO₃ + HNO₃' }
        ],
        answer: 'a'
      },
      {
        prompt: 'Реакция 3: Бурый осадок Fe(OH)₃ прокалили:',
        kind: 'choice',
        options: [
          { id: 'a', text: '2Fe(OH)₃ = Fe₂O₃ + 3H₂O' },
          { id: 'b', text: 'Fe(OH)₃ = FeO + H₂O + O₂' }
        ],
        answer: 'a'
      },
      {
        prompt: 'Реакция 4: Полученный Fe₂O₃ сплавили с Na₂CO₃:',
        kind: 'choice',
        options: [
          { id: 'a', text: 'Fe₂O₃ + Na₂CO₃ = 2NaFeO₂ + CO₂↑' },
          { id: 'b', text: 'Fe₂O₃ + 3Na₂CO₃ = 2FeCO₃ + 3Na₂O' }
        ],
        answer: 'a'
      }
    ],
    explanation: 'Все 4 уравнения классической цепочки железа собраны верно!'
  },
  {
    num: 32, room: 'scriptorium', topic: 'Органическая цепочка (2-я часть)',
    reward: { id: 'reag-amber', icon: '🟠', name: 'Кристалл янтарной кислоты', kind: 'reagent' },
    type: 'steps',
    question: 'Определите X₁–X₄ в цепочке: CaC₂ →(H₂O) X₁ →(Cакт., t) X₂ →(CH₃Cl, AlCl₃) X₃ →(KMnO₄, H₂SO₄, t) X₄ →(CH₃OH, H⁺) Метилбензоат:',
    steps: [
      {
        prompt: 'Шаг 1: CaC₂ + 2H₂O → X₁ + Ca(OH)₂. Что такое X₁?',
        kind: 'choice',
        options: [
          { id: 'a', text: 'CH≡CH (ацетилен)' },
          { id: 'b', text: 'CH₂=CH₂ (этилен)' },
          { id: 'c', text: 'CH₄ (метан)' }
        ],
        answer: 'a'
      },
      {
        prompt: 'Шаг 2: 3X₁ →(Cакт., t) X₂ (реакция Зелинского). Что такое X₂?',
        kind: 'choice',
        options: [
          { id: 'a', text: 'C₆H₆ (бензол)' },
          { id: 'b', text: 'C₆H₁₂ (циклогексан)' },
          { id: 'c', text: 'C₄H₆ (бутадиен)' }
        ],
        answer: 'a'
      },
      {
        prompt: 'Шаг 3: X₂ + CH₃Cl →(AlCl₃) X₃ + HCl. Что такое X₃?',
        kind: 'choice',
        options: [
          { id: 'a', text: 'C₆H₅–CH₃ (толуол)' },
          { id: 'b', text: 'C₆H₅–Cl (хлорбензол)' },
          { id: 'c', text: 'C₆H₅–CH=CH₂ (стирол)' }
        ],
        answer: 'a'
      },
      {
        prompt: 'Шаг 4: X₃ + KMnO₄ + H₂SO₄ →(t) X₄. Что такое X₄?',
        kind: 'choice',
        options: [
          { id: 'a', text: 'C₆H₅–COOH (бензойная кислота)' },
          { id: 'b', text: 'C₆H₅–OH (фенол)' },
          { id: 'c', text: 'C₆H₅–CHO (бензальдегид)' }
        ],
        answer: 'a'
      }
    ],
    explanation: 'Ацетилен → бензол → толуол → бензойная кислота → метилбензоат!'
  },
  {
    num: 33, room: 'scriptorium', topic: 'Формула органического вещества (2-я часть)',
    reward: { id: 'scroll-opus', icon: '📖', name: 'Манускрипт Великого Делания', kind: 'scroll' },
    type: 'steps',
    question: 'При сгорании 4,4 г вещества А образовалось 4,48 л (н.у.) CO₂ и 3,6 г H₂O. Вещество А реагирует с NaHCO₃ с выделением газа и имеет неразветвлённый скелет.',
    steps: [
      {
        prompt: 'Шаг 1 из 5: Найдите количество вещества углерода n(C) (в моль):',
        kind: 'number',
        answer: 0.2, tolerance: 0.01, unit: 'моль'
      },
      {
        prompt: 'Шаг 2 из 5: Найдите количество вещества водорода n(H) (в моль):',
        kind: 'number',
        answer: 0.4, tolerance: 0.01, unit: 'моль'
      },
      {
        prompt: 'Шаг 3 из 5: Найдите количество вещества кислорода n(O) (в моль):',
        kind: 'number',
        answer: 0.1, tolerance: 0.01, unit: 'моль'
      },
      {
        prompt: 'Шаг 4 из 5: Учитывая реакцию с NaHCO₃, какая это молекулярная формула?',
        kind: 'choice',
        options: [
          { id: 'a', text: 'C₄H₈O₂' },
          { id: 'b', text: 'C₂H₄O' },
          { id: 'c', text: 'C₃H₆O₂' },
          { id: 'd', text: 'C₆H₁₂O₃' }
        ],
        answer: 'a'
      },
      {
        prompt: 'Шаг 5 из 5: Выберите тривиальное название вещества А (неразветвлённый скелет):',
        kind: 'choice',
        options: [
          { id: 'a', text: 'Масляная кислота' },
          { id: 'b', text: 'Изомасляная кислота' },
          { id: 'c', text: 'Уксусная кислота' },
          { id: 'd', text: 'Валериановая кислота' }
        ],
        answer: 'a'
      }
    ],
    explanation: 'n(C)=0,2; n(H)=0,4; n(O)=0,1 → простейшая C₂H₄O → молекулярная C₄H₈O₂ (масляная кислота).'
  },
  {
    num: 34, room: 'scriptorium', topic: 'Комбинированная задача №34 (2-я часть)',
    reward: { id: 'key-lab', icon: '🗝️', name: 'Ключ от Главной Лаборатории', kind: 'key' },
    type: 'steps',
    question: 'К 100 г раствора BaCl₂ (ω = 20,8%) прилили 150 г раствора Na₂SO₄ (ω = 14,2%). Выпавший осадок отфильтровали. Решите задачу в 4 шага:',
    steps: [
      {
        prompt: 'Шаг 1 из 4: Найдите n(BaCl₂) в моль (M = 208 г/моль):',
        kind: 'number',
        answer: 0.1, tolerance: 0.005, unit: 'моль'
      },
      {
        prompt: 'Шаг 2 из 4: Найдите n(Na₂SO₄) в моль (M = 142 г/моль):',
        kind: 'number',
        answer: 0.15, tolerance: 0.005, unit: 'моль'
      },
      {
        prompt: 'Шаг 3 из 4: Найдите массу выпавшего осадка BaSO₄ в граммах (M = 233 г/моль):',
        kind: 'number',
        answer: 23.3, tolerance: 0.15, unit: 'г'
      },
      {
        prompt: 'Шаг 4 из 4: Вычислите массовую долю оставшегося Na₂SO₄ в фильтрате (в %, округлите до десятых):',
        kind: 'number',
        hint: 'Не забудь: выпавший осадок BaSO₄ не является частью конечного раствора — при расчёте массы фильтрата массу осадка нужно вычесть!',
        answer: 3.1, tolerance: 0.15, unit: '%'
      }
    ],
    explanation: 'n(BaCl₂)=0,1; n(Na₂SO₄)=0,15 (осталось 0,05 моль = 7,1 г). m(BaSO₄)=23,3 г. m(фильтрата)=226,7 г. ω=7,1/226,7×100%≈3,1%.'
  }
];
