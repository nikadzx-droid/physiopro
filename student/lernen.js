// PhysioPro Student – Lerninhalte Anatomie & Physiologie (Grundlagen für die Ausbildung)
// Jede Karte: v = Vorderseite (Frage), r = Rückseite (Antwort). Normwerte sind Richtwerte; Schulen nutzen teils leicht abweichende Tabellen.
window.ST_LERNEN = [
  {
    id: 'grundlagen', bereich: 'Anatomie', titel: 'Grundlagen & Richtungen',
    kurz: 'Lagebezeichnungen, Körperebenen, Achsen und die Neutral-Null-Methode.',
    text: [
      'Lage- und Richtungsbezeichnungen beschreiben, wo eine Struktur im Verhältnis zu einer anderen liegt. Sie gelten immer für die anatomische Grundstellung: aufrechter Stand, Blick nach vorn, Arme hängen, Handflächen nach vorn.',
      'Bewegungen finden in drei Ebenen um drei Achsen statt. Flexion und Extension laufen in der Sagittalebene, Ab- und Adduktion in der Frontalebene, Rotationen in der Transversalebene.'
    ],
    karten: [
      { v: 'Was bedeutet „proximal“ und „distal“?', r: 'Proximal: rumpfnah bzw. näher am Ursprung einer Extremität. Distal: rumpffern, weiter vom Ursprung entfernt.' },
      { v: 'Was bedeuten „ventral“ und „dorsal“?', r: 'Ventral: bauchwärts (vorn). Dorsal: rückenwärts (hinten).' },
      { v: 'Was bedeuten „kranial“ und „kaudal“?', r: 'Kranial: kopfwärts. Kaudal: steißwärts (fußwärts am Rumpf).' },
      { v: 'Was bedeuten „medial“ und „lateral“?', r: 'Medial: zur Körpermitte hin. Lateral: seitlich, von der Mitte weg.' },
      { v: 'Welche drei Körperebenen gibt es?', r: 'Sagittalebene (teilt in rechts/links), Frontalebene (vorn/hinten) und Transversalebene (oben/unten).' },
      { v: 'In welcher Ebene finden Flexion und Extension statt?', r: 'In der Sagittalebene, um eine frontotransversale (frontale) Achse.' },
      { v: 'In welcher Ebene finden Abduktion und Adduktion statt?', r: 'In der Frontalebene, um eine sagittotransversale (sagittale) Achse.' },
      { v: 'In welcher Ebene finden Rotationen statt?', r: 'In der Transversalebene, um eine longitudinale Achse.' },
      { v: 'Was ist die Ausgangsstellung der Neutral-Null-Methode?', r: 'Aufrechter Stand, Blick geradeaus, Arme hängen seitlich, Daumen zeigen nach vorn, Füße parallel. Alle Gelenke stehen in 0°.' },
      { v: 'Wie notiert man nach der Neutral-Null-Methode z. B. Knie 140/0/5?', r: 'Drei Werte: Bewegung weg vom Körper bzw. Extension, Nullstellung, Gegenbewegung. Wird die 0 nicht erreicht, steht sie außen (z. B. 0/10/120 = Streckdefizit 10°).' }
    ]
  },
  {
    id: 'gelenke', bereich: 'Anatomie', titel: 'Knochen & Gelenke',
    kurz: 'Gelenkarten, Freiheitsgrade, Aufbau eines echten Gelenks und Röhrenknochens.',
    text: [
      'Man unterscheidet unechte Gelenke (Synarthrosen, Knochen durch Gewebe verbunden) und echte Gelenke (Diarthrosen) mit Gelenkspalt, Kapsel und Synovia.',
      'Die Form der Gelenkflächen bestimmt die Freiheitsgrade: Scharnier- und Zapfengelenke haben einen, Ellipsoid- und Sattelgelenke zwei, Kugelgelenke drei.'
    ],
    karten: [
      { v: 'Welche Arten unechter Gelenke (Synarthrosen) gibt es?', r: 'Syndesmose (Bandhaft), Synchondrose (Knorpelhaft) und Synostose (Knochenhaft).' },
      { v: 'Woraus besteht ein echtes Gelenk (Diarthrose)?', r: 'Gelenkflächen mit hyalinem Knorpel, Gelenkkapsel (Membrana fibrosa und Membrana synovialis), Gelenkhöhle mit Synovia; oft Bänder, ggf. Menisken/Disci.' },
      { v: 'Nenne Beispiele für Kugelgelenke. Wie viele Freiheitsgrade?', r: 'Schultergelenk, Hüftgelenk (Sonderform Nussgelenk). Drei Freiheitsgrade.' },
      { v: 'Nenne Beispiele für Scharniergelenke.', r: 'Humeroulnargelenk, Interphalangealgelenke der Finger und Zehen, oberes Sprunggelenk. Ein Freiheitsgrad.' },
      { v: 'Wo findet man ein Sattelgelenk?', r: 'Daumensattelgelenk (Art. carpometacarpalis pollicis). Zwei Freiheitsgrade.' },
      { v: 'Wo findet man Zapfen- bzw. Radgelenke?', r: 'Proximales und distales Radioulnargelenk, Art. atlantoaxialis mediana. Ein Freiheitsgrad (Rotation).' },
      { v: 'Was ist ein Ellipsoidgelenk? Beispiel?', r: 'Eiförmige Gelenkflächen, zwei Freiheitsgrade. Beispiel: proximales Handgelenk (Art. radiocarpalis).' },
      { v: 'Was besagt die Konvex-Konkav-Regel?', r: 'Bewegt sich der konvexe Gelenkpartner, gleitet er entgegengesetzt zur Bewegungsrichtung des Knochens. Bewegt sich der konkave Partner, gleitet er in dieselbe Richtung.' },
      { v: 'Wie ist ein Röhrenknochen aufgebaut?', r: 'Diaphyse (Schaft) mit Markhöhle, Metaphysen, Epiphysen (Gelenkenden) mit Spongiosa; außen Kompakta und Periost (Knochenhaut).' }
    ]
  },
  {
    id: 'schulter', bereich: 'Anatomie', titel: 'Schulter',
    kurz: 'Gelenke des Schultergürtels, Rotatorenmanschette, wichtige Nerven.',
    text: [
      'Der Schulterkomplex besteht aus dem Glenohumeralgelenk, dem Akromioklavikular- und Sternoklavikulargelenk sowie den funktionellen Verbindungen subakromialer Raum und Schulterblatt-Thorax-Gleitfläche.',
      'Die Rotatorenmanschette zentriert den Humeruskopf in der flachen Pfanne. Für volle Elevation muss das Schulterblatt mitrotieren (skapulohumeraler Rhythmus).'
    ],
    karten: [
      { v: 'Welche Gelenke gehören zum Schulterkomplex?', r: 'Art. glenohumeralis, Art. acromioclavicularis, Art. sternoclavicularis; funktionell: subakromiales Nebengelenk und skapulothorakale Gleitfläche.' },
      { v: 'Welche Muskeln bilden die Rotatorenmanschette?', r: 'M. supraspinatus, M. infraspinatus, M. teres minor, M. subscapularis.' },
      { v: 'Funktion und Innervation des M. supraspinatus?', r: 'Abduktion (v. a. Einleitung) und Zentrierung des Humeruskopfes. N. suprascapularis.' },
      { v: 'Funktion und Innervation des M. infraspinatus und M. teres minor?', r: 'Außenrotation. M. infraspinatus: N. suprascapularis; M. teres minor: N. axillaris.' },
      { v: 'Funktion und Innervation des M. subscapularis?', r: 'Innenrotation, Zentrierung des Humeruskopfes. Nn. subscapulares.' },
      { v: 'Welcher Nerv versorgt den M. deltoideus?', r: 'N. axillaris.' },
      { v: 'Was passiert bei Ausfall des M. serratus anterior?', r: 'Scapula alata (abstehendes Schulterblatt), Elevation erschwert. Innervation: N. thoracicus longus.' },
      { v: 'Was ist der skapulohumerale Rhythmus?', r: 'Bei der Abduktion bewegen sich Glenohumeralgelenk und Schulterblatt etwa im Verhältnis 2:1 (z. B. 120° : 60° bei 180° Gesamtbewegung).' },
      { v: 'Was ist ein „Painful Arc“?', r: 'Schmerz bei aktiver Abduktion etwa zwischen 60° und 120°, Hinweis auf eine subakromiale Problematik.' },
      { v: 'Richtwerte Schulter (Neutral-Null): Flexion/Extension und Abduktion/Adduktion?', r: 'Flexion/Extension ca. 150–170/0/40. Abduktion/Adduktion ca. 180/0/20–40.' }
    ]
  },
  {
    id: 'arm', bereich: 'Anatomie', titel: 'Ellenbogen & Hand',
    kurz: 'Gelenke des Ellenbogens, Beuger und Strecker, Handwurzel und Armnerven.',
    text: [
      'Der Ellenbogen ist ein zusammengesetztes Gelenk aus drei Teilgelenken in einer Kapsel. Er ermöglicht Flexion/Extension und zusammen mit dem distalen Radioulnargelenk Pronation/Supination.',
      'Typische Handstellungen nach Nervenläsionen gehören zum Prüfungswissen: Fallhand (N. radialis), Schwurhand (N. medianus), Krallenhand (N. ulnaris).'
    ],
    karten: [
      { v: 'Aus welchen Teilgelenken besteht das Ellenbogengelenk?', r: 'Art. humeroulnaris, Art. humeroradialis, Art. radioulnaris proximalis.' },
      { v: 'Welche Muskeln beugen den Ellenbogen hauptsächlich?', r: 'M. biceps brachii, M. brachialis, M. brachioradialis.' },
      { v: 'Funktion und Innervation des M. biceps brachii?', r: 'Ellenbogenflexion und kräftigster Supinator (bei gebeugtem Ellenbogen). N. musculocutaneus.' },
      { v: 'Funktion und Innervation des M. triceps brachii?', r: 'Ellenbogenextension (Caput longum auch Schulterextension/-adduktion). N. radialis.' },
      { v: 'Was verläuft durch den Karpaltunnel?', r: 'N. medianus und 9 Sehnen: 4 × M. flexor digitorum superficialis, 4 × M. flexor digitorum profundus, M. flexor pollicis longus.' },
      { v: 'Welche Nervenläsion führt zur Fallhand?', r: 'Läsion des N. radialis (Ausfall der Hand- und Fingerstrecker).' },
      { v: 'Welche Nervenläsion führt zur Schwurhand?', r: 'Proximale Läsion des N. medianus (Faustschluss: Daumen, Zeige- und z. T. Mittelfinger bleiben gestreckt).' },
      { v: 'Welche Nervenläsion führt zur Krallenhand?', r: 'Läsion des N. ulnaris (Ausfall der Mm. interossei und lumbricales III/IV).' },
      { v: 'Nenne die proximale Reihe der Handwurzelknochen (von radial).', r: 'Os scaphoideum, Os lunatum, Os triquetrum, Os pisiforme.' },
      { v: 'Nenne die distale Reihe der Handwurzelknochen (von radial).', r: 'Os trapezium, Os trapezoideum, Os capitatum, Os hamatum.' }
    ]
  },
  {
    id: 'ws', bereich: 'Anatomie', titel: 'Wirbelsäule',
    kurz: 'Abschnitte, Krümmungen, Bandscheibe, Bänder und Kennmuskeln.',
    text: [
      'Die Wirbelsäule hat 7 Hals-, 12 Brust- und 5 Lendenwirbel, dazu Kreuz- und Steißbein. Die doppelte S-Form federt Stöße ab.',
      'Kennmuskeln und Reflexe helfen, eine Nervenwurzel zuzuordnen. Ausfälle immer im Seitenvergleich und zusammen mit Dermatom und Reflex beurteilen.'
    ],
    karten: [
      { v: 'Wie viele Wirbel hat jeder Abschnitt der Wirbelsäule?', r: '7 Halswirbel, 12 Brustwirbel, 5 Lendenwirbel; Kreuzbein (5 verschmolzene Wirbel), Steißbein (3–5 kleine Wirbel).' },
      { v: 'Welche physiologischen Krümmungen hat die Wirbelsäule?', r: 'Halslordose, Brustkyphose, Lendenlordose, Sakralkyphose.' },
      { v: 'Wie ist eine Bandscheibe aufgebaut?', r: 'Außen der Faserring (Anulus fibrosus), innen der Gallertkern (Nucleus pulposus); oben und unten knorpelige Deckplatten.' },
      { v: 'In welche Richtung tritt ein Bandscheibenvorfall meist aus?', r: 'Dorsolateral, weil das Lig. longitudinale posterius in der Mitte stärker ist als seitlich.' },
      { v: 'Welche Bewegung begrenzt das Lig. longitudinale anterius?', r: 'Die Extension (Überstreckung) der Wirbelsäule.' },
      { v: 'Was ist besonders an Atlas und Axis?', r: 'Der Atlas (C1) hat keinen Wirbelkörper; der Axis (C2) hat den Dens. Im Atlantoaxialgelenk findet etwa die Hälfte der HWS-Rotation statt.' },
      { v: 'Welche Bewegung ist in der LWS wegen der Facettenausrichtung eingeschränkt?', r: 'Die Rotation; die Facetten stehen überwiegend sagittal, Flexion und Extension sind gut möglich.' },
      { v: 'Kennmuskel und Reflex der Wurzel L4?', r: 'M. quadriceps femoris (auch M. tibialis anterior); Patellarsehnenreflex (L3/L4).' },
      { v: 'Kennmuskel der Wurzel L5?', r: 'M. extensor hallucis longus (Großzehenhebung), auch M. gluteus medius. Kein verlässlicher Standardreflex.' },
      { v: 'Kennmuskel und Reflex der Wurzel S1?', r: 'M. triceps surae (Zehenstand), Mm. peronei; Achillessehnenreflex.' }
    ]
  },
  {
    id: 'huefteknie', bereich: 'Anatomie', titel: 'Hüfte & Knie',
    kurz: 'Hüftmuskeln, Kniebänder, Menisken und typische Tests.',
    text: [
      'Das Hüftgelenk ist ein Nussgelenk: Die tiefe Pfanne umgreift den Kopf über den Äquator hinaus. Die Abduktoren stabilisieren das Becken im Einbeinstand.',
      'Das Knie wird vor allem durch Bänder, Menisken und Muskulatur gesichert. Kreuzbänder steuern die Translation von Tibia und Femur zueinander.'
    ],
    karten: [
      { v: 'Welcher Gelenktyp ist das Hüftgelenk?', r: 'Nussgelenk, eine Sonderform des Kugelgelenks (die Pfanne umgreift den Kopf über den Äquator hinaus).' },
      { v: 'Funktion und Innervation des M. gluteus medius?', r: 'Abduktion, Stabilisierung des Beckens im Einbeinstand. N. gluteus superior.' },
      { v: 'Was ist das Trendelenburg-Zeichen?', r: 'Im Einbeinstand sinkt das Becken zur Spielbeinseite ab – Hinweis auf eine Insuffizienz der Hüftabduktoren des Standbeins.' },
      { v: 'Welcher ist der stärkste Hüftbeuger? Innervation?', r: 'M. iliopsoas. Plexus lumbalis / N. femoralis.' },
      { v: 'Welche Funktion hat das vordere Kreuzband (VKB)?', r: 'Es verhindert die Ventralverschiebung der Tibia gegenüber dem Femur und begrenzt Rotation. Tests: Lachman-Test, vordere Schublade.' },
      { v: 'Was ist die Schlussrotation des Kniegelenks?', r: 'Außenrotation der Tibia in den letzten Graden der Extension; sie verriegelt und stabilisiert das Knie in Streckung.' },
      { v: 'Funktion und Innervation des M. quadriceps femoris?', r: 'Knieextension; der M. rectus femoris beugt zusätzlich die Hüfte. N. femoralis.' },
      { v: 'Welche Muskeln bilden den Pes anserinus superficialis?', r: 'M. sartorius, M. gracilis, M. semitendinosus.' },
      { v: 'Was ist die „Unhappy Triad“?', r: 'Kombinierte Verletzung von vorderem Kreuzband, Innenband und Innenmeniskus.' }
    ]
  },
  {
    id: 'fuss', bereich: 'Anatomie', titel: 'Sprunggelenk & Fuß',
    kurz: 'OSG und USG, Bänder, Fußgewölbe und typische Verletzungen.',
    text: [
      'Das obere Sprunggelenk (OSG) ermöglicht Dorsalextension und Plantarflexion, das untere (USG) vor allem Inversion und Eversion.',
      'Das häufigste Trauma ist das Supinationstrauma mit Verletzung der lateralen Bänder. Die Ottawa Ankle Rules helfen bei der Frage, ob geröntgt werden muss.'
    ],
    karten: [
      { v: 'Welche Bewegungen finden im OSG statt?', r: 'Dorsalextension und Plantarflexion.' },
      { v: 'Welche Bewegungen finden im USG statt?', r: 'Inversion und Eversion (Anteile von Supination und Pronation).' },
      { v: 'Welches Band reißt beim Supinationstrauma am häufigsten?', r: 'Das Lig. talofibulare anterius.' },
      { v: 'Welcher Muskel setzt an der Achillessehne an? Welcher Test prüft eine Ruptur?', r: 'M. triceps surae (M. gastrocnemius und M. soleus). Thompson-Test.' },
      { v: 'Funktion und Innervation des M. tibialis anterior?', r: 'Dorsalextension und Supination des Fußes. N. fibularis (peroneus) profundus.' },
      { v: 'Welche Muskeln verspannen das Fußgewölbe aktiv besonders?', r: 'Unter anderem M. tibialis posterior und M. fibularis (peroneus) longus („Steigbügel“), dazu die kurzen Fußmuskeln.' },
      { v: 'Was besagen die Ottawa Ankle Rules?', r: 'Röntgen bei Knöchelschmerz plus Druckschmerz an Hinterkante/Spitze eines Malleolus (distale 6 cm), an der Basis Metatarsale V oder am Os naviculare, oder wenn 4 Schritte nicht möglich sind.' },
      { v: 'Welche Nervenläsion führt zum Fallfuß (Steppergang)?', r: 'Läsion des N. fibularis (peroneus) communis bzw. profundus.' }
    ]
  },
  {
    id: 'nerven', bereich: 'Anatomie', titel: 'Peripheres Nervensystem',
    kurz: 'Plexus, große Nerven, Dermatom und Myotom, 1. und 2. Motoneuron.',
    text: [
      'Die Spinalnerven bilden an Arm und Bein Geflechte (Plexus), aus denen die peripheren Nerven hervorgehen.',
      'Für die Befundung wichtig: Läsionen des 1. Motoneurons (zentral) und des 2. Motoneurons (peripher) zeigen unterschiedliche Zeichen.'
    ],
    karten: [
      { v: 'Aus welchen Segmenten entsteht der Plexus brachialis?', r: 'C5 bis Th1.' },
      { v: 'Aus welchen Segmenten entstehen Plexus lumbalis und Plexus sacralis?', r: 'Plexus lumbalis etwa Th12–L4, Plexus sacralis etwa L4–S4.' },
      { v: 'In welche Nerven teilt sich der N. ischiadicus?', r: 'In den N. tibialis und den N. fibularis (peroneus) communis, meist oberhalb der Kniekehle.' },
      { v: 'Was ist ein Dermatom, was ein Myotom?', r: 'Dermatom: Hautareal, das von einer Spinalnervenwurzel versorgt wird. Myotom: Muskeln, die von einem Segment versorgt werden.' },
      { v: 'Zeichen einer Läsion des 1. Motoneurons?', r: 'Spastische Parese, gesteigerte Muskeleigenreflexe, Pyramidenbahnzeichen (z. B. Babinski), kaum Atrophie.' },
      { v: 'Zeichen einer Läsion des 2. Motoneurons?', r: 'Schlaffe Parese, abgeschwächte oder fehlende Reflexe, Muskelatrophie, ggf. Faszikulationen.' },
      { v: 'Welche Ausfälle zeigt eine Läsion des N. femoralis?', r: 'Schwäche der Kniestreckung (und Hüftbeugung), abgeschwächter Patellarsehnenreflex, Sensibilitätsstörung an der Oberschenkelvorderseite/Unterschenkelinnenseite.' },
      { v: 'Sympathikus und Parasympathikus – Grundfunktion?', r: 'Sympathikus: Leistung und Stress („fight or flight“). Parasympathikus: Erholung und Verdauung („rest and digest“).' }
    ]
  },
  {
    id: 'muskel', bereich: 'Physiologie', titel: 'Muskelphysiologie',
    kurz: 'Sarkomer, Gleitfilamente, Kontraktionsformen, Fasertypen und Rezeptoren.',
    text: [
      'Die Kontraktion entsteht, wenn sich Aktin- und Myosinfilamente ineinanderschieben. Calcium gibt die Bindungsstellen frei, ATP liefert die Energie.',
      'Muskelspindeln und Golgi-Sehnenorgane melden Länge und Spannung an das Rückenmark und sind Grundlage vieler Techniken (z. B. Dehnen, PNF).'
    ],
    karten: [
      { v: 'Was ist die kleinste kontraktile Einheit des Muskels?', r: 'Das Sarkomer (von Z-Scheibe zu Z-Scheibe).' },
      { v: 'Was besagt die Gleitfilamenttheorie?', r: 'Aktin gleitet zwischen die Myosinfilamente, das Sarkomer verkürzt sich; die Filamente selbst bleiben gleich lang.' },
      { v: 'Welche Rolle spielt Calcium bei der Kontraktion?', r: 'Calcium bindet an Troponin; dadurch verschiebt sich Tropomyosin und gibt die Myosin-Bindungsstellen am Aktin frei.' },
      { v: 'Wofür braucht der Muskel ATP?', r: 'Für den Kraftschlag des Myosinkopfs und zum Lösen des Myosinkopfs vom Aktin (ohne ATP: Totenstarre). Außerdem für die Calciumpumpe.' },
      { v: 'Welche Kontraktionsformen gibt es?', r: 'Konzentrisch (verkürzend), exzentrisch (verlängernd, bremsend), isometrisch (statisch) und auxotonisch (Länge und Spannung ändern sich).' },
      { v: 'Unterschied Typ-I- und Typ-II-Fasern?', r: 'Typ I: langsam, oxidativ, ermüdungsresistent (Ausdauer). Typ II: schnell, eher glykolytisch, kraftvoll, schneller ermüdbar.' },
      { v: 'Was ist eine motorische Einheit?', r: 'Ein Alpha-Motoneuron mit allen Muskelfasern, die es innerviert.' },
      { v: 'Was messen Muskelspindel und Golgi-Sehnenorgan?', r: 'Muskelspindel: Länge und Dehnungsgeschwindigkeit. Golgi-Sehnenorgan: Spannung; es hemmt den eigenen Muskel (autogene Hemmung).' },
      { v: 'Was ist reziproke Hemmung?', r: 'Wird der Agonist aktiviert, wird der Antagonist reflektorisch gehemmt.' }
    ]
  },
  {
    id: 'herz', bereich: 'Physiologie', titel: 'Herz & Kreislauf',
    kurz: 'Normwerte, Erregungsleitung, Belastungssteuerung und Warnzeichen.',
    text: [
      'Herzfrequenz, Blutdruck und subjektives Belastungsempfinden sind die wichtigsten Größen, um Belastung in der Therapie zu steuern.',
      'Zeichen einer Thrombose oder Kreislaufinstabilität sind Warnzeichen: Behandlung unterbrechen und ärztlich abklären lassen.'
    ],
    karten: [
      { v: 'Normaler Ruhepuls bei Erwachsenen?', r: 'Etwa 60–100 Schläge pro Minute, häufig 60–80. Trainierte oft darunter.' },
      { v: 'Ab wann spricht man von Hypertonie?', r: 'Ab 140/90 mmHg (Praxismessung). Optimal: unter 120/80 mmHg.' },
      { v: 'Wie berechnet man das Herzzeitvolumen?', r: 'Schlagvolumen × Herzfrequenz; in Ruhe etwa 5 Liter pro Minute.' },
      { v: 'Faustformel für die maximale Herzfrequenz?', r: '220 minus Lebensalter – nur eine grobe Schätzung mit großer Streuung.' },
      { v: 'Wie läuft die Erregungsleitung im Herzen?', r: 'Sinusknoten → AV-Knoten → His-Bündel → Tawara-Schenkel → Purkinje-Fasern.' },
      { v: 'Was misst die Borg-Skala?', r: 'Das subjektive Belastungsempfinden, klassisch von 6 bis 20 (oder als CR-10-Skala von 0 bis 10).' },
      { v: 'Welche Zeichen sprechen für eine tiefe Beinvenenthrombose?', r: 'Einseitige Schwellung, Schmerz (v. a. Wade), Überwärmung, Rötung/Glanzhaut. Sofort ärztlich abklären lassen; keine Mobilisation gegen ärztliche Anweisung.' },
      { v: 'Was ist eine orthostatische Hypotonie?', r: 'Blutdruckabfall nach dem Aufstehen (systolisch um mindestens 20 mmHg oder diastolisch um mindestens 10 mmHg innerhalb von 3 Minuten), oft mit Schwindel.' }
    ]
  },
  {
    id: 'atmung', bereich: 'Physiologie', titel: 'Atmung',
    kurz: 'Atemmuskeln, Lungenvolumina, obstruktiv vs. restriktiv, Atemtechniken.',
    text: [
      'Die Einatmung ist aktiv, vor allem durch das Zwerchfell. Die Ausatmung in Ruhe ist passiv durch elastische Rückstellkräfte.',
      'In der Atemtherapie unterscheidet man obstruktive Störungen (Atemwege verengt) und restriktive Störungen (Lunge kann sich nicht ausreichend ausdehnen).'
    ],
    karten: [
      { v: 'Normale Atemfrequenz eines Erwachsenen in Ruhe?', r: 'Etwa 12–16 (bis 20) Atemzüge pro Minute.' },
      { v: 'Welcher ist der wichtigste Einatemmuskel? Innervation?', r: 'Das Zwerchfell (Diaphragma). N. phrenicus (C3–C5).' },
      { v: 'Nenne Atemhilfsmuskeln der Einatmung.', r: 'Mm. scaleni, M. sternocleidomastoideus, M. pectoralis major und minor, M. serratus posterior superior.' },
      { v: 'Ist die Ausatmung in Ruhe aktiv oder passiv?', r: 'Passiv, durch die elastischen Rückstellkräfte von Lunge und Thorax.' },
      { v: 'Was ist die Vitalkapazität?', r: 'Das Volumen, das nach maximaler Einatmung maximal ausgeatmet werden kann (Atemzugvolumen + inspiratorisches + exspiratorisches Reservevolumen), etwa 4–5 Liter.' },
      { v: 'Unterschied obstruktive und restriktive Ventilationsstörung?', r: 'Obstruktiv: FEV1/FVC (Tiffeneau-Index) vermindert, z. B. Asthma, COPD. Restriktiv: Lungenvolumina vermindert, z. B. Lungenfibrose.' },
      { v: 'Was bewirkt die Lippenbremse?', r: 'Ausatmen gegen locker aufeinanderliegende Lippen erzeugt Gegendruck, der das Kollabieren der Bronchien (z. B. bei COPD) verringert.' },
      { v: 'Normale Sauerstoffsättigung (SpO2) bei Gesunden?', r: 'Etwa 95–99 %. Bei COPD gelten oft individuell niedrigere Zielwerte nach ärztlicher Vorgabe.' }
    ]
  },
  {
    id: 'neuro', bereich: 'Physiologie', titel: 'Neurophysiologie & Schmerz',
    kurz: 'Membranpotential, Reflexe, Nozizeption und Gate-Control.',
    text: [
      'Nervenzellen leiten Informationen über Aktionspotentiale weiter. Myelinisierte Fasern leiten durch saltatorische Erregungsleitung schneller.',
      'Schmerz ist mehr als Nozizeption: Er wird im Nervensystem verarbeitet und kann gehemmt oder verstärkt werden.'
    ],
    karten: [
      { v: 'Wie hoch ist das Ruhemembranpotential einer Nervenzelle?', r: 'Etwa −70 mV.' },
      { v: 'Welche Phasen hat ein Aktionspotential?', r: 'Depolarisation (Na⁺-Einstrom), Repolarisation (K⁺-Ausstrom), Nachhyperpolarisation.' },
      { v: 'Was ist saltatorische Erregungsleitung?', r: 'Bei myelinisierten Fasern springt die Erregung von Ranvier-Schnürring zu Ranvier-Schnürring – deutlich schneller als bei marklosen Fasern.' },
      { v: 'Nenne ein Beispiel für einen Eigenreflex.', r: 'Patellarsehnenreflex (monosynaptischer Muskeleigenreflex: Rezeptor und Erfolgsorgan im selben Muskel).' },
      { v: 'Nenne ein Beispiel für einen Fremdreflex.', r: 'Fluchtreflex oder Bauchhautreflex (polysynaptisch, Rezeptor und Erfolgsorgan in verschiedenen Organen).' },
      { v: 'Über welche Fasern wird Schmerz weitergeleitet?', r: 'Aδ-Fasern (schnell, hell, gut lokalisierbar) und C-Fasern (langsam, dumpf, brennend).' },
      { v: 'Was besagt die Gate-Control-Theorie?', r: 'Die Aktivierung dicker Aβ-Fasern (z. B. Reiben, TENS) kann die Weiterleitung von Schmerzsignalen im Hinterhorn des Rückenmarks hemmen.' },
      { v: 'Was ist Propriozeption? Welche Rezeptoren sind beteiligt?', r: 'Wahrnehmung von Lage, Bewegung und Kraft des Körpers. Muskelspindeln, Golgi-Sehnenorgane, Gelenk- und Hautrezeptoren.' }
    ]
  },
  {
    id: 'heilung', bereich: 'Physiologie', titel: 'Wundheilung & Training',
    kurz: 'Heilungsphasen, Entzündungszeichen, Belastung und Trainingsprinzipien.',
    text: [
      'Bindegewebe heilt in Phasen. Die Belastung in der Therapie richtet sich danach: anfangs schützen, dann dosiert und zunehmend belasten.',
      'Training wirkt nur, wenn der Reiz passend dosiert ist und genug Erholung folgt (Superkompensation).'
    ],
    karten: [
      { v: 'Welche Phasen der Wundheilung gibt es (Richtwerte)?', r: 'Entzündungsphase (ca. Tag 0–5), Proliferationsphase (ca. Tag 5–21), Konsolidierungsphase (ca. Tag 21–60), Organisations-/Umbauphase (ca. Tag 60–360).' },
      { v: 'Welches sind die fünf Kardinalzeichen einer Entzündung?', r: 'Rubor (Rötung), Calor (Wärme), Tumor (Schwellung), Dolor (Schmerz), Functio laesa (eingeschränkte Funktion).' },
      { v: 'Welches Kollagen wird zuerst gebildet, welches später?', r: 'Zuerst Kollagen Typ III (wenig belastbar), im Umbau zunehmend Kollagen Typ I (zugfest).' },
      { v: 'Warum ist dosierte Belastung in der Proliferationsphase wichtig?', r: 'Mechanische Reize richten die neuen Kollagenfasern in Belastungsrichtung aus und verbessern die Belastbarkeit des Gewebes.' },
      { v: 'Was ist Superkompensation?', r: 'Nach einer Belastung und ausreichender Erholung steigt die Leistungsfähigkeit vorübergehend über das Ausgangsniveau.' },
      { v: 'Welche Belastungsnormative gibt es?', r: 'Reizintensität, Reizdauer, Reizumfang, Reizdichte und Trainingshäufigkeit.' },
      { v: 'Typische Parameter für Hypertrophietraining?', r: 'Etwa 6–12 Wiederholungen, 3–5 Sätze, ca. 70–85 % der Maximalkraft, Pausen 1–3 Minuten.' },
      { v: 'Wofür steht PECH? Was empfiehlt man heute oft stattdessen?', r: 'Pause, Eis, Compression, Hochlagern. Heute oft PEACE & LOVE: anfangs schützen, danach frühe, schmerzgesteuerte Belastung und Bewegung.' }
    ]
  }
];
