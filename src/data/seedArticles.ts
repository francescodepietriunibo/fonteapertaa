import { Article, UserAccount } from '../types';

const NOW = Date.now();
const MIN = 60 * 1000;
const HOUR = 60 * MIN;

export const DEMO_USER: UserAccount = {
  id: 'user-demo-giulia',
  name: 'Giulia Ferretti',
  handle: '@g_ferretti',
  role: 'Giornalista indipendente',
  email: 'demo@fonteaperta.it',
  password: 'fonteaperta',
  verified: true,
  joinedAt: NOW - 180 * 24 * HOUR,
};

export const SEED_ARTICLES: Article[] = [
  {
    id: 'dorsale-quantistica-torino-trieste',
    format: 'deep-dive',
    title:
      'Dentro la nuova dorsale quantistica italiana: come Torino e Trieste stanno ridisegnando la rete europea',
    summary:
      'Oltre 1.800 chilometri di fibra ottica a distribuzione di chiavi quantistiche collegano laboratori, ospedali e nodi finanziari. Viaggio nei centri di fotonica che preparano le telecomunicazioni del prossimo decennio.',
    coverImage: '/src/assets/images/journalism_quantum_backbone_1797013024985.jpg',
    coverCaption:
      'Banco ottico di allineamento laser per la distribuzione di chiavi quantistiche nei laboratori di fotonica di Torino.',
    tags: ['Tecnologia', 'Economia', 'Scienza'],
    authorId: 'author-elena-marchetti',
    authorName: 'Elena Marchetti',
    authorHandle: '@e_marchetti',
    authorRole: 'Giornalista scientifica',
    authorVerified: true,
    publishedAt: NOW - 2 * HOUR - 15 * MIN,
    readMinutes: 7,
    upvotes: 142,
    facts: [
      { id: 'f-q1', key: 'Estensione rete', value: '1.840 km di fibra ottica dedicata' },
      { id: 'f-q2', key: 'Nodi principali', value: 'Torino, Milano, Bologna, Firenze, Trieste' },
      { id: 'f-q3', key: 'Tecnologia', value: 'QKD (Quantum Key Distribution) su fibra standard' },
      { id: 'f-q4', key: 'Orizzonte operativo', value: 'Integrazione EuroQCI prevista entro il 2027' },
    ],
    sections: [
      {
        id: 'sec-q1',
        heading: 'Una rete invisibile sotto le autostrade digitali',
        content:
          'A prima vista, i cavi che corrono nei cavidotti tra il Piemonte e il Friuli Venezia Giulia non hanno nulla di diverso dalla comune fibra ottica che alimenta il traffico domestico. Eppure, dentro quei fasci di vetro trasparente viaggiano impulsi di singoli fotoni calibrati per rilevare all’istante qualunque tentativo di intercettazione.\n\nL’infrastruttura, coordinata dagli istituti di metrologia e dalle università del Nord Italia, ha superato nei giorni scorsi i primi test continui di stabilità su scala interregionale, aprendo la strada al collegamento transfrontaliero con Slovenia e Austria.',
      },
      {
        id: 'sec-q2',
        heading: 'Perché banche e sanità guardano già al post-quantistico',
        content:
          'Il timore degli ingegneri della sicurezza non riguarda soltanto il futuro arrivo di computer quantistici in grado di forzare gli attuali algoritmi di cifratura, ma la pratica già diffusa dello "harvest now, decrypt later": archiviare oggi dati sensibili criptati per decifrarli tra cinque o dieci anni.\n\nCartelle cliniche, brevetti industriali e flussi interbancari richiedono una protezione durevole. Secondo i tecnici intervistati a Torino, i costi di integrazione si sono ridotti di oltre il 40% in tre anni grazie a ricevitori integrati su chip al silicio.',
      },
      {
        id: 'sec-q3',
        heading: 'La sfida della standardizzazione europea',
        content:
          'Il nodo decisivo per i prossimi mesi sarà l’interoperabilità fra sistemi prodotti da consorzi diversi. Il polo di Trieste sta lavorando ai protocolli di ponte satellitare per collegare le isole e il Mezzogiorno alla dorsale terrestre, trasformando un progetto di ricerca di nicchia in un’infrastruttura civile aperta.',
      },
    ],
    comments: [
      {
        id: 'c-q1',
        authorId: 'user-reader-1',
        authorName: 'Federico Neri',
        authorHandle: '@f_neri',
        authorRole: 'Ingegnere delle telecomunicazioni',
        createdAt: NOW - 52 * MIN,
        text: 'Ottimo approfondimento. Sarebbe interessante seguire anche la parte dedicata ai ripetitori quantistici sulle tratte oltre i 150 km senza nodi fidati.',
      },
    ],
  },
  {
    id: 'milano-passante-ferroviario-riapertura',
    format: 'flash',
    isLive: true,
    title:
      'Milano, riapre la linea ferroviaria passante dopo il guasto tecnico: circolazione in graduale ripresa',
    summary:
      'Risolto l’inconveniente agli impianti di segnalamento tra Porta Garibaldi e Repubblica. Restano ritardi residui fino a 20 minuti sulle linee suburbane S1, S5 e S6.',
    coverImage: '/src/assets/images/journalism_milano_station_1797013023226.jpg',
    coverCaption:
      'Pendolari e convogli regionali sui binari di Milano Porta Garibaldi alla ripresa della circolazione.',
    tags: ['Attualità', 'Locale'],
    authorId: 'author-marco-cattaneo',
    authorName: 'Marco Cattaneo',
    authorHandle: '@m_cattaneo',
    authorRole: 'Cronista urbano',
    authorVerified: true,
    publishedAt: NOW - 8 * MIN,
    upvotes: 64,
    facts: [
      { id: 'f-m1', key: 'Tratta interessata', value: 'Milano Porta Garibaldi — Repubblica' },
      { id: 'f-m2', key: 'Stato attuale', value: 'Circolazione ripresa, rallentamenti residui (15–20 min)' },
      { id: 'f-m3', key: 'Linee coinvolte', value: 'S1, S2, S5, S6, S13' },
    ],
    sections: [
      {
        id: 'sec-m1',
        content:
          'È tornata attiva da pochi minuti la circolazione ferroviaria lungo il passante di Milano dopo lo stop tecnico registrato questa mattina alle 7:45 a causa di un’anomalia ai sistemi di segnalamento tra le fermate sotterranee di Porta Garibaldi e Repubblica.\n\nLe squadre tecniche di RFI hanno completato il ripristino dell’apparato centrale, consentendo la riapertura progressiva di entrambi i binari. Trenord segnala tuttavia ripercussioni residue sulla regolarità delle linee suburbane con attese tra i 15 e i 20 minuti e alcune limitazioni di percorso fino al completo smaltimento delle code di convogli.',
      },
    ],
    comments: [
      {
        id: 'c-m1',
        authorId: 'user-reader-2',
        authorName: 'Martina Villa',
        authorHandle: '@m_villa',
        authorRole: 'Lettrice · Milano',
        createdAt: NOW - 4 * MIN,
        text: 'Confermo da Lancetti: il treno S5 diretto a Treviglio è appena transitato con 18 minuti di ritardo ma ora si viaggia regolarmente.',
      },
    ],
  },
  {
    id: 'bce-tassi-invariati-inflazione-eurozona',
    format: 'flash',
    isLive: true,
    title:
      'Banche centrali, la BCE mantiene i tassi invariati: segnali di stabilizzazione sull’inflazione nell’Eurozona',
    summary:
      'Il Consiglio direttivo conferma il tasso sui depositi e ribadisce un approccio basato sui dati macroeconomici dei prossimi trimestri. Borse europee positive in apertura.',
    coverImage: '/src/assets/images/journalism_ecb_economy_1797013025569.jpg',
    coverCaption:
      'Il distretto finanziario di Francoforte nel giorno della riunione di politica monetaria della Banca Centrale Europea.',
    tags: ['Economia', 'Politica'],
    authorId: 'author-chiara-lombardi',
    authorName: 'Chiara Lombardi',
    authorHandle: '@c_lombardi',
    authorRole: 'Analista economica',
    authorVerified: true,
    publishedAt: NOW - 24 * MIN,
    upvotes: 89,
    facts: [
      { id: 'f-b1', key: 'Decisione', value: 'Tassi di riferimento invariati' },
      { id: 'f-b2', key: 'Inflazione Eurozona', value: 'In avvicinamento stabile all’obiettivo del 2%' },
      { id: 'f-b3', key: 'Reazione mercati', value: 'Spread BTP-Bund stabile, listini in lieve rialzo' },
    ],
    sections: [
      {
        id: 'sec-b1',
        content:
          'Come atteso dalla maggioranza degli analisti, il Consiglio direttivo della Banca Centrale Europea riunito a Francoforte ha deciso di mantenere invariati i tre tassi di interesse di riferimento. Nel comunicato ufficiale si sottolinea come la dinamica dei prezzi nei servizi stia gradualmente rallentando, pur restando monitorata l’evoluzione dei salari.\n\nPer famiglie e imprese italiane la pausa conferma una fase di maggiore prevedibilità sul costo dei mutui a tasso variabile e dei finanziamenti aziendali, in attesa delle nuove proiezioni macroeconomiche di primavera.',
      },
    ],
    comments: [],
  },
  {
    id: 'ritorno-librerie-indipendenti-quartiere',
    format: 'deep-dive',
    title:
      'Il ritorno delle librerie indipendenti di quartiere: perché i lettori scelgono di nuovo la cura umana',
    summary:
      'Da Bologna a Napoli crescono le micro-librerie specializzate che combinano catalogo selezionato, gruppi di lettura e editoria indipendente. Un modello sostenibile lontano dagli algoritmi.',
    coverImage: '/src/assets/images/journalism_italian_bookshop_1797013025458.jpg',
    coverCaption:
      'Una libreria indipendente nel centro storico di Bologna durante il pomeriggio.',
    tags: ['Cultura', 'Locale'],
    authorId: 'author-lorenzo-desantis',
    authorName: 'Lorenzo De Santis',
    authorHandle: '@l_desantis',
    authorRole: 'Critico culturale',
    authorVerified: false,
    publishedAt: NOW - 5 * HOUR,
    readMinutes: 6,
    upvotes: 118,
    facts: [
      { id: 'f-l1', key: 'Trend 2024–2026', value: '+14% di nuove aperture di librerie sotto gli 80 mq' },
      { id: 'f-l2', key: 'Fattore chiave', value: 'Consiglio personalizzato e gruppi di lettura locali' },
      { id: 'f-l3', key: 'Città più attive', value: 'Bologna, Torino, Palermo, Genova' },
    ],
    sections: [
      {
        id: 'sec-l1',
        heading: 'Stanchi delle raccomandazioni automatiche',
        content:
          'Entrare in una libreria di cinquanta metri quadrati significa rinunciare all’illusione del catalogo infinito in cambio di qualcosa di molto più raro: uno sguardo competente. Negli ultimi due anni, mentre le vendite generaliste online si stabilizzavano, decine di piccoli spazi indipendenti hanno aperto nei quartieri semicentrali delle città italiane.\n\nNon inseguono tutte le novità della settimana, ma costruiscono tavoli tematici ragionati, spesso dedicati a saggistica contemporanea, letteratura tradotta da piccole case editrici e albi illustrati.',
      },
      {
        id: 'sec-l2',
        heading: 'La comunità come antidoto alla fragilità economica',
        content:
          'I margini sul singolo libro restano contenuti, ma il modello economico è cambiato: abbonamenti mensili a sorpresa curati dal libraio, rassegne con traduttori, laboratori serali e collaborazioni con le scuole di quartiere trasformano il negozio in presidio civico stabile.',
      },
    ],
    comments: [
      {
        id: 'c-l1',
        authorId: 'user-demo-giulia',
        authorName: 'Giulia Ferretti',
        authorHandle: '@g_ferretti',
        authorRole: 'Giornalista indipendente',
        authorVerified: true,
        createdAt: NOW - 3 * HOUR,
        text: 'Lo stesso fenomeno si osserva anche nei piccoli comuni di provincia: quando la libreria diventa luogo d’incontro, il passaparola supera qualsiasi campagna sponsorizzata.',
      },
    ],
  },
  {
    id: 'coppa-del-mondo-val-gardena-saslong',
    format: 'flash',
    isLive: false,
    title:
      'Coppa del Mondo di sci alpino, Val Gardena pronta alla discesa sulla Saslong: neve compatta e pista record',
    summary:
      'Condizioni ideali sulle gobbe del Cammello dopo le prove cronometrate della mattina. Gli azzurri puntano al podio davanti al pubblico altoatesino.',
    coverImage: '/src/assets/images/journalism_dolomites_ski_1797013026337.jpg',
    coverCaption:
      'Il tracciato della pista Saslong in Val Gardena preparato per la discesa libera di Coppa del Mondo.',
    tags: ['Sport', 'Attualità'],
    authorId: 'author-davide-conti',
    authorName: 'Davide Conti',
    authorHandle: '@d_conti',
    authorRole: 'Inviato sportivo',
    authorVerified: true,
    publishedAt: NOW - 47 * MIN,
    upvotes: 53,
    facts: [
      { id: 'f-s1', key: 'Località', value: 'Santa Cristina, Val Gardena (BZ)' },
      { id: 'f-s2', key: 'Lunghezza pista', value: '3.446 metri · Dislivello 839 m' },
      { id: 'f-s3', key: 'Condizioni neve', value: 'Compatta e ghiacciata, cielo sereno (-4°C)' },
    ],
    sections: [
      {
        id: 'sec-s1',
        content:
          'Tutto pronto sulla Saslong per uno degli appuntamenti più attesi della stagione invernale di Coppa del Mondo. Le basse temperature notturne hanno consolidato il manto nevoso soprattutto nel tratto centrale delle celebri Gobbe del Cammello e nel muro del Sochers, promettendo velocità di punta superiori ai 130 km/h.\n\nLa squadra italiana arriva al cancelletto con ottime indicazioni raccolte nelle prove cronometrate e una preparazione specifica sui tratti di scorrimento finale verso il parterre di Santa Cristina.',
      },
    ],
    comments: [],
  },
  {
    id: 'ghiacciai-alpini-2026-monitoraggio',
    format: 'deep-dive',
    title:
      'Ghiacciai alpini 2026: i dati della campagna glaciologica e le nuove stazioni di monitoraggio',
    summary:
      'Una rete di sensori autonomi ad alta quota in Valle d’Aosta e Lombardia consente ora di misurare in tempo reale fusione, portata idrica e stabilità dei versanti periglaciali.',
    coverImage: '/src/assets/images/journalism_alpine_glacier_1797013027980.jpg',
    coverCaption:
      'Stazione meteorologica ad alimentazione solare installata sulla morena glaciale sopra i 3.000 metri in Valle d’Aosta.',
    tags: ['Scienza', 'Attualità'],
    authorId: 'author-sofia-rinaldi',
    authorName: 'Sofia Rinaldi',
    authorHandle: '@s_rinaldi',
    authorRole: 'Reporter ambientale',
    authorVerified: true,
    publishedAt: NOW - 7 * HOUR,
    readMinutes: 8,
    upvotes: 131,
    facts: [
      { id: 'f-g1', key: 'Area osservata', value: 'Arco alpino italiano (190 ghiacciai monitorati)' },
      { id: 'f-g2', key: 'Nuova rete', value: '42 stazioni meteo-glaciologiche autonome a telemetria' },
      { id: 'f-g3', key: 'Impatto idrico', value: 'Previsioni stagionali per bacino del Po e invasi alpini' },
    ],
    sections: [
      {
        id: 'sec-g1',
        heading: 'Dal rilievo annuale alla telemetria continua',
        content:
          'Fino a pochi anni fa lo stato di salute dei ghiacciai italiani veniva misurato quasi esclusivamente a fine estate con paline ablatometriche e campagne sul campo. Oggi una nuova generazione di stazioni compatte ad alimentazione solare trasmette ogni ora temperatura superficiale, spessore del manto nevoso e vibrazioni del substrato roccioso.\n\nI dati raccolti nella campagna 2026 mostrano un quadro differenziato tra i settori occidentali, beneficiati dalle precipitazioni tardo-primaverili, e i ghiacciai di quota inferiore ai 3.100 metri che restano i più esposti alle ondate di calore estive.',
      },
      {
        id: 'sec-g2',
        heading: 'Dati aperti per la gestione dell’acqua a valle',
        content:
          'La vera novità del programma è la pubblicazione aperta dei flussi di misura: consorzi irrigui, gestori idroelettrici e amministrazioni comunali possono integrare in anticipo le stime di rilascio idrico nella pianificazione della stagione agricola, riducendo gli sprechi nei periodi di magra.',
      },
    ],
    comments: [],
  },
];
