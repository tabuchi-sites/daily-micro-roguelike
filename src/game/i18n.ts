import type { Relic, RelicId } from './types';

export type Locale = 'en' | 'pt' | 'es';

export const SUPPORTED_LOCALES: readonly { code: Locale; label: string; name: string }[] = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'pt', label: 'PT', name: 'Português' },
  { code: 'es', label: 'ES', name: 'Español' },
] as const;

const LOCALE_STORAGE_KEY = 'daily-micro-roguelike:locale';

export function detectInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'en' || saved === 'pt' || saved === 'es') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }

  const nav = (window.navigator.language || 'en').toLowerCase();
  if (nav.startsWith('pt')) return 'pt';
  if (nav.startsWith('es')) return 'es';
  return 'en';
}

export function saveLocale(locale: Locale): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage errors
  }
}

export interface RelicTranslation {
  name: string;
  description: string;
}

export interface Translations {
  appTitle: string;
  dailyBadge: (num: number, dateKey: string) => string;
  practiceBadge: string;
  practiceButton: string;
  muteLabel: string;
  unmuteLabel: string;
  helpLabel: string;
  waveLabel: (current: number, total: number, title: string) => string;
  ptsSuffix: string;
  turnsLabel: string;
  runScoreLabel: string;
  timeLabel: string;
  targetMetNextWave: string;
  chainCallout: string;
  legend: {
    fire: string;
    ice: string;
    lightning: string;
    neutral: string;
  };
  waves: Record<number, string>;
  relicTags: Record<Relic['tag'], string>;
  relics: Record<RelicId, RelicTranslation>;
  relicDraft: {
    waveCleared: (waveNumber: number) => string;
    fullClearBonus: string;
    title: string;
    scorePrefix: string;
    bestChainPrefix: string;
  };
  result: {
    officialDailyHeader: (num: number, dateKey: string) => string;
    practiceHeader: string;
    victoryTitle: string;
    defeatTitle: string;
    finalScore: string;
    bestCombo: string;
    time: string;
    streak: string;
    best: string;
    next: string;
    shareResult: string;
    copied: string;
    practiceMode: string;
    playOfficialDaily: string;
  };
  share: {
    dailyTitle: (num: number) => string;
    practiceTitle: string;
    cleared: string;
    defeated: string;
    score: string;
    maxCombo: string;
    time: string;
  };
  help: {
    title: string;
    closeLabel: string;
    introPrefix: string;
    introWaves: string;
    introMiddle: string;
    introTarget: string;
    introSuffix: string;
    fireTitle: string;
    fireDesc: string;
    iceTitle: string;
    iceDescPrefix: string;
    iceDescSuffix: string;
    lightningTitle: string;
    lightningDesc: string;
    neutralTitle: string;
    neutralDesc: string;
    chainTitle: string;
    chainDesc: string;
    dailyTitle: string;
    dailyDescPrefix: string;
    dailyPractice: string;
    dailyDescSuffix: string;
    gotIt: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    appTitle: 'DAILY MICRO-ROGUELIKE',
    dailyBadge: (num, dateKey) => `DAILY #${num} • ${dateKey}`,
    practiceBadge: 'PRACTICE MODE',
    practiceButton: 'Practice',
    muteLabel: 'Mute audio',
    unmuteLabel: 'Unmute audio',
    helpLabel: 'How to play',
    waveLabel: (cur, total, title) => `Wave ${cur}/${total} • ${title}`,
    ptsSuffix: 'pts',
    turnsLabel: 'Turns',
    runScoreLabel: 'Run Score:',
    timeLabel: 'Time:',
    targetMetNextWave: 'Target Met • Next Wave',
    chainCallout: 'CHAIN',
    legend: {
      fire: '3x3 Blast',
      ice: '2x Freeze',
      lightning: 'Full Row',
      neutral: '+Pts Core',
    },
    waves: {
      1: 'Perimeter Breach',
      2: 'Core Surge',
      3: 'Apex Protocol',
    },
    relicTags: {
      FIRE: 'FIRE',
      ICE: 'ICE',
      LIGHTNING: 'LIGHTNING',
      KINETIC: 'KINETIC',
      TACTICAL: 'TACTICAL',
    },
    relics: {
      pyroclast_core: {
        name: 'Pyroclast Core',
        description: 'Fire explosions expand by +1 radius (5x5 blast zone).',
      },
      overclock_trigger: {
        name: 'Overclock Trigger',
        description: 'Your direct click each turn deals 2x base damage.',
      },
      cross_circuit: {
        name: 'Cross-Circuit',
        description: 'Lightning strikes both the full row and full column.',
      },
      permafrost: {
        name: 'Permafrost Lens',
        description: 'Frozen tiles take 3x damage and Ice spreads to diagonals.',
      },
      kinetic_shatter: {
        name: 'Kinetic Shatter',
        description: 'Destroying a Neutral tile deals 1 damage to orthogonal neighbors.',
      },
      chain_amplifier: {
        name: 'Chain Amplifier',
        description: 'Every 3rd combo step grants +1 bonus damage to all chain hits.',
      },
      temporal_cell: {
        name: 'Temporal Cell',
        description: 'Gain +2 extra turns at the start of every remaining wave.',
      },
      score_multiplier: {
        name: 'Overdrive Ledger',
        description: 'Chain reactions with 4+ combo award +35% bonus score.',
      },
      thermal_shock: {
        name: 'Thermal Shock',
        description: 'Fire hits against Frozen tiles deal +2 bonus damage.',
      },
      static_discharge: {
        name: 'Static Discharge',
        description: 'Every click arcs to 2 random alive tiles for 1 damage.',
      },
      volatile_shards: {
        name: 'Volatile Shards',
        description: 'Destroyed tiles launch a 1-damage shard to 1 adjacent tile.',
      },
      superconductor: {
        name: 'Superconductor',
        description: 'Lightning arcs deal +1 bonus damage to every tile in line.',
      },
    },
    relicDraft: {
      waveCleared: (w) => `Wave ${w} Cleared`,
      fullClearBonus: 'Full Clear Bonus!',
      title: 'Select a Passive Relic',
      scorePrefix: 'Score:',
      bestChainPrefix: 'Best Chain:',
    },
    result: {
      officialDailyHeader: (num, dateKey) => `Official Daily #${num} • ${dateKey}`,
      practiceHeader: 'Random Practice Run',
      victoryTitle: 'Protocol Cleared',
      defeatTitle: 'System Overload',
      finalScore: 'Final Score',
      bestCombo: 'Best Combo',
      time: 'Time',
      streak: 'Streak:',
      best: 'Best',
      next: 'Next:',
      shareResult: 'Share Result',
      copied: 'Copied to Clipboard!',
      practiceMode: 'Random Practice Mode',
      playOfficialDaily: "Play Today's Official Daily",
    },
    share: {
      dailyTitle: (num) => `⚡ Daily Micro-Roguelike #${num}`,
      practiceTitle: '⚡ Daily Micro-Roguelike (Practice)',
      cleared: '🏆 CLEARED',
      defeated: '💀 DEFEATED',
      score: 'Score',
      maxCombo: 'Max Combo',
      time: 'Time',
    },
    help: {
      title: 'How to Play',
      closeLabel: 'Close help',
      introPrefix: 'Clear all ',
      introWaves: '3 waves',
      introMiddle: " by reaching each wave's ",
      introTarget: 'Target Score',
      introSuffix: ' or wiping the entire 6x6 board within your turn limit.',
      fireTitle: 'Fire:',
      fireDesc: 'Explodes in a 3x3 area.',
      iceTitle: 'Ice:',
      iceDescPrefix: 'Hits cross neighbors & freezes them (next hit deals ',
      iceDescSuffix: ' damage).',
      lightningTitle: 'Lightning:',
      lightningDesc: 'Strikes the entire row.',
      neutralTitle: 'Core (Neutral):',
      neutralDesc: 'Takes heavy direct damage and awards bonus points on destroy.',
      chainTitle: 'Chain Reactions:',
      chainDesc:
        'Any block reduced to 0 HP automatically triggers its elemental effect, building combo multipliers and cascading across the grid.',
      dailyTitle: 'Daily Seed:',
      dailyDescPrefix:
        'Everyone gets the exact same 3 waves and relic drafts each day. After finishing, share your spoiler-free grid or play unlimited ',
      dailyPractice: 'Random Practice',
      dailyDescSuffix: ' runs.',
      gotIt: 'Got It',
    },
  },

  pt: {
    appTitle: 'DAILY MICRO-ROGUELIKE',
    dailyBadge: (num, dateKey) => `DIÁRIO #${num} • ${dateKey}`,
    practiceBadge: 'MODO TREINO',
    practiceButton: 'Treino',
    muteLabel: 'Silenciar áudio',
    unmuteLabel: 'Ativar áudio',
    helpLabel: 'Como jogar',
    waveLabel: (cur, total, title) => `Onda ${cur}/${total} • ${title}`,
    ptsSuffix: 'pts',
    turnsLabel: 'Turnos',
    runScoreLabel: 'Pontuação:',
    timeLabel: 'Tempo:',
    targetMetNextWave: 'Meta Atingida • Próxima Onda',
    chainCallout: 'CADEIA',
    legend: {
      fire: 'Área 3x3',
      ice: 'Gelo 2x',
      lightning: 'Linha Toda',
      neutral: 'Núcleo +Pts',
    },
    waves: {
      1: 'Brecha no Perímetro',
      2: 'Surto do Núcleo',
      3: 'Protocolo Ápice',
    },
    relicTags: {
      FIRE: 'FOGO',
      ICE: 'GELO',
      LIGHTNING: 'RAIO',
      KINETIC: 'CINÉTICO',
      TACTICAL: 'TÁTICO',
    },
    relics: {
      pyroclast_core: {
        name: 'Núcleo Piroclástico',
        description: 'Explosões de fogo ganham +1 de alcance (área 5x5).',
      },
      overclock_trigger: {
        name: 'Gatilho Overclock',
        description: 'Seu clique direto a cada turno causa dano base dobrado.',
      },
      cross_circuit: {
        name: 'Circuito Cruzado',
        description: 'Raios atingem a linha inteira e também a coluna inteira.',
      },
      permafrost: {
        name: 'Lente Permafrost',
        description: 'Blocos congelados sofrem dano 3x e Gelo se espalha nas diagonais.',
      },
      kinetic_shatter: {
        name: 'Estilhaço Cinético',
        description: 'Destruir um bloco Neutro causa 1 de dano aos vizinhos ortogonais.',
      },
      chain_amplifier: {
        name: 'Amplificador de Cadeia',
        description: 'A cada 3 passos de combo, todos os acertos ganham +1 de dano.',
      },
      temporal_cell: {
        name: 'Célula Temporal',
        description: 'Ganhe +2 turnos extras no início de todas as ondas restantes.',
      },
      score_multiplier: {
        name: 'Registro Overdrive',
        description: 'Reações em cadeia com combo 4+ concedem +35% de pontuação.',
      },
      thermal_shock: {
        name: 'Choque Térmico',
        description: 'Acertos de Fogo em blocos congelados causam +2 de dano extra.',
      },
      static_discharge: {
        name: 'Descarga Estática',
        description: 'Cada clique dispara raios em 2 blocos aleatórios por 1 de dano.',
      },
      volatile_shards: {
        name: 'Fragmentos Voláteis',
        description: 'Blocos destruídos lançam 1 de dano em 1 bloco adjacente.',
      },
      superconductor: {
        name: 'Supercondutor',
        description: 'Raios causam +1 de dano adicional em todos os blocos da linha.',
      },
    },
    relicDraft: {
      waveCleared: (w) => `Onda ${w} Concluída`,
      fullClearBonus: 'Bônus de Tabuleiro Limpo!',
      title: 'Escolha uma Relíquia Passiva',
      scorePrefix: 'Pontos:',
      bestChainPrefix: 'Maior Cadeia:',
    },
    result: {
      officialDailyHeader: (num, dateKey) => `Diário Oficial #${num} • ${dateKey}`,
      practiceHeader: 'Partida de Treino Aleatório',
      victoryTitle: 'Protocolo Concluído',
      defeatTitle: 'Sobrecarga do Sistema',
      finalScore: 'Pontuação',
      bestCombo: 'Maior Combo',
      time: 'Tempo',
      streak: 'Sequência:',
      best: 'Recorde',
      next: 'Próximo:',
      shareResult: 'Compartilhar Resultado',
      copied: 'Copiado para a área de transferência!',
      practiceMode: 'Modo Treino Aleatório',
      playOfficialDaily: 'Jogar o Diário Oficial de Hoje',
    },
    share: {
      dailyTitle: (num) => `⚡ Daily Micro-Roguelike #${num}`,
      practiceTitle: '⚡ Daily Micro-Roguelike (Treino)',
      cleared: '🏆 VITÓRIA',
      defeated: '💀 DERROTA',
      score: 'Pontos',
      maxCombo: 'Maior Combo',
      time: 'Tempo',
    },
    help: {
      title: 'Como Jogar',
      closeLabel: 'Fechar ajuda',
      introPrefix: 'Complete todas as ',
      introWaves: '3 ondas',
      introMiddle: ' atingindo a ',
      introTarget: 'Meta de Pontuação',
      introSuffix: ' ou limpando todo o tabuleiro 6x6 dentro do limite de turnos.',
      fireTitle: 'Fogo:',
      fireDesc: 'Explode em uma área 3x3.',
      iceTitle: 'Gelo:',
      iceDescPrefix: 'Atinge vizinhos em cruz e congela (o próximo acerto causa dano ',
      iceDescSuffix: ').',
      lightningTitle: 'Raio:',
      lightningDesc: 'Atinge a linha inteira.',
      neutralTitle: 'Núcleo (Neutro):',
      neutralDesc: 'Sofre alto dano direto e concede pontos extras ao ser destruído.',
      chainTitle: 'Reações em Cadeia:',
      chainDesc:
        'Qualquer bloco reduzido a 0 de vida dispara automaticamente seu efeito elemental, multiplicando o combo pelo tabuleiro.',
      dailyTitle: 'Seed Diária:',
      dailyDescPrefix:
        'Todos enfrentam exatamente as mesmas 3 ondas e relíquias no dia. Ao terminar, compartilhe seu resultado sem spoilers ou jogue partidas ilimitadas no ',
      dailyPractice: 'Modo Treino Aleatório',
      dailyDescSuffix: '.',
      gotIt: 'Entendi',
    },
  },

  es: {
    appTitle: 'DAILY MICRO-ROGUELIKE',
    dailyBadge: (num, dateKey) => `DIARIO #${num} • ${dateKey}`,
    practiceBadge: 'MODO PRÁCTICA',
    practiceButton: 'Práctica',
    muteLabel: 'Silenciar audio',
    unmuteLabel: 'Activar audio',
    helpLabel: 'Cómo jugar',
    waveLabel: (cur, total, title) => `Oleada ${cur}/${total} • ${title}`,
    ptsSuffix: 'pts',
    turnsLabel: 'Turnos',
    runScoreLabel: 'Puntos:',
    timeLabel: 'Tiempo:',
    targetMetNextWave: 'Meta Alcanzada • Siguiente Oleada',
    chainCallout: 'CADENA',
    legend: {
      fire: 'Zona 3x3',
      ice: 'Hielo 2x',
      lightning: 'Fila Entera',
      neutral: 'Núcleo +Pts',
    },
    waves: {
      1: 'Brecha Perimetral',
      2: 'Pulso del Núcleo',
      3: 'Protocolo Ápice',
    },
    relicTags: {
      FIRE: 'FUEGO',
      ICE: 'HIELO',
      LIGHTNING: 'RAYO',
      KINETIC: 'CINÉTICO',
      TACTICAL: 'TÁCTICO',
    },
    relics: {
      pyroclast_core: {
        name: 'Núcleo Piroclástico',
        description: 'Las explosiones de fuego aumentan +1 de alcance (zona 5x5).',
      },
      overclock_trigger: {
        name: 'Gatillo Overclock',
        description: 'Tu clic directo cada turno inflige el doble de daño base.',
      },
      cross_circuit: {
        name: 'Circuito Cruzado',
        description: 'El rayo golpea tanto la fila completa como la columna completa.',
      },
      permafrost: {
        name: 'Lente Permafrost',
        description: 'Los bloques congelados reciben daño 3x y el Hielo alcanza diagonales.',
      },
      kinetic_shatter: {
        name: 'Estallido Cinético',
        description: 'Destruir un bloque Neutral inflige 1 de daño a vecinos ortogonales.',
      },
      chain_amplifier: {
        name: 'Amplificador de Cadena',
        description: 'Cada 3 pasos de combo, todos los impactos ganan +1 de daño.',
      },
      temporal_cell: {
        name: 'Célula Temporal',
        description: 'Obtén +2 turnos extra al inicio de cada oleada restante.',
      },
      score_multiplier: {
        name: 'Registro Overdrive',
        description: 'Las reacciones en cadena de combo 4+ otorgan +35% de puntuación.',
      },
      thermal_shock: {
        name: 'Choque Térmico',
        description: 'Los impactos de Fuego sobre bloques congelados infligen +2 de daño.',
      },
      static_discharge: {
        name: 'Descarga Estática',
        description: 'Cada clic lanza rayos a 2 bloques aleatorios por 1 de daño.',
      },
      volatile_shards: {
        name: 'Fragmentos Volátiles',
        description: 'Los bloques destruidos lanzan 1 de daño a 1 bloque adyacente.',
      },
      superconductor: {
        name: 'Superconductor',
        description: 'Los rayos infligen +1 de daño adicional a cada bloque en la línea.',
      },
    },
    relicDraft: {
      waveCleared: (w) => `Oleada ${w} Superada`,
      fullClearBonus: '¡Bono de Tablero Limpio!',
      title: 'Elige una Reliquia Pasiva',
      scorePrefix: 'Puntos:',
      bestChainPrefix: 'Mejor Cadena:',
    },
    result: {
      officialDailyHeader: (num, dateKey) => `Diario Oficial #${num} • ${dateKey}`,
      practiceHeader: 'Partida de Práctica Aleatoria',
      victoryTitle: 'Protocolo Completado',
      defeatTitle: 'Sobrecarga del Sistema',
      finalScore: 'Puntuación',
      bestCombo: 'Mejor Combo',
      time: 'Tiempo',
      streak: 'Racha:',
      best: 'Récord',
      next: 'Siguiente:',
      shareResult: 'Compartir Resultado',
      copied: '¡Copiado al portapapeles!',
      practiceMode: 'Modo Práctica Aleatoria',
      playOfficialDaily: 'Jugar el Diario Oficial de Hoy',
    },
    share: {
      dailyTitle: (num) => `⚡ Daily Micro-Roguelike #${num}`,
      practiceTitle: '⚡ Daily Micro-Roguelike (Práctica)',
      cleared: '🏆 VICTORIA',
      defeated: '💀 DERROTA',
      score: 'Puntos',
      maxCombo: 'Mejor Combo',
      time: 'Tiempo',
    },
    help: {
      title: 'Cómo Jugar',
      closeLabel: 'Cerrar ayuda',
      introPrefix: 'Supera las ',
      introWaves: '3 oleadas',
      introMiddle: ' alcanzando la ',
      introTarget: 'Meta de Puntuación',
      introSuffix: ' o limpiando todo el tablero 6x6 dentro del límite de turnos.',
      fireTitle: 'Fuego:',
      fireDesc: 'Explota en un área de 3x3.',
      iceTitle: 'Hielo:',
      iceDescPrefix: 'Golpea a vecinos en cruz y los congela (el próximo impacto inflige daño ',
      iceDescSuffix: ').',
      lightningTitle: 'Rayo:',
      lightningDesc: 'Golpea toda la fila.',
      neutralTitle: 'Núcleo (Neutral):',
      neutralDesc: 'Recibe daño directo extra y otorga puntos adicionales al destruirse.',
      chainTitle: 'Reacciones en Cadena:',
      chainDesc:
        'Cualquier bloque reducido a 0 de vida activa automáticamente su efecto elemental, acumulando multiplicadores de combo.',
      dailyTitle: 'Semilla Diaria:',
      dailyDescPrefix:
        'Todos reciben exactamente las mismas 3 oleadas y reliquias cada día. Al terminar, comparte tu resumen sin spoilers o juega partidas ilimitadas en ',
      dailyPractice: 'Modo Práctica',
      dailyDescSuffix: '.',
      gotIt: 'Entendido',
    },
  },
};
