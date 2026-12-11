import { Article, AuthorProfileSummary, UserAccount } from '../types';

const NOW = Date.now();
const MIN = 60 * 1000;
const HOUR = 60 * MIN;

export const DEMO_USER: UserAccount = {
  id: 'user-demo-giulia',
  name: 'Giulia Ferretti',
  handle: '@g_ferretti',
  role: 'Giornalista indipendente · Cronaca urbana',
  email: 'demo@fonteaperta.it',
  password: 'fonteaperta',
  verified: true,
  joinedAt: NOW - 180 * 24 * HOUR,
};

export const SEED_AUTHORS: Record<string, AuthorProfileSummary> = {
  'user-demo-giulia': {
    id: 'user-demo-giulia',
    name: 'Giulia Ferretti',
    handle: '@g_ferretti',
    role: 'Giornalista indipendente · Cronaca urbana e trasporti',
    verified: true,
    baseFollowers: 640,
  },
  'author-elena-marchetti': {
    id: 'author-elena-marchetti',
    name: 'Elena Marchetti',
    handle: '@e_marchetti',
    role: 'Giornalista scientifica · Infrastrutture digitali e fotonica',
    verified: true,
    baseFollowers: 1280,
  },
  'author-chiara-lombardi': {
    id: 'author-chiara-lombardi',
    name: 'Chiara Lombardi',
    handle: '@c_lombardi',
    role: 'Analista economica · Politica monetaria europea',
    verified: true,
    baseFollowers: 950,
  },
  'author-lorenzo-desantis': {
    id: 'author-lorenzo-desantis',
    name: 'Lorenzo De Santis',
    handle: '@l_desantis',
    role: 'Critico culturale · Editoria indipendente e città emiliane',
    verified: false,
    baseFollowers: 410,
  },
  'author-davide-conti': {
    id: 'author-davide-conti',
    name: 'Davide Conti',
    handle: '@d_conti',
    role: 'Inviato sportivo · Sport invernali e Olimpiadi',
    verified: true,
    baseFollowers: 720,
  },
  'author-sofia-rinaldi': {
    id: 'author-sofia-rinaldi',
    name: 'Sofia Rinaldi',
    handle: '@s_rinaldi',
    role: 'Reporter ambientale · Clima, acqua e territorio alpino',
    verified: true,
    baseFollowers: 890,
  },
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
    localTags: ['Italia', 'Torino'],
    authorId: 'author-elena-marchetti',
    authorName: 'Elena Marchetti',
    authorHandle: '@e_marchetti',
    authorRole: 'Giornalista scientifica',
    authorVerified: true,
    coAuthor: {
      id: 'author-sofia-rinaldi',
      name: 'Sofia Rinaldi',
      handle: '@s_rinaldi',
      role: 'Reporter ambientale',
      verified: true,
    },
    publishedAt: NOW - 2 * HOUR - 15 * MIN,
    readMinutes: 7,
    upvotes: 142,
    facts: [
      { id: 'f-q1', key: 'Estensione rete', value: '1.840 km fibra dedicata' },
      { id: 'f-q2', key: 'Riduzione costi', value: '-40% in 3 anni su chip' },
      { id: 'f-q3', key: 'Nodi principali', value: 'Torino · Milano · Trieste' },
      { id: 'f-q4', key: 'Integrazione EuroQCI', value: 'Attiva entro il 2027' },
    ],
    sources: [
      {
        id: 'src-q1',
        label: 'Documento tecnico INRIM — Italian Quantum Backbone (IQB)',
        url: 'https://www.inrim.it',
      },
      {
        id: 'src-q2',
        label: 'Commissione Europea — Programma EuroQCI 2026',
        url: 'https://digital-strategy.ec.europa.eu',
      },
    ],
    sourceTrustCount: 48,
    sourceFlagCount: 1,
    poll: {
      question: 'Quale settore pubblico dovrebbe avere priorità sulla nuova rete quantistica?',
      options: [
        { id: 'opt-q1', label: 'Sanità e fascicoli clinici ospedalieri', votes: 84 },
        { id: 'opt-q2', label: 'Infrastrutture energetiche e trasporti', votes: 52 },
        { id: 'opt-q3', label: 'Ricerca universitaria e pubblica amministrazione', votes: 31 },
      ],
    },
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
    contextNotes: [
      {
        id: 'cn-q1',
        authorId: 'user-reader-1',
        authorName: 'Federico Neri',
        authorHandle: '@f_neri',
        authorRole: 'Ingegnere delle telecomunicazioni',
        authorVerified: true,
        createdAt: NOW - 52 * MIN,
        sectionRef: 'Una rete invisibile sotto le autostrade digitali',
        sourceUrl: 'https://www.inrim.it',
        text: 'Precisazione tecnica: la tratta oltre i 150 km utilizza ancora nodi intermedi fidati ("trusted nodes") perché i ripetitori quantistici puri sono attualmente in fase sperimentale di laboratorio.',
        helpfulCount: 5,
      },
      {
        id: 'cn-q2',
        authorId: 'author-sofia-rinaldi',
        authorName: 'Sofia Rinaldi',
        authorHandle: '@s_rinaldi',
        authorRole: 'Reporter ambientale',
        authorVerified: true,
        createdAt: NOW - 28 * MIN,
        sectionRef: 'La sfida della standardizzazione europea',
        text: 'Anche il consorzio GARR ha confermato l’integrazione dei nodi universitari di Bari e Catania nel secondo lotto previsto per il 2027.',
        helpfulCount: 2,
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
    tags: ['Attualità'],
    localTags: ['Milano'],
    authorId: 'user-demo-giulia',
    authorName: 'Giulia Ferretti',
    authorHandle: '@g_ferretti',
    authorRole: 'Giornalista indipendente',
    authorVerified: true,
    coAuthor: {
      id: 'author-chiara-lombardi',
      name: 'Chiara Lombardi',
      handle: '@c_lombardi',
      role: 'Analista economica',
      verified: true,
    },
    publishedAt: NOW - 8 * MIN,
    upvotes: 64,
    facts: [
      { id: 'f-m1', key: 'Tratta interessata', value: 'Porta Garibaldi — Repubblica' },
      { id: 'f-m2', key: 'Stato attuale', value: 'Riaperta · ritardi 15–20 min' },
      { id: 'f-m3', key: 'Linee coinvolte', value: 'S1, S2, S5, S6, S13' },
      { id: 'f-m4', key: 'Deroga ATM', value: 'Valida su M2 e M3 fino alle 11:30' },
    ],
    sources: [
      {
        id: 'src-m1',
        label: 'Bollettino Infomobilità RFI — Nodo di Milano',
        url: 'https://www.rfi.it',
      },
      {
        id: 'src-m2',
        label: 'Avviso circolazione Trenord — Linee Suburbane S',
        url: 'https://www.trenord.it',
      },
    ],
    sourceTrustCount: 31,
    sourceFlagCount: 0,
    poll: {
      question: 'Come valuti la gestione delle informazioni ai pendolari durante i guasti sul passante?',
      options: [
        { id: 'opt-m1', label: 'Tempestiva e chiara sui canali digitali', votes: 19 },
        { id: 'opt-m2', label: 'Parziale, mancano indicazioni sulle alternative ATM', votes: 92 },
        { id: 'opt-m3', label: 'Insufficiente nelle stazioni sotterranee', votes: 67 },
      ],
    },
    liveUpdates: [
      {
        id: 'lu-m3',
        timestamp: NOW - 8 * MIN,
        headline: 'Conferma RFI: riaperti entrambi i binari del passante',
        text: 'I tecnici hanno completato il ripristino dell’apparato di segnalamento a Repubblica. I convogli S5 e S6 riprendono il transito regolare con ritardi residui attorno ai 15 minuti.',
      },
      {
        id: 'lu-m2',
        timestamp: NOW - 34 * MIN,
        headline: 'Attivati instradamenti alternativi via Milano Centrale e Lambrate',
        text: 'Alcuni treni regionali sono stati deviati in superficie. Affollamento segnalato sulle banchine di Porta Garibaldi e Lancetti.',
      },
      {
        id: 'lu-m1',
        timestamp: NOW - 68 * MIN,
        headline: 'Prime segnalazioni: circolazione sospesa tra Garibaldi e Repubblica',
        text: 'Un’anomalia elettrica al segnalamento sotterraneo ha bloccato il traffico suburbano dalle 7:45. Squadre di intervento sul posto.',
      },
    ],
    sections: [
      {
        id: 'sec-m1',
        content:
          'È tornata attiva da pochi minuti la circolazione ferroviaria lungo il passante di Milano dopo lo stop tecnico registrato questa mattina alle 7:45 a causa di un’anomalia ai sistemi di segnalamento tra le fermate sotterranee di Porta Garibaldi e Repubblica.\n\nLe squadre tecniche di RFI hanno completato il ripristino dell’apparato centrale, consentendo la riapertura progressiva di entrambi i binari. Trenord segnala tuttavia ripercussioni residue sulla regolarità delle linee suburbane con attese tra i 15 e i 20 minuti fino al completo smaltimento delle code di convogli.',
      },
    ],
    contextNotes: [
      {
        id: 'cn-m1',
        authorId: 'user-reader-2',
        authorName: 'Martina Villa',
        authorHandle: '@m_villa',
        authorRole: 'Pendolare · Linea S5',
        createdAt: NOW - 5 * MIN,
        text: 'Utile sapere che i biglietti ferroviari Trenord sono stati validati in deroga anche sulle tratte urbane ATM M2 e M3 fino alle 11:30 secondo la nota del gestore.',
        helpfulCount: 4,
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
    localTags: ['Italia', 'Roma'],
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
    sources: [
      {
        id: 'src-b1',
        label: 'Comunicato Ufficiale — Decisioni di politica monetaria BCE',
        url: 'https://www.ecb.europa.eu',
      },
    ],
    sourceTrustCount: 39,
    sourceFlagCount: 0,
    liveUpdates: [
      {
        id: 'lu-b2',
        timestamp: NOW - 24 * MIN,
        headline: 'Conferenza stampa: nessuna traiettoria predefinita sui prossimi tagli',
        text: 'Il Consiglio direttivo ribadisce l’approccio riunione per riunione, osservando la moderazione dei prezzi nei servizi.',
      },
      {
        id: 'lu-b1',
        timestamp: NOW - 55 * MIN,
        headline: 'Pubblicato il comunicato ufficiale da Francoforte',
        text: 'Confermati tutti e tre i tassi di riferimento. Piazza Affari apre in rialzo dello 0,4%.',
      },
    ],
    sections: [
      {
        id: 'sec-b1',
        content:
          'Come atteso dalla maggioranza degli analisti, il Consiglio direttivo della Banca Centrale Europea riunito a Francoforte ha deciso di mantenere invariati i tre tassi di interesse di riferimento. Nel comunicato ufficiale si sottolinea come la dinamica dei prezzi nei servizi stia gradualmente rallentando, pur restando monitorata l’evoluzione dei salari.\n\nPer famiglie e imprese italiane la pausa conferma una fase di maggiore prevedibilità sul costo dei mutui a tasso variabile e dei finanziamenti aziendali, in attesa delle nuove proiezioni macroeconomiche di primavera.',
      },
    ],
    contextNotes: [
      {
        id: 'cn-b1',
        authorId: 'author-elena-marchetti',
        authorName: 'Elena Marchetti',
        authorHandle: '@e_marchetti',
        authorRole: 'Giornalista scientifica',
        authorVerified: true,
        createdAt: NOW - 15 * MIN,
        text: 'Secondo i dati ABI diffusi a Roma questa mattina, il tasso medio sui nuovi mutui casa in Italia è già sceso di 45 punti base rispetto allo stesso periodo dell’anno scorso.',
        helpfulCount: 2,
      },
    ],
  },
  {
    id: 'ritorno-librerie-indipendenti-quartiere',
    format: 'deep-dive',
    title:
      'Il ritorno delle librerie indipendenti in Emilia-Romagna: perché i lettori scelgono di nuovo la cura umana',
    summary:
      'Tra Bologna, Modena e Sassuolo crescono le micro-librerie specializzate che combinano catalogo selezionato, gruppi di lettura e editoria indipendente lontano dagli algoritmi.',
    coverImage: '/src/assets/images/journalism_italian_bookshop_1797013025458.jpg',
    coverCaption:
      'Una libreria indipendente nel centro storico emiliano durante il pomeriggio.',
    tags: ['Cultura', 'Economia'],
    localTags: ['EmiliaRomagna', 'Sassuolo'],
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
      { id: 'f-l2', key: 'Territorio osservato', value: 'Bologna, Modena, Sassuolo, Reggio Emilia' },
      { id: 'f-l3', key: 'Fattore chiave', value: 'Consiglio personalizzato e gruppi di lettura locali' },
    ],
    sources: [
      {
        id: 'src-l1',
        label: 'Osservatorio AIE — Rapporto sullo stato dell’editoria in Italia',
        url: 'https://www.aie.it',
      },
      {
        id: 'src-l2',
        label: 'Delibera Regionale Emilia-Romagna — Bando Presidi Culturali',
        url: 'https://cultura.regione.emilia-romagna.it',
      },
    ],
    sourceTrustCount: 27,
    sourceFlagCount: 1,
    poll: {
      question: 'Dove acquisti più spesso i tuoi libri negli ultimi 12 mesi?',
      options: [
        { id: 'opt-l1', label: 'Libreria indipendente di quartiere', votes: 73 },
        { id: 'opt-l2', label: 'Catene librarie o store online', votes: 41 },
        { id: 'opt-l3', label: 'Biblioteca civica o prestito digitale', votes: 38 },
      ],
    },
    sections: [
      {
        id: 'sec-l1',
        heading: 'Stanchi delle raccomandazioni automatiche',
        content:
          'Entrare in una libreria di cinquanta metri quadrati significa rinunciare all’illusione del catalogo infinito in cambio di qualcosa di molto più raro: uno sguardo competente. Negli ultimi due anni, mentre le vendite generaliste online si stabilizzavano, decine di piccoli spazi indipendenti hanno aperto tra Bologna, il distretto di Sassuolo e i centri della via Emilia.\n\nNon inseguono tutte le novità della settimana, ma costruiscono tavoli tematici ragionati, spesso dedicati a saggistica contemporanea, letteratura tradotta da piccole case editrici e albi illustrati.',
      },
      {
        id: 'sec-l2',
        heading: 'La comunità come antidoto alla fragilità economica',
        content:
          'I margini sul singolo libro restano contenuti, ma il modello economico è cambiato: abbonamenti mensili a sorpresa curati dal libraio, rassegne con traduttori, laboratori serali e collaborazioni con le biblioteche civiche trasformano il negozio in presidio culturale stabile.',
      },
    ],
    contextNotes: [
      {
        id: 'cn-l1',
        authorId: 'user-demo-giulia',
        authorName: 'Giulia Ferretti',
        authorHandle: '@g_ferretti',
        authorRole: 'Giornalista indipendente',
        authorVerified: true,
        createdAt: NOW - 3 * HOUR,
        sectionRef: 'La comunità come antidoto alla fragilità economica',
        text: 'Il credito d’imposta per le librerie indipendenti ("Tax Credit Librerie") è stato rifinanziato anche per il 2026 con priorità per i comuni sotto i 50.000 abitanti.',
        helpfulCount: 3,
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
    localTags: ['Italia'],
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
    sources: [
      {
        id: 'src-s1',
        label: 'Programma ufficiale e tempi prove — FIS Alpine World Cup',
        url: 'https://www.fis-ski.com',
      },
    ],
    sourceTrustCount: 22,
    sourceFlagCount: 0,
    liveUpdates: [
      {
        id: 'lu-s1',
        timestamp: NOW - 47 * MIN,
        headline: 'Concluse le prove cronometrate del mattino',
        text: 'Visibilità perfetta su tutto il tracciato e fondo molto scorrevole nel tratto dei Prati di Ciaslat.',
      },
    ],
    sections: [
      {
        id: 'sec-s1',
        content:
          'Tutto pronto sulla Saslong per uno degli appuntamenti più attesi della stagione invernale di Coppa del Mondo. Le basse temperature notturne hanno consolidato il manto nevoso soprattutto nel tratto centrale delle celebri Gobbe del Cammello e nel muro del Sochers, promettendo velocità di punta superiori ai 130 km/h.\n\nLa squadra italiana arriva al cancelletto con ottime indicazioni raccolte nelle prove cronometrate e una preparazione specifica sui tratti di scorrimento finale verso il parterre di Santa Cristina.',
      },
    ],
    contextNotes: [],
  },
  {
    id: 'ghiacciai-alpini-2026-monitoraggio',
    format: 'deep-dive',
    title:
      'Ghiacciai alpini 2026: i dati della campagna glaciologica e le nuove stazioni di monitoraggio',
    summary:
      'Una rete di sensori autonomi ad alta quota tra Piemonte, Valle d’Aosta e Lombardia consente ora di misurare in tempo reale fusione, portata idrica e stabilità dei versanti periglaciali.',
    coverImage: '/src/assets/images/journalism_alpine_glacier_1797013027980.jpg',
    coverCaption:
      'Stazione meteorologica ad alimentazione solare installata sulla morena glaciale sopra i 3.000 metri in Valle d’Aosta.',
    tags: ['Scienza', 'Attualità'],
    localTags: ['Italia', 'Torino'],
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
    sources: [
      {
        id: 'src-g1',
        label: 'Comitato Glaciologico Italiano — Campagna 2026',
        url: 'https://www.glaciologia.it',
      },
      {
        id: 'src-g2',
        label: 'Fondazione Montagna Sicura — Bollettino open data',
        url: 'https://www.fondazionemontagnasicura.org',
      },
    ],
    sourceTrustCount: 44,
    sourceFlagCount: 0,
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
    contextNotes: [],
  },
];
