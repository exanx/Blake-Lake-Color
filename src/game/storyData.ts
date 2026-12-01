import {
  ChapterCardData,
  DifficultyMode,
  EndingId,
  GameSettings,
  NoteRecord,
  TouchControlMode,
  ZoneId,
} from './types';

export const TOUCH_MODE_ORDER: TouchControlMode[] = ['auto', 'on', 'off'];

export function normalizeTouchControls(value: unknown): TouchControlMode {
  return value === 'on' || value === 'off' ? value : 'auto';
}

export const DIFFICULTY_ORDER: DifficultyMode[] = ['easy', 'normal', 'hard'];

export const DIFFICULTY_CONFIG: Record<
  DifficultyMode,
  {
    label: string;
    shortDesc: string;
    batteryDrainMult: number;
    sanityDropMult: number;
  }
> = {
  easy: {
    label: 'Easy',
    shortDesc: '1.0x slow drain & gentle sanity loss',
    batteryDrainMult: 1.0,
    sanityDropMult: 1.0,
  },
  normal: {
    label: 'Normal',
    shortDesc: '1.5x faster battery drain & sanity drop',
    batteryDrainMult: 1.5,
    sanityDropMult: 1.5,
  },
  hard: {
    label: 'Hard',
    shortDesc: '2.2x harsh battery drain & sanity drop',
    batteryDrainMult: 2.2,
    sanityDropMult: 2.2,
  },
};

export function normalizeDifficulty(value: unknown): DifficultyMode {
  return value === 'normal' || value === 'hard' ? value : 'easy';
}

export const ZONE_METADATA: Record<
  ZoneId,
  { title: string; subtitle: string; tapeMarker: string }
> = {
  reception: {
    title: 'Main Reception & Isolation Ward',
    subtitle: 'Ground Floor Lobby · 23:14',
    tapeMarker: 'BETA-1 // RECEPTION',
  },
  cells: {
    title: 'Patient Detention Block ("The Cells")',
    subtitle: 'West Detention Annex · 23:24',
    tapeMarker: 'BETA-1 // THE CELLS',
  },
  infirmary: {
    title: 'St. Jude Large Infirmary Ward',
    subtitle: 'East Patient Annex · 23:32',
    tapeMarker: 'BETA-1 // INFIRMARY',
  },
  second_floor: {
    title: 'Second Floor: Offices, Wards & Lab',
    subtitle: 'Upper Administration & Secret Wing · 23:40',
    tapeMarker: 'BETA-1 // LEVEL 2',
  },
  attic: {
    title: 'Concealed Rafters & Clock Loft Attic',
    subtitle: 'Roofline Crawlspace & 1954 Archive · 23:46',
    tapeMarker: 'BETA-1 // ATTIC LOFT',
  },
  hydrotherapy: {
    title: 'Hydrotherapy & Observation Wing',
    subtitle: 'Clinical Sub-Level · 23:52',
    tapeMarker: 'BETA-1 // HYDRO',
  },
  basement: {
    title: 'Flooded Sub-Basement & Boilers',
    subtitle: 'Sub-Lake Level · 00:02',
    tapeMarker: 'BETA-1 // BOILER',
  },
  vault: {
    title: 'CCTV Security & Screening Room',
    subtitle: 'Deep Archive · 00:12',
    tapeMarker: 'BETA-1 // CCTV',
  },
  sewer: {
    title: 'Flooded Storm Sewer Culvert',
    subtitle: 'Subterranean Outfall · 00:19',
    tapeMarker: 'BETA-1 // SEWER DRAIN',
  },
};

export const CHAPTER_CARDS: Record<ZoneId, ChapterCardData> = {
  reception: {
    number: 'Chapter I',
    title: 'Locked Inside',
    subtitle: 'Main Reception & Isolation Ward · 23:14',
  },
  cells: {
    number: 'Chapter II',
    title: 'Iron & Bars',
    subtitle: 'Patient Detention Block ("The Cells") · 23:24',
  },
  infirmary: {
    number: 'Chapter III',
    title: 'Fourteen Beds',
    subtitle: 'St. Jude Large Infirmary · 23:32',
  },
  second_floor: {
    number: 'Chapter IV',
    title: 'Executive Silence',
    subtitle: 'Second Floor Offices & Hidden Lab · 23:40',
  },
  attic: {
    number: 'Chapter IV-B',
    title: 'Under the Rafters',
    subtitle: 'Concealed Sanatorium Attic & Clock Loft · 23:46',
  },
  hydrotherapy: {
    number: 'Chapter V',
    title: 'Immersion',
    subtitle: 'Hydrotherapy & Observation Wing · 23:52',
  },
  basement: {
    number: 'Chapter VI',
    title: 'Below Waterline',
    subtitle: 'Flooded Sub-Basement & Boilers · 00:02',
  },
  vault: {
    number: 'Chapter VII',
    title: 'Incident 408',
    subtitle: 'CCTV Security & Screening Room · 00:12',
  },
  sewer: {
    number: 'Chapter VIII',
    title: 'Below the Drain',
    subtitle: 'Flooded Storm Sewer Culvert · 00:19',
  },
};

export const ENDINGS: Record<
  EndingId,
  { code: string; label: string; title: string; epilogue: string }
> = {
  witness: {
    code: 'ENDING 1 OF 2',
    label: 'Witness Ending · Escaped Blacklake',
    title: 'Case File Closed: Blacklake',
    epilogue:
      'Climbing out of the flooded storm sewer culvert with his Sony Betamovie recording of Incident 408 and recovered case records intact, Officer Matthew Riverston delivered the Betamax evidence directly to state investigators. A multi-agency raid sealed Blacklake Sanatorium permanently, exposing the illegal 1981 Compound 408 experiments and documenting the fate of all four missing investigators.',
  },
  bad_death: {
    code: 'ENDING 2 OF 2',
    label: 'Bad Ending · Lost Below',
    title: 'Signal Lost Below',
    epilogue:
      'Overwhelmed in the flooded darkness beneath Blacklake Sanatorium before reaching the outfall shaft, Officer Matthew Riverston dropped his Sony Betamovie into the black runoff water as the Betamax transport ground to a stop.',
  },
};

export const NOTES: NoteRecord[] = [
  {
    id: 'note_02',
    code: 'CASE-01',
    title: 'Main Lobby Investigation Note',
    author: 'Jane Aurelia (Investigator)',
    date: 'Jul 13, 1986 · 01:24',
    zone: 'reception',
    body: [
      'Mark and I breached Main Reception while Charles and Luke went west into the detention block. The exterior lobby doors deadbolted shut behind us—everything past this hall is pitch-dark. Ration spare NiCd cells for your Sony Betamovie halogen lamp (F) instead of burning through Night Vision IR (N).',
      'We need the East Wing Keycard from the padlocked Nurses’ Station to enter St. Jude Infirmary. Check Isolation Cells 101–104 for a brass key, and use your service .38 sparingly (G fires, X reloads).',
    ],
    clueHighlight: 'Search Isolation Cells for Brass Key -> Unlock Nurses’ Station -> East Infirmary',
  },
  {
    id: 'note_03',
    code: 'CASE-02',
    title: 'Mark’s Isolation Corridor Scratchpad',
    author: 'Mark Frost (Team Leader)',
    date: 'Jul 13, 1986 · 01:33',
    zone: 'reception',
    body: [
      'Spotted the Brass Wing Key wedged beneath the mattress inside Isolation Cell 103.',
      'To anyone following us—unlit corridors wear your nerves down fast; once composure drops below 25%, the dark fills with phantom voices and shapes. Stay inside illuminated rooms or slip into an empty steel ward locker with your lamp off to recover.',
    ],
    clueHighlight: 'Brass Wing Key in Cell 103 · Lit rooms & lockers restore sanity (<25% triggers hallucinations)',
  },
  {
    id: 'note_04',
    code: 'CASE-03',
    title: 'Nurses’ Station Power Note',
    author: 'Jane Aurelia (Investigator)',
    date: 'Jul 13, 1986 · 01:41',
    zone: 'reception',
    body: [
      'Pulled the East Wing Keycard off the Nurses’ Station desk. Ceiling transformers east of this lobby have been dead since the 1985 closure—total blackout ahead.',
      'Field note: halogen lamp draws cells slowly, whereas IR Night Vision drains batteries fast. Save IR strictly for reading faded UV wall markings.',
    ],
    clueHighlight: 'Lamp drains slowly · Save fast-draining IR Night Vision for hidden UV wall marks',
  },
  {
    id: 'note_05',
    code: 'CASE-04',
    title: 'Breaker Relay Field Sketch',
    author: 'Charles Baron (Investigator)',
    date: 'Jul 13, 1986 · 02:18',
    zone: 'hydrotherapy',
    body: [
      'Luke and I traced the East Service Lift cabling to the Hydrotherapy breaker box. Tank II leaked into the middle circuit, blowing the main cartridge—you will need a fresh High-Voltage Relay Fuse from the Cells East Supply Cage before these switches carry load.',
      'Once fused, leave Switch I UP (ON), Switch II DOWN (OFF), and Switch III UP (ON). Then enter 0408 on the lift keypad.',
    ],
    clueHighlight: 'Needs Relay Fuse (Cells East Cage) · Breakers: I UP · II DN · III UP · Lift: 0408',
  },
  {
    id: 'note_06',
    code: 'CASE-05',
    title: 'Four-Investigator Field Roster',
    author: 'Mark Frost (Team Leader)',
    date: 'Jul 13, 1986 · 01:08',
    zone: 'hydrotherapy',
    body: [
      'Pair A (Mark Frost & Jane Aurelia): Main Reception, St. Jude Infirmary, Second Floor, and Attic sweep. Pair B (Charles Baron & Luke Thomas): Detention Block ("The Cells"), Hydrotherapy, and Flooded Sub-Basement.',
      'Keep walkie-talkies on Channel 4. Our objective is to reach the deep CCTV Screening Room beneath the boilers and record Dr. Mercer’s sealed Incident 408 evidence reel.',
    ],
    clueHighlight: 'Regroup at the deep CCTV Screening Room beneath the Flooded Sub-Basement.',
  },
  {
    id: 'note_07',
    code: 'CASE-06',
    title: 'Sub-Basement Valve Sequence',
    author: 'Charles Baron (Investigator)',
    date: 'Jul 13, 1986 · 02:32',
    zone: 'basement',
    body: [
      'Power is completely dead down in the Flooded Sub-Basement—you cannot see two feet ahead without the Betamovie lamp or IR.',
      'The heavy hatch to the lower CCTV Screening Room is pressure-locked behind three steam manifolds. Bleed them in strict order: Valve B (North Boiler) -> Valve C (East Sump) -> Valve A (South Trunk).',
    ],
    clueHighlight: 'Drain Sequence: Valve B -> Valve C -> Valve A',
  },
  {
    id: 'note_08',
    code: 'CASE-07',
    title: 'Jane’s Torn Notebook Page',
    author: 'Jane Aurelia (Investigator)',
    date: 'Jul 13, 1986 · 02:56',
    zone: 'basement',
    body: [
      'Charles and Luke vanished down here—all we heard were screams over the walkie-talkies before I found their dropped walkie card in the dark. Something monstrous stepped right out of the boiler shadows in front of them.',
      'I’m racing south to warn Mark before it finds him. If you’re searching after us and panic hits, hide inside the steel maintenance lockers with your lamp OFF.',
    ],
  },
  {
    id: 'note_09',
    code: 'CASE-08',
    title: 'Luke’s Screening Console Note',
    author: 'Luke Thomas (Investigator)',
    date: 'Jul 13, 1986 · 02:26',
    zone: 'vault',
    body: [
      'Made it to the CCTV Security Room briefly before heading back up for Charles. Every ceiling fixture is dead—total blackout until you power up the Central Screening Console.',
      'Threaded the master reel INCIDENT 408 onto the overhead projector—the forced compound injection footage proving what they did to Subject 408. Note: the 1981 transport mechanism jams constantly on eject. If the reel sticks inside the projector, aim your Sony Betamovie straight at the North Wall projection screen to record the feed onto your Betamax cassette, then pry open the East Storm Sewer Service Hatch!',
    ],
    clueHighlight: 'Play Console -> Film Screen with Sony Betamovie -> Drive Mutant back -> Exit East Storm Sewer Hatch.',
  },
  {
    id: 'note_10',
    code: 'MAP-02',
    title: 'Storm Sewer Outfall Map',
    author: 'Blacklake Civil Engineering Survey (1981)',
    date: 'Jul 13, 1986 · 02:29',
    zone: 'basement',
    body: [
      'Annotated utility blueprint found beside the Heavy Steel Crowbar in the Sub-Basement Maintenance Alcove. Pinpoints the bolted Storm Sewer Service Hatch along the east wall of the deep CCTV Screening Room.',
      'Use the Crowbar to pry open the rusted sewer service hatch after surviving the CCTV Screening Room breach, descend into the flooded storm culvert to finish wounded Subject #408, and climb the south exit ladder to reach street level.',
    ],
    schematicLines: [
      'SUB-BASEMENT & CCTV WING -> STORM SEWER OUTFALL',
      '+----------------------------------------------+',
      '|  [SUB-BASEMENT ALCOVE] -> Crowbar + Outfall  |',
      '|           |                                  |',
      '|           v  (Descend to CCTV Screening Rm)  |',
      '|  [EAST SEWER HATCH] -> Rusted Steel Hatch    |',
      '|           |  (Pry Open with Crowbar)        |',
      '|           v                                  |',
      '|  ======= FLOODED CULVERT (-26m -> +26m) ===  |',
      '|  |  [!] Wounded Subject 408 Final Stand   |  |',
      '|  ======= SOUTH MANHOLE SHAFT (+25m) =======  |',
      '|           |  VERTICAL EXIT LADDER            |',
      '|           v                                  |',
      '|  [SURFACE EXTRACTION · WITNESS ENDING]       |',
      '+----------------------------------------------+',
    ],
    clueHighlight: 'Sub-Basement Alcove (Crowbar + Map) -> Pry CCTV East Sewer Hatch -> Kill Subject #408 -> Climb South Ladder.',
  },
  {
    id: 'note_12',
    code: 'CASE-09',
    title: 'Mirrored Corridor Warning',
    author: 'Mark Frost (Team Leader)',
    date: 'Jul 13, 1986 · 01:37',
    zone: 'reception',
    body: [
      'Twice when Jane clicked her lamp off, tall shadows lingered at the far corner of the ward—yet every doorway stood empty when I swung my beam back over.',
      'Keep your halogen beam aimed straight at dark corners whenever your nerves fray; bright light scatters peripheral apparitions, and a .38 round will drop a manifestation fast.',
    ],
    clueHighlight: 'Halogen lamp light & .38 rounds disperse corner stalkers and slow panic.',
  },
  {
    id: 'note_13',
    code: 'CASE-10',
    title: 'Drainage Pipe Echoes',
    author: 'Luke Thomas (Investigator)',
    date: 'Jul 13, 1986 · 02:19',
    zone: 'hydrotherapy',
    body: [
      'Pressed my ear against the Cold Shower floor grate—there’s running water and heavy scraping directly beneath us.',
      'Charles swears something answered when he tapped twice on the tile wall. Grab every battery cell and .38 cartridge box you spot before taking the lift down.',
    ],
  },
  {
    id: 'note_14',
    code: 'CASE-11',
    title: 'Charles’s Dropped Walkie Card',
    author: 'Charles Baron (Investigator)',
    date: 'Jul 13, 1986 · 02:36',
    zone: 'basement',
    body: [
      'Mark, Jane—if you find this by the sump catwalk, don’t splash blindly through the dark water. Stay quiet, hide in a maintenance locker with your lamp off if panic hits, and follow the valve pipes south.',
      'Dropped a spare NiCd cell beside this card. Heading back north with Luke to bleed Valve B—wait, our walkie just cut to static—',
    ],
  },
  {
    id: 'note_16',
    code: 'MAP-01',
    title: 'Luke’s Sub-Basement Escape Sketch',
    author: 'Luke Thomas (Annotated Blueprint)',
    date: 'Jul 13, 1986 · 02:22',
    zone: 'hydrotherapy',
    body: [
      'Copied this off a faded 1981–1985 maintenance blueprint in the Observation Booth. Main Reception seals shut once you enter, so the only way out runs beneath the Sub-Basement through the CCTV Screening Room and its East Storm Sewer Service Hatch.',
      'Check the Sub-Basement boiler alcoves for the Heavy Steel Crowbar and Storm Sewer Outfall Map before descending into the CCTV Vault.',
    ],
    schematicLines: [
      'FLOODED SUB-BASEMENT (LEVEL -2)',
      '+------------------------------------------+',
      '| [LIFT]         [VALVE B]                 |',
      '|                                [VALVE C] |',
      '| [LOCKER]               [CCTV HATCH]      |',
      '|  (SW)      [VALVE A]                     |',
      '+-----[ MAINTENANCE ALCOVE: CROWBAR ]------+',
      '            |                              ',
      '            v  CCTV VAULT -> STORM SEWER',
    ],
    clueHighlight: 'Bleed Valves B -> C -> A, grab Crowbar & Map, descend to CCTV Vault -> East Sewer Hatch.',
  },
  {
    id: 'note_17',
    code: 'CASE-12',
    title: 'Blackout Ward Airlock Log',
    author: 'Jane Aurelia (Investigator)',
    date: 'Jul 13, 1986 · 01:54',
    zone: 'infirmary',
    body: [
      'Complete electrical blackout across the entire St. Jude Infirmary—without your Betamovie halogen lamp or Night Vision, you can barely see the bed frames.',
      'Mark spotted the Hydrotherapy Airlock Key inside this South-West Surgical Scrub & Prep Bay. Carry it east across the fourteen-bed ward to unbolt the Hydrotherapy Wing Airlock.',
    ],
    clueHighlight: 'Hydrotherapy Airlock Key inside Infirmary SW Scrub Room -> East Hydrotherapy Airlock',
  },
  {
    id: 'note_18',
    code: 'CASE-13',
    title: 'Curtain Wing Audio Log',
    author: 'Mark Frost (Team Leader)',
    date: 'Jul 13, 1986 · 02:01',
    zone: 'infirmary',
    body: [
      'Swept past Beds 05 through 12 in pitch darkness. Kept hearing wet chuckling and shuffling beneath the privacy curtains right beside me, yet every time Jane flashed her lamp down the aisle, nobody was there.',
      'Don’t linger between the cots if your battery is low—grab the airlock key and move east.',
    ],
  },
  {
    id: 'note_20',
    code: 'CASE-14',
    title: 'Detention Block Intake Sheet',
    author: 'Orderly Desk Ledger (1981–1985)',
    date: 'Oct 23, 1984 · 23:55',
    zone: 'cells',
    body: [
      'Six reinforced iron cells (P-01 through P-06) wired onto two wall circuit switches inside the guard aisle. Keep bright lights ON whenever containment subject 408 is loose—post-injection degeneration left it blind in pitch darkness, forced to crawl slowly and track staff solely by scent.',
      'Orderlies stored aerosol deodorant canisters across wings: spray walls or floors [C] to mask and divert its scent trail, kill room lights to slip past under IR, or drive it back into shadow vents with strong halogen beams and .38 rounds.',
    ],
    clueHighlight: 'Deodorant [C] masks/misleads scent · Crawling mutant hates light & refuses lit rooms',
  },
  {
    id: 'note_21',
    code: 'CASE-15',
    title: 'Detention Supply Cage Memo',
    author: 'Grounds Maintenance Log (1985 Closure)',
    date: 'Jun 19, 1985 · 19:40',
    zone: 'cells',
    body: [
      'Decommission order: lock the Heavy Searchlight Torch [Q] and spare High-Voltage Relay Fuse inside the North-East Detention Supply Cage before closing the ward. An orderly dropped the Detention Cage Key inside Cell P-05 before the block cleared out.',
    ],
    clueHighlight: 'Detention Cage Key in Cell P-05 -> Opens NE Cells Supply Cage (Heavy Torch [Q] & Relay Fuse)',
  },
  {
    id: 'note_23',
    code: 'CASE-16',
    title: 'Vault Transfer & Relic Log',
    author: 'Clinical Archivist Record (1984)',
    date: 'Oct 22, 1984 · 01:15',
    zone: 'hydrotherapy',
    body: [
      'Left both the Vault Security Keycard and the Second Floor Elevator Keycard inside the Hydrotherapy Observation Booth desk drawer before transferring Dr. Mercer’s confiscated Silver Crucifix into the St. Jude Infirmary Isolation Annex.',
      'Take the Elevator Keycard back to the Main Reception Lobby Service Elevator to reach Dr. Mercer’s Second Floor suite, and bring the Vault Keycard into the Sub-Basement to unseal the CCTV Room Hatch.',
    ],
    clueHighlight: 'Vault & Second Floor Elevator Keycards in Hydrotherapy Booth · Crucifix in Infirmary Annex',
  },
  {
    id: 'note_24',
    code: 'CASE-17',
    title: 'Second Floor Staff Duty Memo',
    author: 'Head Nurse R. Hollis (1984)',
    date: 'Oct 18, 1984 · 22:40',
    zone: 'second_floor',
    body: [
      'Notice to night-shift staff: every Second Floor wing—Staff Break Lounge, Main Administration, Director Mercer’s Office, Storage Bays, and Large Patient Wards—runs on independent wall circuit switches beside each doorway.',
      'Keep room lights switched ON while crossing the upper wards if you hear wet scraping in the spine corridor. Maintenance also padlocked the old West Fire Escape stairwell and moved the tall Wooden Extension Ladder into the SE Orderly Equipment Room below the ceiling attic hatch in SW Storage.',
    ],
    clueHighlight: 'Toggle Second Floor wall switches · SE Orderly Room holds the Extension Ladder for the SW Storage Attic Hatch.',
  },
  {
    id: 'note_25',
    code: 'CASE-18',
    title: 'Director Suite Security Ledger',
    author: 'Blacklake Administration (1985)',
    date: 'Jun 12, 1985 · 16:15',
    zone: 'second_floor',
    body: [
      'Decommission Audit: Prior to sealing the Second Floor elevator from Main Reception, Dr. E. Mercer locked all Compound 408 trial records inside his concealed research wing.',
      'Entry to Dr. Mercer’s secret wing is masked behind the floor-to-ceiling mahogany bookcase along the east wall of the Director’s Office. Pull the tilted gray anatomical ledger beside the bookcase to engage the sliding rail motor.',
    ],
    clueHighlight: 'Director’s Office East Wall -> Pull Tilted Anatomy Book beside Bookcase -> Hidden Lab.',
  },
  {
    id: 'note_26',
    code: 'CASE-19',
    title: 'Compound 408 Physiological Log',
    author: 'Dr. E. Mercer (Restricted File)',
    date: 'Oct 19, 1981 · 03:18',
    zone: 'second_floor',
    body: [
      'SUBJECT #408 — POST-INJECTION SUMMARY: Forced administration of 400cc Compound 408 produced irreversible hyper-osseous stretching (+38% humerus/femur growth), systemic dermal necrosis, and complete optic nerve burnout.',
      'Specimen now travels in an elongated, low-profile crawl, completely blind in darkness yet hyper-reactive to auditory spikes and scent trails. Transferring Subject #408 down to Hydrotherapy Tank II before inspection arrives.',
    ],
    clueHighlight: 'Confirms Subject #408 was engineered inside Dr. Mercer’s Second Floor Secret Lab.',
  },
  {
    id: 'note_27',
    code: 'CASE-20',
    title: 'Blacklake 1981 Cover-Up Ledger',
    author: 'Dr. E. Mercer (Sealed Attic Strongbox)',
    date: 'Nov 02, 1984 · 04:08',
    zone: 'attic',
    body: [
      'STATE AUDIT FALSIFICATION RECORD: Displaced all unredacted Compound 408 procurement invoices and Subject #408 intake transfer sheets into the cedar gable loft behind the 1954 clock pediment.',
      'If inspectors inspect the Second Floor, pull the extension ladder from the SW Storage ceiling hatch before locking the lobby service elevator. Nobody looks above the rafters.',
    ],
    clueHighlight: 'Proves Dr. Mercer hid the unredacted 1981 black-budget funding ledger inside the Secret Attic.',
  },
  {
    id: 'note_28',
    code: 'CASE-21',
    title: 'Attic Isolation Intake Tag — #408',
    author: 'Night Orderly Transfer Log (1981)',
    date: 'Oct 18, 1981 · 23:50',
    zone: 'attic',
    body: [
      'INTAKE TAG #408: Prior to the midnight surgical injection, patient #408 was held off-roster on a strapped cot under the south clock gears for four nights so ward nurses would never log his name.',
      'Left spare .38 rounds and a battery cell beside the chimney trunk—if you hear claws below the floorboards, wait out the dark beneath the rafters before climbing back down.',
    ],
    clueHighlight: 'Documents Subject #408’s off-roster attic confinement prior to the October 1981 Lab Trial.',
  },
];

export const SAVE_STORAGE_KEY = 'blacklake_tape_1986_save_v2';
export const SETTINGS_STORAGE_KEY = 'blacklake_tape_1986_settings_v1';
export const DIRECTORS_PASS_STORAGE_KEY = 'blacklake_tape_1986_directors_pass_v1';
export const DIRECTORS_PASS_CODE = 'paranormal';

export const DEFAULT_SETTINGS: GameSettings = {
  difficulty: 'easy',
  touchControls: 'auto',
  masterVolume: 0.85,
  mouseSensitivity: 1.0,
  vhsGrain: 0.75,
  reducedFlash: false,
  showControlsHint: true,
  rawVisuals: false,
};
