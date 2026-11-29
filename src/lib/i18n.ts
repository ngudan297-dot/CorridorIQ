import type {
  CorridorPhaseStatus,
  SupportedLanguage,
  TransportMode,
} from '../types/corridor.ts';

export interface LanguageOption {
  code: SupportedLanguage;
  nativeLabel: string;
  englishName: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishName: 'English' },
  { code: 'es', nativeLabel: 'Español', englishName: 'Spanish' },
  { code: 'fr', nativeLabel: 'Français', englishName: 'French' },
  { code: 'pt', nativeLabel: 'Português', englishName: 'Portuguese' },
  { code: 'de', nativeLabel: 'Deutsch', englishName: 'German' },
  { code: 'it', nativeLabel: 'Italiano', englishName: 'Italian' },
  { code: 'ja', nativeLabel: '日本語', englishName: 'Japanese' },
  { code: 'zh', nativeLabel: '中文', englishName: 'Chinese' },
];

const LANG_STORAGE_KEY = 'corridor-atlas-lang';

export function isSupportedLanguage(val: string): val is SupportedLanguage {
  return SUPPORTED_LANGUAGES.some((l) => l.code === val);
}

export function getInitialLanguage(): SupportedLanguage {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved && isSupportedLanguage(saved)) return saved;
    const browserLang = (navigator.language || 'en').slice(0, 2).toLowerCase();
    if (isSupportedLanguage(browserLang)) return browserLang;
  } catch {
    // Ignore storage errors in non-browser contexts
  }
  return 'en';
}

export function saveLanguagePreference(lang: SupportedLanguage): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

export function getLanguageEnglishName(lang: SupportedLanguage): string {
  return (
    SUPPORTED_LANGUAGES.find((l) => l.code === lang)?.englishName ?? 'English'
  );
}

export interface UIMessages {
  topBar: {
    languageLabel: string;
    showDataPanel: string;
    hideDataPanel: string;
    exportGeoJSON: string;
  };
  rail: {
    title: string;
    expandPanel: string;
    collapsePanel: string;
    primaryLabel: string;
    primaryPlaceholder: string;
    refineToggle: string;
    citiesLabel: string;
    citiesPlaceholder: string;
    hubLabel: string;
    hubPlaceholder: string;
    keywordsLabel: string;
    keywordsPlaceholder: string;
    submitButton: string;
    searchingStage: string;
    validationError: string;
    trySampleLabel: string;
    savedCorridors: string;
    mapLayersTitle: string;
    layers: {
      existingRoutes: string;
      plannedProjects: string;
      stations: string;
      destinations: string;
      centralityHeatmap: string;
      reachRings: string;
    };
  };
  map: {
    targetHub: string;
    activeLines: string;
    legend: {
      existing: string;
      building: string;
      planned: string;
      station: string;
      attraction: string;
    };
    zoomIn: string;
    zoomOut: string;
    resetView: string;
    viewCitation: string;
    travelTimeLabel: string;
    centralityLabel: string;
    trafficLabel: string;
  };
  timeline: {
    phaseYear: string;
    play: string;
    pause: string;
    operational: string;
    construction: string;
    planned: string;
    reset: string;
    sliderAria: string;
  };
  drawer: {
    tabSummary: string;
    tabProjects: string;
    tabChat: string;
    closeDrawer: string;
    statActiveLines: string;
    statBestSavings: string;
    statTopAttraction: string;
    noSavingsYet: string;
    aiSummaryHeading: string;
    planningHeading: string;
    tourismHeading: string;
    travelTableHeading: string;
    colPair: string;
    colDist: string;
    colNow: string;
    colTarget: string;
    opensPrefix: string;
    visitorsHeading: string;
    sourceLink: string;
    citationsHeading: string;
    exportHeading: string;
    exportDescription: string;
    exportGeoJSON: string;
    exportJSON: string;
    copyGeoJSON: string;
    copiedGeoJSON: string;
    inspectSchema: string;
    hideSchema: string;
    exportedLabel: string;
    sourceAttachedLabel: string;
    activeDevsHeading: string;
    laterHidden: string;
    emptyProjects: string;
    jumpTo: string;
    sourceCitation: string;
    hubsHeading: string;
  };
  chat: {
    modeLabel: string;
    modeDeep: string;
    modeFast: string;
    introPrefix: string;
    introMiddle: string;
    inputPlaceholder: string;
    sendAria: string;
    thinkingDeep: string;
    thinkingFast: string;
    suggested1: (hub: string, year: number) => string;
    suggested2: string;
    suggested3: string;
  };
  statuses: Record<CorridorPhaseStatus, string>;
  modes: Record<TransportMode, string>;
}

const EN_MESSAGES: UIMessages = {
  topBar: {
    languageLabel: 'Language',
    showDataPanel: 'Show Panel',
    hideDataPanel: 'Hide Panel',
    exportGeoJSON: 'Export GeoJSON',
  },
  rail: {
    title: 'Explore Corridor',
    expandPanel: 'Show search and layers',
    collapsePanel: 'Hide search and layers',
    primaryLabel: 'City, route, or question',
    primaryPlaceholder: 'e.g. Kyoto to Nara rail & crowds',
    refineToggle: 'More options (hub & keywords)',
    citiesLabel: 'Cities or Corridor',
    citiesPlaceholder: 'e.g. Kyoto, Uji, Nara, Osaka',
    hubLabel: 'Central Destination',
    hubPlaceholder: 'e.g. Sintra Historic Centre',
    keywordsLabel: 'Focus Keywords',
    keywordsPlaceholder: 'e.g. rail expansion, congestion, visitors',
    submitButton: 'Explore Corridor',
    searchingStage: 'Mapping corridor...',
    validationError: 'Enter a city, route, or question to explore.',
    trySampleLabel: 'Try:',
    savedCorridors: 'Recent Searches',
    mapLayersTitle: 'Map Layers',
    layers: {
      existingRoutes: 'Existing Rail & Roads',
      plannedProjects: 'Planned Projects',
      stations: 'Stations & Hubs',
      destinations: 'Visitor Attractions',
      centralityHeatmap: 'Busy Traffic Hubs',
      reachRings: 'Travel Reach Rings',
    },
  },
  map: {
    targetHub: 'Hub',
    activeLines: 'Active Lines',
    legend: {
      existing: 'Existing',
      building: 'Building',
      planned: 'Planned',
      station: 'Station',
      attraction: 'Attraction',
    },
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    resetView: 'Reset map view',
    viewCitation: 'View source',
    travelTimeLabel: 'Travel time',
    centralityLabel: 'Centrality',
    trafficLabel: 'Traffic',
  },
  timeline: {
    phaseYear: 'Year',
    play: 'Play timeline',
    pause: 'Pause timeline',
    operational: 'Operational',
    construction: 'Building',
    planned: 'Planned',
    reset: 'Reset',
    sliderAria: 'Scrub project timeline year',
  },
  drawer: {
    tabSummary: 'Summary',
    tabProjects: 'Projects',
    tabChat: 'Ask AI',
    closeDrawer: 'Close panel',
    statActiveLines: 'Active Lines',
    statBestSavings: 'Time Saved',
    statTopAttraction: 'Peak Visitors',
    noSavingsYet: 'Baseline',
    aiSummaryHeading: 'Corridor Overview',
    planningHeading: 'Transit & Planning Notes',
    tourismHeading: 'Tourism Impact',
    travelTableHeading: 'Travel Time Comparison',
    colPair: 'Route',
    colDist: 'Dist',
    colNow: 'Base',
    colTarget: 'Year',
    opensPrefix: 'Opens',
    visitorsHeading: 'Visitor Numbers',
    sourceLink: 'Source',
    citationsHeading: 'Sources & Timestamps',
    exportHeading: 'Export Map Data',
    exportDescription:
      'Download visible routes, hubs, reach rings, source links, and timestamps for the active year.',
    exportGeoJSON: 'Export GeoJSON',
    exportJSON: 'Export JSON',
    copyGeoJSON: 'Copy GeoJSON',
    copiedGeoJSON: 'Copied!',
    inspectSchema: 'Preview GeoJSON',
    hideSchema: 'Hide Preview',
    exportedLabel: 'features exported',
    sourceAttachedLabel: 'Source:',
    activeDevsHeading: 'Projects Active in',
    laterHidden: 'later hidden',
    emptyProjects: 'No projects active yet for this year.',
    jumpTo: 'Jump to',
    sourceCitation: 'Source',
    hubsHeading: 'Hub Congestion Notes',
  },
  chat: {
    modeLabel: 'Reply Speed',
    modeDeep: 'Deep Analysis',
    modeFast: 'Fast Reply',
    introPrefix: 'Ask anything about',
    introMiddle: 'for year',
    inputPlaceholder: 'Ask about travel times, stations, or crowds...',
    sendAria: 'Send question',
    thinkingDeep: 'Thinking deeply...',
    thinkingFast: 'Replying quickly...',
    suggested1: (hub, year) => `What changes around ${hub} by ${year}?`,
    suggested2: 'Which station has the worst traffic congestion?',
    suggested3: 'Summarize visitor numbers and rail time savings.',
  },
  statuses: {
    operational: 'Operational',
    under_construction: 'Building',
    planned: 'Planned',
    upcoming: 'Upcoming',
  },
  modes: {
    rail: 'Rail',
    high_speed_rail: 'High-Speed Rail',
    metro: 'Metro',
    tram: 'Tram / Light Rail',
    highway: 'Highway',
    cable_car: 'Cable Car',
    ferry: 'Ferry',
  },
};

const TRANSLATIONS: Record<SupportedLanguage, UIMessages> = {
  en: EN_MESSAGES,
  es: {
    topBar: {
      languageLabel: 'Idioma',
      showDataPanel: 'Ver Datos',
      hideDataPanel: 'Ocultar Panel',
      exportGeoJSON: 'Exportar GeoJSON',
    },
    rail: {
      title: 'Explorar Corredor',
      expandPanel: 'Mostrar búsqueda y capas',
      collapsePanel: 'Ocultar búsqueda y capas',
      primaryLabel: 'Ciudad, ruta o pregunta',
      primaryPlaceholder: 'ej. tren Madrid a Toledo y turismo',
      refineToggle: 'Más opciones (destino y palabras clave)',
      citiesLabel: 'Ciudades o Corredor',
      citiesPlaceholder: 'ej. Kioto, Nara, Osaka',
      hubLabel: 'Destino Central',
      hubPlaceholder: 'ej. Centro Histórico',
      keywordsLabel: 'Palabras Clave',
      keywordsPlaceholder: 'ej. tren, congestión, visitantes',
      submitButton: 'Explorar Corredor',
      searchingStage: 'Mapeando corredor...',
      validationError: 'Escribe una ciudad, ruta o pregunta para explorar.',
      trySampleLabel: 'Probar:',
      savedCorridors: 'Búsquedas Recientes',
      mapLayersTitle: 'Capas del Mapa',
      layers: {
        existingRoutes: 'Vías y Carreteras',
        plannedProjects: 'Proyectos Futuros',
        stations: 'Estaciones y Hubs',
        destinations: 'Atracciones Turísticas',
        centralityHeatmap: 'Zonas de Congestión',
        reachRings: 'Anillos de Alcance',
      },
    },
    map: {
      targetHub: 'Centro',
      activeLines: 'Líneas Activas',
      legend: {
        existing: 'Existente',
        building: 'En Obra',
        planned: 'Planeado',
        station: 'Estación',
        attraction: 'Atracción',
      },
      zoomIn: 'Acercar',
      zoomOut: 'Alejar',
      resetView: 'Centrar mapa',
      viewCitation: 'Ver fuente',
      travelTimeLabel: 'Tiempo de viaje',
      centralityLabel: 'Centralidad',
      trafficLabel: 'Tráfico',
    },
    timeline: {
      phaseYear: 'Año',
      play: 'Reproducir línea de tiempo',
      pause: 'Pausar línea de tiempo',
      operational: 'Operativo',
      construction: 'En Obra',
      planned: 'Planeado',
      reset: 'Reiniciar',
      sliderAria: 'Ajustar año del proyecto',
    },
    drawer: {
      tabSummary: 'Resumen',
      tabProjects: 'Proyectos',
      tabChat: 'Preguntar IA',
      closeDrawer: 'Cerrar panel',
      statActiveLines: 'Líneas Activas',
      statBestSavings: 'Ahorro Máx.',
      statTopAttraction: 'Visitantes Pico',
      noSavingsYet: 'Base',
      aiSummaryHeading: 'Resumen del Corredor',
      planningHeading: 'Planificación y Transporte',
      tourismHeading: 'Impacto Turístico',
      travelTableHeading: 'Comparación de Tiempos',
      colPair: 'Ruta',
      colDist: 'Dist',
      colNow: 'Base',
      colTarget: 'Año',
      opensPrefix: 'Abre',
      visitorsHeading: 'Cifras de Visitantes',
      sourceLink: 'Fuente',
      citationsHeading: 'Fuentes y Fechas',
      exportHeading: 'Exportar Datos del Mapa',
      exportDescription:
        'Descarga rutas visibles, nodos, anillos, enlaces de fuentes y marcas de tiempo.',
      exportGeoJSON: 'Exportar GeoJSON',
      exportJSON: 'Exportar JSON',
      copyGeoJSON: 'Copiar GeoJSON',
      copiedGeoJSON: '¡Copiado!',
      inspectSchema: 'Ver GeoJSON',
      hideSchema: 'Ocultar Vista',
      exportedLabel: 'elementos exportados',
      sourceAttachedLabel: 'Fuente:',
      activeDevsHeading: 'Proyectos Activos en',
      laterHidden: 'posteriores ocultos',
      emptyProjects: 'No hay proyectos activos en este año.',
      jumpTo: 'Ir a',
      sourceCitation: 'Fuente',
      hubsHeading: 'Congestión en Estaciones',
    },
    chat: {
      modeLabel: 'Modo',
      modeDeep: 'Análisis Profundo',
      modeFast: 'Respuesta Rápida',
      introPrefix: 'Pregunta sobre',
      introMiddle: 'para el año',
      inputPlaceholder: 'Pregunta sobre tiempos, estaciones o turistas...',
      sendAria: 'Enviar pregunta',
      thinkingDeep: 'Analizando en detalle...',
      thinkingFast: 'Respondiendo rápido...',
      suggested1: (hub, year) => `¿Qué cambia cerca de ${hub} para ${year}?`,
      suggested2: '¿Qué estación tiene mayor congestión de tráfico?',
      suggested3: 'Resume las cifras de visitantes y ahorro de tiempo en tren.',
    },
    statuses: {
      operational: 'Operativo',
      under_construction: 'En Obra',
      planned: 'Planeado',
      upcoming: 'Futuro',
    },
    modes: {
      rail: 'Tren',
      high_speed_rail: 'Alta Velocidad',
      metro: 'Metro',
      tram: 'Tranvía',
      highway: 'Autopista',
      cable_car: 'Teleférico',
      ferry: 'Ferry',
    },
  },
  fr: {
    topBar: {
      languageLabel: 'Langue',
      showDataPanel: 'Afficher Données',
      hideDataPanel: 'Masquer Panneau',
      exportGeoJSON: 'Exporter GeoJSON',
    },
    rail: {
      title: 'Explorer le Corridor',
      expandPanel: 'Afficher recherche et couches',
      collapsePanel: 'Masquer recherche et couches',
      primaryLabel: 'Ville, itinéraire ou question',
      primaryPlaceholder: 'ex. train Lyon à Annecy et tourisme',
      refineToggle: 'Plus d’options (pôle et mots-clés)',
      citiesLabel: 'Villes ou Corridor',
      citiesPlaceholder: 'ex. Kyoto, Nara, Osaka',
      hubLabel: 'Destination Centrale',
      hubPlaceholder: 'ex. Centre Historique',
      keywordsLabel: 'Mots-Clés',
      keywordsPlaceholder: 'ex. rail, congestion, visiteurs',
      submitButton: 'Explorer',
      searchingStage: 'Cartographie en cours...',
      validationError: 'Saisissez une ville, un trajet ou une question.',
      trySampleLabel: 'Essayer :',
      savedCorridors: 'Recherches Récentes',
      mapLayersTitle: 'Couches de Carte',
      layers: {
        existingRoutes: 'Rails & Routes Existants',
        plannedProjects: 'Projets Prévus',
        stations: 'Gares & Pôles',
        destinations: 'Sites Touristiques',
        centralityHeatmap: 'Points de Congestion',
        reachRings: 'Zones d’Accessibilité',
      },
    },
    map: {
      targetHub: 'Pôle',
      activeLines: 'Lignes Actives',
      legend: {
        existing: 'Existant',
        building: 'Travaux',
        planned: 'Prévu',
        station: 'Gare',
        attraction: 'Site',
      },
      zoomIn: 'Zoomer',
      zoomOut: 'Dézoomer',
      resetView: 'Recentrer la carte',
      viewCitation: 'Voir source',
      travelTimeLabel: 'Temps de trajet',
      centralityLabel: 'Centralité',
      trafficLabel: 'Trafic',
    },
    timeline: {
      phaseYear: 'Année',
      play: 'Lire la chronologie',
      pause: 'Mettre en pause',
      operational: 'En Service',
      construction: 'Travaux',
      planned: 'Prévu',
      reset: 'Réinitialiser',
      sliderAria: 'Choisir l’année du projet',
    },
    drawer: {
      tabSummary: 'Synthèse',
      tabProjects: 'Projets',
      tabChat: 'IA',
      closeDrawer: 'Fermer le panneau',
      statActiveLines: 'Lignes Actives',
      statBestSavings: 'Gain Temps',
      statTopAttraction: 'Visiteurs Max',
      noSavingsYet: 'Actuel',
      aiSummaryHeading: 'Vue d’Ensemble',
      planningHeading: 'Urbanisme & Mobilité',
      tourismHeading: 'Évolution Touristique',
      travelTableHeading: 'Temps de Trajet',
      colPair: 'Liaison',
      colDist: 'Dist',
      colNow: 'Base',
      colTarget: 'Année',
      opensPrefix: 'Ouverture',
      visitorsHeading: 'Fréquentation Touristique',
      sourceLink: 'Source',
      citationsHeading: 'Sources & Horodatage',
      exportHeading: 'Exporter les Données',
      exportDescription:
        'Téléchargez entités visibles, tracés, sources et horodatages pour l’année sélectionnée.',
      exportGeoJSON: 'Exporter GeoJSON',
      exportJSON: 'Exporter JSON',
      copyGeoJSON: 'Copier GeoJSON',
      copiedGeoJSON: 'Copié !',
      inspectSchema: 'Aperçu GeoJSON',
      hideSchema: 'Masquer Aperçu',
      exportedLabel: 'entités exportées',
      sourceAttachedLabel: 'Source :',
      activeDevsHeading: 'Projets Actifs en',
      laterHidden: 'ultérieurs masqués',
      emptyProjects: 'Aucun projet actif pour cette année.',
      jumpTo: 'Aller à',
      sourceCitation: 'Source',
      hubsHeading: 'Congestion des Gares',
    },
    chat: {
      modeLabel: 'Mode',
      modeDeep: 'Analyse Approfondie',
      modeFast: 'Réponse Rapide',
      introPrefix: 'Posez une question sur',
      introMiddle: 'pour',
      inputPlaceholder: 'Question sur trajets, gares ou visiteurs...',
      sendAria: 'Envoyer la question',
      thinkingDeep: 'Analyse approfondie...',
      thinkingFast: 'Réponse rapide...',
      suggested1: (hub, year) => `Qu’est-ce qui change vers ${hub} en ${year} ?`,
      suggested2: 'Quelle gare subit le plus de congestion ?',
      suggested3: 'Résume les visiteurs et les gains de temps en train.',
    },
    statuses: {
      operational: 'En Service',
      under_construction: 'En Travaux',
      planned: 'Prévu',
      upcoming: 'À venir',
    },
    modes: {
      rail: 'Train',
      high_speed_rail: 'TGV',
      metro: 'Métro',
      tram: 'Tramway',
      highway: 'Autoroute',
      cable_car: 'Téléphérique',
      ferry: 'Ferry',
    },
  },
  pt: {
    topBar: {
      languageLabel: 'Idioma',
      showDataPanel: 'Ver Dados',
      hideDataPanel: 'Ocultar Painel',
      exportGeoJSON: 'Exportar GeoJSON',
    },
    rail: {
      title: 'Explorar Corredor',
      expandPanel: 'Mostrar pesquisa e camadas',
      collapsePanel: 'Ocultar pesquisa e camadas',
      primaryLabel: 'Cidade, rota ou pergunta',
      primaryPlaceholder: 'ex. comboio Lisboa a Sintra e turismo',
      refineToggle: 'Mais opções (destino e palavras-chave)',
      citiesLabel: 'Cidades ou Corredor',
      citiesPlaceholder: 'ex. Lisboa, Sintra, Cascais',
      hubLabel: 'Destino Central',
      hubPlaceholder: 'ex. Centro Histórico de Sintra',
      keywordsLabel: 'Palavras-Chave',
      keywordsPlaceholder: 'ex. ferrovia, trânsito, visitantes',
      submitButton: 'Explorar Corredor',
      searchingStage: 'Mapeando corredor...',
      validationError: 'Insira uma cidade, rota ou pergunta para explorar.',
      trySampleLabel: 'Testar:',
      savedCorridors: 'Pesquisas Recentes',
      mapLayersTitle: 'Camadas do Mapa',
      layers: {
        existingRoutes: 'Ferrovias e Estradas',
        plannedProjects: 'Projetos Planeados',
        stations: 'Estações e Terminais',
        destinations: 'Atrações Turísticas',
        centralityHeatmap: 'Zonas de Tráfego',
        reachRings: 'Áreas de Alcance',
      },
    },
    map: {
      targetHub: 'Centro',
      activeLines: 'Linhas Ativas',
      legend: {
        existing: 'Existente',
        building: 'Em Obra',
        planned: 'Planeado',
        station: 'Estação',
        attraction: 'Atração',
      },
      zoomIn: 'Aproximar',
      zoomOut: 'Afastar',
      resetView: 'Recentrar mapa',
      viewCitation: 'Ver fonte',
      travelTimeLabel: 'Tempo de viagem',
      centralityLabel: 'Centralidade',
      trafficLabel: 'Tráfego',
    },
    timeline: {
      phaseYear: 'Ano',
      play: 'Reproduzir linha temporal',
      pause: 'Pausar linha temporal',
      operational: 'Operacional',
      construction: 'Em Obra',
      planned: 'Planeado',
      reset: 'Repor',
      sliderAria: 'Selecionar ano do projeto',
    },
    drawer: {
      tabSummary: 'Resumo',
      tabProjects: 'Projetos',
      tabChat: 'Perguntar IA',
      closeDrawer: 'Fechar painel',
      statActiveLines: 'Linhas Ativas',
      statBestSavings: 'Tempo Poupança',
      statTopAttraction: 'Visitas Pico',
      noSavingsYet: 'Base',
      aiSummaryHeading: 'Síntese do Corredor',
      planningHeading: 'Planeamento Urbano',
      tourismHeading: 'Impacto Turístico',
      travelTableHeading: 'Comparação de Tempos',
      colPair: 'Ligação',
      colDist: 'Dist',
      colNow: 'Base',
      colTarget: 'Ano',
      opensPrefix: 'Abre',
      visitorsHeading: 'Números de Visitantes',
      sourceLink: 'Fonte',
      citationsHeading: 'Fontes e Registos',
      exportHeading: 'Exportar Dados do Mapa',
      exportDescription:
        'Transfira rotas visíveis, estações, fontes e datas de extração para o ano ativo.',
      exportGeoJSON: 'Exportar GeoJSON',
      exportJSON: 'Exportar JSON',
      copyGeoJSON: 'Copiar GeoJSON',
      copiedGeoJSON: 'Copiado!',
      inspectSchema: 'Ver GeoJSON',
      hideSchema: 'Ocultar Prévia',
      exportedLabel: 'elementos exportados',
      sourceAttachedLabel: 'Fonte:',
      activeDevsHeading: 'Projetos Ativos em',
      laterHidden: 'futuros ocultos',
      emptyProjects: 'Sem projetos ativos neste ano.',
      jumpTo: 'Ir para',
      sourceCitation: 'Fonte',
      hubsHeading: 'Congestionamento nos Nós',
    },
    chat: {
      modeLabel: 'Modo',
      modeDeep: 'Análise Profunda',
      modeFast: 'Resposta Rápida',
      introPrefix: 'Pergunte sobre',
      introMiddle: 'para',
      inputPlaceholder: 'Pergunte sobre tempos, estações ou turismo...',
      sendAria: 'Enviar pergunta',
      thinkingDeep: 'A analisar em detalhe...',
      thinkingFast: 'A responder rápido...',
      suggested1: (hub, year) => `O que muda em ${hub} até ${year}?`,
      suggested2: 'Qual estação tem maior congestionamento?',
      suggested3: 'Resuma os visitantes e poupanças de tempo ferroviário.',
    },
    statuses: {
      operational: 'Operacional',
      under_construction: 'Em Obra',
      planned: 'Planeado',
      upcoming: 'Futuro',
    },
    modes: {
      rail: 'Comboio',
      high_speed_rail: 'Alta Velocidade',
      metro: 'Metro',
      tram: 'Elétrico',
      highway: 'Autoestrada',
      cable_car: 'Teleférico',
      ferry: 'Ferry',
    },
  },
  de: {
    topBar: {
      languageLabel: 'Sprache',
      showDataPanel: 'Daten Zeigen',
      hideDataPanel: 'Panel Ausblenden',
      exportGeoJSON: 'GeoJSON Export',
    },
    rail: {
      title: 'Korridor Erkunden',
      expandPanel: 'Suche und Ebenen öffnen',
      collapsePanel: 'Suche und Ebenen schließen',
      primaryLabel: 'Stadt, Route oder Frage',
      primaryPlaceholder: 'z.B. Bahn Visp nach Zermatt & Tourismus',
      refineToggle: 'Mehr Optionen (Ziel & Stichworte)',
      citiesLabel: 'Städte oder Korridor',
      citiesPlaceholder: 'z.B. Visp, Täsch, Zermatt',
      hubLabel: 'Hauptziel',
      hubPlaceholder: 'z.B. Zermatt Bahnhof',
      keywordsLabel: 'Stichworte',
      keywordsPlaceholder: 'z.B. Bahn, Stau, Besucherzahlen',
      submitButton: 'Korridor Erkunden',
      searchingStage: 'Kartiere Korridor...',
      validationError: 'Bitte Stadt, Route oder Frage eingeben.',
      trySampleLabel: 'Beispiel:',
      savedCorridors: 'Letzte Suchen',
      mapLayersTitle: 'Kartenebenen',
      layers: {
        existingRoutes: 'Bestehende Bahn & Straßen',
        plannedProjects: 'Geplante Projekte',
        stations: 'Bahnhöfe & Knoten',
        destinations: 'Sehenswürdigkeiten',
        centralityHeatmap: 'Verkehrsbelastung',
        reachRings: 'Erreichbarkeitsringe',
      },
    },
    map: {
      targetHub: 'Ziel',
      activeLines: 'Aktive Linien',
      legend: {
        existing: 'Bestand',
        building: 'Im Bau',
        planned: 'Geplant',
        station: 'Bahnhof',
        attraction: 'Ziel',
      },
      zoomIn: 'Vergrößern',
      zoomOut: 'Verkleinern',
      resetView: 'Karte zentrieren',
      viewCitation: 'Quelle öffnen',
      travelTimeLabel: 'Fahrzeit',
      centralityLabel: 'Zentralität',
      trafficLabel: 'Verkehr',
    },
    timeline: {
      phaseYear: 'Jahr',
      play: 'Zeitleiste abspielen',
      pause: 'Zeitleiste pausieren',
      operational: 'In Betrieb',
      construction: 'Im Bau',
      planned: 'Geplant',
      reset: 'Zurücksetzen',
      sliderAria: 'Projektjahr wählen',
    },
    drawer: {
      tabSummary: 'Überblick',
      tabProjects: 'Projekte',
      tabChat: 'KI-Fragen',
      closeDrawer: 'Panel schließen',
      statActiveLines: 'Aktive Linien',
      statBestSavings: 'Zeitersparnis',
      statTopAttraction: 'Spitzenbesuche',
      noSavingsYet: 'Basis',
      aiSummaryHeading: 'Korridor-Synthese',
      planningHeading: 'Verkehrsplanung',
      tourismHeading: 'Tourismusentwicklung',
      travelTableHeading: 'Fahrzeitvergleich',
      colPair: 'Strecke',
      colDist: 'Dist',
      colNow: 'Basis',
      colTarget: 'Jahr',
      opensPrefix: 'Start',
      visitorsHeading: 'Besucherzahlen',
      sourceLink: 'Quelle',
      citationsHeading: 'Quellen & Zeitstempel',
      exportHeading: 'Kartendaten Exportieren',
      exportDescription:
        'Exportiert sichtbare Linien, Knoten, Quellen-URLs und Zeitstempel für das gewählte Jahr.',
      exportGeoJSON: 'GeoJSON Export',
      exportJSON: 'JSON Export',
      copyGeoJSON: 'GeoJSON Kopieren',
      copiedGeoJSON: 'Kopiert!',
      inspectSchema: 'GeoJSON Vorschau',
      hideSchema: 'Vorschau Ausblenden',
      exportedLabel: 'Features exportiert',
      sourceAttachedLabel: 'Quelle:',
      activeDevsHeading: 'Aktive Projekte',
      laterHidden: 'spätere ausgeblendet',
      emptyProjects: 'Keine aktiven Projekte in diesem Jahr.',
      jumpTo: 'Springen zu',
      sourceCitation: 'Quelle',
      hubsHeading: 'Knotenpunkt-Auslastung',
    },
    chat: {
      modeLabel: 'Modus',
      modeDeep: 'Tiefenanalyse',
      modeFast: 'Schnell',
      introPrefix: 'Fragen Sie zu',
      introMiddle: 'für',
      inputPlaceholder: 'Fragen zu Fahrzeiten, Bahnhöfen oder Besuchern...',
      sendAria: 'Nachricht senden',
      thinkingDeep: 'Analysiere detailliert...',
      thinkingFast: 'Antworte schnell...',
      suggested1: (hub, year) => `Was ändert sich rund um ${hub} bis ${year}?`,
      suggested2: 'Welcher Bahnhof hat die höchste Verkehrsbelastung?',
      suggested3: 'Besucherzahlen und Fahrzeitgewinne zusammenfassen.',
    },
    statuses: {
      operational: 'In Betrieb',
      under_construction: 'Im Bau',
      planned: 'Geplant',
      upcoming: 'Später',
    },
    modes: {
      rail: 'Bahn',
      high_speed_rail: 'Hochgeschwindigkeit',
      metro: 'U-Bahn',
      tram: 'Straßenbahn',
      highway: 'Autobahn',
      cable_car: 'Seilbahn',
      ferry: 'Fähre',
    },
  },
  it: {
    topBar: {
      languageLabel: 'Lingua',
      showDataPanel: 'Mostra Dati',
      hideDataPanel: 'Nascondi Dati',
      exportGeoJSON: 'Esporta GeoJSON',
    },
    rail: {
      title: 'Esplora Corridoio',
      expandPanel: 'Mostra ricerca e livelli',
      collapsePanel: 'Nascondi ricerca e livelli',
      primaryLabel: 'Città, tratta o domanda',
      primaryPlaceholder: 'es. treno Firenze Siena e turismo',
      refineToggle: 'Altre opzioni (hub e parole chiave)',
      citiesLabel: 'Città o Corridoio',
      citiesPlaceholder: 'es. Firenze, Empoli, Siena',
      hubLabel: 'Destinazione Centrale',
      hubPlaceholder: 'es. Piazza del Campo',
      keywordsLabel: 'Parole Chiave',
      keywordsPlaceholder: 'es. ferrovia, traffico, visitatori',
      submitButton: 'Esplora Corridoio',
      searchingStage: 'Mappatura in corso...',
      validationError: 'Inserisci una città, tratta o domanda.',
      trySampleLabel: 'Prova:',
      savedCorridors: 'Ricerche Recenti',
      mapLayersTitle: 'Livelli Mappa',
      layers: {
        existingRoutes: 'Ferrovie e Strade',
        plannedProjects: 'Progetti Futuri',
        stations: 'Stazioni e Hub',
        destinations: 'Attrazioni Turistiche',
        centralityHeatmap: 'Punti di Traffico',
        reachRings: 'Aree di Raggiungibilità',
      },
    },
    map: {
      targetHub: 'Hub',
      activeLines: 'Linee Attive',
      legend: {
        existing: 'Esistente',
        building: 'In Corso',
        planned: 'Previsto',
        station: 'Stazione',
        attraction: 'Attrazione',
      },
      zoomIn: 'Ingrandisci',
      zoomOut: 'Riduci',
      resetView: 'Centra mappa',
      viewCitation: 'Vedi fonte',
      travelTimeLabel: 'Tempo di viaggio',
      centralityLabel: 'Centralità',
      trafficLabel: 'Traffico',
    },
    timeline: {
      phaseYear: 'Anno',
      play: 'Avvia sequenza',
      pause: 'Pausa',
      operational: 'Attivo',
      construction: 'Cantieri',
      planned: 'Previsto',
      reset: 'Ripristina',
      sliderAria: 'Seleziona anno del progetto',
    },
    drawer: {
      tabSummary: 'Riepilogo',
      tabProjects: 'Progetti',
      tabChat: 'Chiedi IA',
      closeDrawer: 'Chiudi pannello',
      statActiveLines: 'Linee Attive',
      statBestSavings: 'Risparmio Max',
      statTopAttraction: 'Picco Visite',
      noSavingsYet: 'Base',
      aiSummaryHeading: 'Sintesi del Corridoio',
      planningHeading: 'Pianificazione Urbana',
      tourismHeading: 'Impatto Turistico',
      travelTableHeading: 'Confronto Tempi di Viaggio',
      colPair: 'Tratta',
      colDist: 'Dist',
      colNow: 'Base',
      colTarget: 'Anno',
      opensPrefix: 'Apertura',
      visitorsHeading: 'Dati Visitatori',
      sourceLink: 'Fonte',
      citationsHeading: 'Fonti e Timestamp',
      exportHeading: 'Esporta Dati Mappa',
      exportDescription:
        'Scarica tracciati visibili, nodi, link alle fonti e timestamp per l’anno selezionato.',
      exportGeoJSON: 'Esporta GeoJSON',
      exportJSON: 'Esporta JSON',
      copyGeoJSON: 'Copia GeoJSON',
      copiedGeoJSON: 'Copiato!',
      inspectSchema: 'Anteprima GeoJSON',
      hideSchema: 'Nascondi Anteprima',
      exportedLabel: 'elementi esportati',
      sourceAttachedLabel: 'Fonte:',
      activeDevsHeading: 'Progetti Attivi nel',
      laterHidden: 'futuri nascosti',
      emptyProjects: 'Nessun progetto attivo in questo anno.',
      jumpTo: 'Vai al',
      sourceCitation: 'Fonte',
      hubsHeading: 'Congestione Stazioni',
    },
    chat: {
      modeLabel: 'Modalità',
      modeDeep: 'Analisi Approfondita',
      modeFast: 'Risposta Rapida',
      introPrefix: 'Fai domande su',
      introMiddle: 'per l’anno',
      inputPlaceholder: 'Chiedi su tempi di viaggio, stazioni o turisti...',
      sendAria: 'Invia domanda',
      thinkingDeep: 'Analisi approfondita...',
      thinkingFast: 'Risposta rapida...',
      suggested1: (hub, year) => `Cosa cambia verso ${hub} entro il ${year}?`,
      suggested2: 'Quale stazione ha la congestione più alta?',
      suggested3: 'Riassumi i visitatori e i risparmi di tempo su ferrovia.',
    },
    statuses: {
      operational: 'Attivo',
      under_construction: 'In Costruzione',
      planned: 'Previsto',
      upcoming: 'Futuro',
    },
    modes: {
      rail: 'Ferrovia',
      high_speed_rail: 'Alta Velocità',
      metro: 'Metro',
      tram: 'Tram',
      highway: 'Autostrada',
      cable_car: 'Funivia',
      ferry: 'Traghetto',
    },
  },
  ja: {
    topBar: {
      languageLabel: '言語',
      showDataPanel: 'データ表示',
      hideDataPanel: 'パネルを閉じる',
      exportGeoJSON: 'GeoJSON出力',
    },
    rail: {
      title: 'コリドー検索',
      expandPanel: '検索とレイヤーを開く',
      collapsePanel: '検索とレイヤーを閉じる',
      primaryLabel: '都市・路線・調べたい内容',
      primaryPlaceholder: '例：京都 奈良 鉄道と観光客数',
      refineToggle: '詳細条件（拠点・キーワード）',
      citiesLabel: '対象都市・エリア',
      citiesPlaceholder: '例：京都, 宇治, 奈良, 大阪',
      hubLabel: '中心拠点・目的地',
      hubPlaceholder: '例：奈良公園',
      keywordsLabel: 'キーワード',
      keywordsPlaceholder: '例：鉄道延伸, 混雑, 観光客数',
      submitButton: '地図とデータを調査',
      searchingStage: '空間データを取得中...',
      validationError: '都市名、路線、または質問を入力してください。',
      trySampleLabel: '例:',
      savedCorridors: '最近の検索',
      mapLayersTitle: '地図レイヤー',
      layers: {
        existingRoutes: '既存の鉄道・道路',
        plannedProjects: '計画・建設中の路線',
        stations: '駅・乗換拠点',
        destinations: '観光スポット',
        centralityHeatmap: '混雑・集中エリア',
        reachRings: '到達圏リング',
      },
    },
    map: {
      targetHub: '拠点',
      activeLines: '稼働・計画路線',
      legend: {
        existing: '既存',
        building: '建設中',
        planned: '計画',
        station: '駅',
        attraction: '観光地',
      },
      zoomIn: '拡大',
      zoomOut: '縮小',
      resetView: '全体表示に戻す',
      viewCitation: '出典を開く',
      travelTimeLabel: '所要時間',
      centralityLabel: '中心性',
      trafficLabel: '混雑度',
    },
    timeline: {
      phaseYear: '年次',
      play: '年次再生',
      pause: '一時停止',
      operational: '開業済',
      construction: '建設中',
      planned: '計画中',
      reset: '基準年へ',
      sliderAria: 'プロジェクト年次スライダー',
    },
    drawer: {
      tabSummary: '概要',
      tabProjects: '事業',
      tabChat: 'AI質問',
      closeDrawer: 'パネルを閉じる',
      statActiveLines: '対象路線',
      statBestSavings: '短縮時間',
      statTopAttraction: '最大来場数',
      noSavingsYet: '現状',
      aiSummaryHeading: 'コリドー要約',
      planningHeading: '都市交通・計画のポイント',
      tourismHeading: '観光・人流の変化',
      travelTableHeading: '区間別 所要時間比較',
      colPair: '区間',
      colDist: '距離',
      colNow: '現在',
      colTarget: '年次',
      opensPrefix: '開業',
      visitorsHeading: '観光客数・出典引用',
      sourceLink: '出典',
      citationsHeading: '参照ソース・取得時刻',
      exportHeading: '地図データの出力',
      exportDescription:
        '表示中の路線・駅・到達圏・出典URL・取得時刻をまとめて出力します。',
      exportGeoJSON: 'GeoJSON出力',
      exportJSON: 'JSON出力',
      copyGeoJSON: 'コピー',
      copiedGeoJSON: 'コピー完了',
      inspectSchema: 'データ構造を表示',
      hideSchema: '非表示',
      exportedLabel: '件の地物を出力',
      sourceAttachedLabel: '出典:',
      activeDevsHeading: '表示中の計画：',
      laterHidden: '件の将来計画を非表示',
      emptyProjects: 'この年次に該当する事業はありません。',
      jumpTo: '移動：',
      sourceCitation: '出典リンク',
      hubsHeading: '主要駅の混雑メモ',
    },
    chat: {
      modeLabel: '応答モード',
      modeDeep: '詳細分析',
      modeFast: '高速応答',
      introPrefix: '対象エリア：',
      introMiddle: '（基準年：',
      inputPlaceholder: '所要時間、駅混雑、観光客数について質問...',
      sendAria: '送信',
      thinkingDeep: '詳細に分析中...',
      thinkingFast: '素早く回答を作成中...',
      suggested1: (hub, year) => `${year}年時点で${hub}周辺はどう変わりますか？`,
      suggested2: '最も混雑が激しい駅・拠点はどこですか？',
      suggested3: '観光客数と鉄道による時間短縮を要約してください。',
    },
    statuses: {
      operational: '開業済',
      under_construction: '建設中',
      planned: '計画中',
      upcoming: '未着工',
    },
    modes: {
      rail: '鉄道',
      high_speed_rail: '高速鉄道',
      metro: '地下鉄',
      tram: '路面電車',
      highway: '高速道路',
      cable_car: 'ロープウェイ',
      ferry: 'フェリー',
    },
  },
  zh: {
    topBar: {
      languageLabel: '语言',
      showDataPanel: '显示数据',
      hideDataPanel: '隐藏面板',
      exportGeoJSON: '导出 GeoJSON',
    },
    rail: {
      title: '探索交通走廊',
      expandPanel: '展开搜索与图层',
      collapsePanel: '收起搜索与图层',
      primaryLabel: '城市、线路或研究问题',
      primaryPlaceholder: '例如：京都到奈良铁路与客流',
      refineToggle: '更多选项（核心枢纽与关键词）',
      citiesLabel: '城市或走廊范围',
      citiesPlaceholder: '例如：京都, 宇治, 奈良, 大阪',
      hubLabel: '核心目的地',
      hubPlaceholder: '例如：奈良公园',
      keywordsLabel: '研究关键词',
      keywordsPlaceholder: '例如：铁路扩建, 拥堵, 游客数量',
      submitButton: '开始探索',
      searchingStage: '正在解析空间与网页数据...',
      validationError: '请输入城市、线路或问题以开始查询。',
      trySampleLabel: '示例：',
      savedCorridors: '最近查询',
      mapLayersTitle: '地图图层',
      layers: {
        existingRoutes: '既有铁路与道路',
        plannedProjects: '规划与在建项目',
        stations: '车站与交通枢纽',
        destinations: '旅游目的地',
        centralityHeatmap: '枢纽拥堵热区',
        reachRings: '通行时间圈',
      },
    },
    map: {
      targetHub: '核心枢纽',
      activeLines: '活跃线路',
      legend: {
        existing: '既有',
        building: '在建',
        planned: '规划',
        station: '车站',
        attraction: '景点',
      },
      zoomIn: '放大',
      zoomOut: '缩小',
      resetView: '重置视角',
      viewCitation: '查看来源',
      travelTimeLabel: '通行时间',
      centralityLabel: '枢纽中心度',
      trafficLabel: '交通强度',
    },
    timeline: {
      phaseYear: '年份',
      play: '播放时间轴',
      pause: '暂停播放',
      operational: '已运营',
      construction: '建设中',
      planned: '规划中',
      reset: '重置',
      sliderAria: '拖动选择项目年份',
    },
    drawer: {
      tabSummary: '概览',
      tabProjects: '项目',
      tabChat: 'AI 问答',
      closeDrawer: '关闭面板',
      statActiveLines: '活跃线路',
      statBestSavings: '最多节省',
      statTopAttraction: '最高客流',
      noSavingsYet: '现状',
      aiSummaryHeading: '走廊综合研判',
      planningHeading: '城市与交通要点',
      tourismHeading: '旅游客流演变',
      travelTableHeading: '通勤时间对比',
      colPair: '起讫区间',
      colDist: '距离',
      colNow: '现状',
      colTarget: '目标',
      opensPrefix: '开通',
      visitorsHeading: '景点游客数据',
      sourceLink: '来源',
      citationsHeading: '引用来源与抓取时间',
      exportHeading: '导出地图数据',
      exportDescription: '汇总当前年份可见节点、线路、来源链接与提取时间戳。',
      exportGeoJSON: '导出 GeoJSON',
      exportJSON: '导出 JSON',
      copyGeoJSON: '复制 GeoJSON',
      copiedGeoJSON: '已复制',
      inspectSchema: '预览数据结构',
      hideSchema: '隐藏预览',
      exportedLabel: '个地理要素已导出',
      sourceAttachedLabel: '附带来源：',
      activeDevsHeading: '活跃项目年份：',
      laterHidden: '项远期项目已隐藏',
      emptyProjects: '该年份暂无活跃基础设施项目。',
      jumpTo: '跳转至',
      sourceCitation: '来源链接',
      hubsHeading: '枢纽拥堵说明',
    },
    chat: {
      modeLabel: '分析模式',
      modeDeep: '深度思考',
      modeFast: '快速回复',
      introPrefix: '围绕以下走廊提问：',
      introMiddle: '（当前年份：',
      inputPlaceholder: '询问通行时间、站点拥堵或游客数据...',
      sendAria: '发送消息',
      thinkingDeep: '正在深度分析...',
      thinkingFast: '正在快速回复...',
      suggested1: (hub, year) => `到 ${year} 年，${hub} 周边有哪些变化？`,
      suggested2: '哪个车站的交通拥堵压力最大？',
      suggested3: '总结游客数量和铁路节省的时间。',
    },
    statuses: {
      operational: '已运营',
      under_construction: '建设中',
      planned: '规划中',
      upcoming: '远期',
    },
    modes: {
      rail: '铁路',
      high_speed_rail: '高速铁路',
      metro: '地铁',
      tram: '有轨电车',
      highway: '高速公路',
      cable_car: '缆车',
      ferry: '轮渡',
    },
  },
};

export function getMessages(lang: SupportedLanguage): UIMessages {
  return TRANSLATIONS[lang] ?? EN_MESSAGES;
}

export function translateStatus(
  status: CorridorPhaseStatus,
  lang: SupportedLanguage
): string {
  return getMessages(lang).statuses[status] ?? status;
}

export function translateMode(
  mode: TransportMode,
  lang: SupportedLanguage
): string {
  return getMessages(lang).modes[mode] ?? mode;
}
