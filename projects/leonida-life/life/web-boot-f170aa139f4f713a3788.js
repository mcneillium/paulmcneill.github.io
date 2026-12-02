const CREDIT_SOURCE = 'https://www.rockstargames.com/VI/credits';
const clothesSource = 'https://meowdb.com/gta6/clothes';
const salonSource = 'https://gtaviceguides.com/guides/gta-6-get-the-chop-haircut/';
const shopSource = 'https://allthings.how/gta-6-where-to-buy-bikini/';
const hairLucia = 'https://op.gg/gta6/appearance/hairstyles';
const shop = {
  id: 'deluge-ocean-beach',
  type: 'place',
  title: 'De’Luge Swimwear',
  region: 'vice-city',
  category: 'Shops',
  point: [4742, 3737],
  grid: 'G8',
  revision: MAP.revision,
  chapter: null,
  aliases: ['deluge', 'ocean beach clothing shop', 'bikini'],
  summary:
    'One block inland in Ocean Beach. Look for the DE’LUGE lettering and the glass door at the left end of the mannequin window.',
  caption:
    'Storefront block · aligned from the park and adjacent street junctions. Use the glass door on arrival.',
  source: shopSource,
  game: GAME,
  checked: CHECKED,
  precision: 'block',
};
places.push(shop);
library.push(shop);
POI_CATEGORIES.push('Shops');
// Positions read in the cropped native poster, at the printed label centres.
const surveyLabels = [
  ['Shoeless Keys', keys, 'Islands', 3294, 5786],
  ['Gambit Bay', keys, 'Landmarks', 3030, 6014],
  ['Cottonmouth Lake', keys, 'Landmarks', 2742, 5859],
  ['Ocean Beach', 'vice-city', 'Settlements', 4778, 3930],
  ['Decor District', 'vice-city', 'Settlements', 3986, 3224],
  ['Washington Island', 'vice-city', 'Islands', 4588, 3222],
  ['Casanova Island', 'vice-city', 'Islands', 4396, 3542],
  ['Oldby Island', 'vice-city', 'Islands', 4632, 3418],
  ['Penmarch Isle', 'vice-city', 'Islands', 4406, 3298],
  ['Wild Hog Airfield', 'port-gellhorn', 'Airfields', 1338, 2774],
  ['Wild Hog Point', 'port-gellhorn', 'Landmarks', 1220, 2870],
  ['Draper Bay', 'port-gellhorn', 'Landmarks', 1264, 2520],
  ['Bobcat Key', 'grassrivers', 'Islands', 1698, 4870],
  ['Henry J Edwards Airport', 'grassrivers', 'Airfields', 1904, 4994],
  ['Big Pine', 'grassrivers', 'Settlements', 2070, 4720],
  ['Breakwater Quarry', 'grassrivers', 'Landmarks', 2290, 4406],
  ['Ambrosia Raceway Park', 'ambrosia', 'Landmarks', 2920, 2224],
  ['North Kelly County', 'ambrosia', 'Landmarks', 2638, 2012],
  ['Mount Kalaga National Park', 'mount-kalaga-national-park', 'Landmarks', 2672, 1590],
];
for (const [title, region, category, x, y] of surveyLabels) {
  const place = {
    type: 'place',
    id: slug(title),
    title,
    region,
    category,
    point: [x, y],
    grid: gridCell(((x + 198) * 1499) / 7900, ((y + 198) * 1499) / 7900),
    chapter: null,
    game: GAME,
    checked: CHECKED,
    revision: MAP.revision,
    source: ART_SOURCE,
    aliases: [],
    summary:
      'Use the printed ' + title + ' label to orient yourself in ' + findItem('region', region).title + '.',
  };
  places.push(place);
  library.push(place);
}
const locations = {
  deluge: {
    discoveryPin: 'clothing-061',
    title: 'De’Luge Swimwear',
    area: shop,
    source: shopSource,
    region: 'vice-city',
    directions:
      'Ocean Beach, near Atlantic Court. Enter through the glass door beside the mannequin window. Follow the green swimwear arrow upstairs for the bikini racks.',
  },
  barnacle: {
    discoveryPin: 'haircut-004',
    title: 'Barnacle Beauties',
    area: findItem('place', 'key-lento'),
    source: salonSource,
    region: keys,
    directions:
      'In southern Key Lento, find the turquoise frontage with the mermaid sign. Approach the barber’s chair.',
  },
  kahuna: {
    discoveryPin: 'clothing-046',
    title: 'Key Lento Kahuna',
    area: findItem('place', 'key-lento'),
    source: clothesSource,
    region: keys,
    directions:
      'Select the souvenir and swimwear category on the in-game Style map in Key Lento. Check the footwear rack.',
  },
};
const garments = [];
function variant(character, slot, title, colour, price, store, menu, source = clothesSource) {
  const id = slug([character, store, title, colour].join(' '));
  if (garments.some((piece) => piece.id === id)) return;
  garments.push({ id, character, slot, title, colour, price, store, menu, source });
}
variant('Jason', 'Top', 'De’Luge Resort Shirt', 'White Viscose', 337, 'deluge', 'Cuban Shirts');
variant('Jason', 'Top', 'De’Luge Resort Shirt', 'Russet Viscose', 345, 'deluge', 'Cuban Shirts');
variant('Jason', 'Top', 'Crochet Tank', 'Royal Blue', 274, 'deluge', 'Tank Tops');
variant('Jason', 'Bottom', 'Drawstring Chinos', 'Black Linen', 445, 'deluge', 'Pants');
variant('Jason', 'Bottom', 'Mid Thigh Swim Shorts', 'Orange Ombré', 320, 'deluge', 'Swim Shorts');
variant('Jason', 'Eyewear', 'Rectangle Aviators', 'Black & Brown', 290, 'deluge', 'Eyewear');
variant('Jason', 'Footwear', 'Skinny Thong Flip Flops', 'White', 10, 'kahuna', 'Flip Flops');
variant('Jason', 'Hair', 'Long Slick Back', 'Current colour', 63, 'barnacle', 'Hairstyle', salonSource);
variant('Jason', 'Hair', 'Straight Quiff', 'Current colour', 46, 'barnacle', 'Hairstyle', salonSource);
variant('Lucia', 'Dress', 'Scoop Neck Side Slit Dress', 'Light Blue Crochet', 530, 'deluge', 'Dresses');
variant('Lucia', 'Dress', 'Cutout Strappy Maxi Dress', 'Coral', 585, 'deluge', 'Dresses');
variant('Lucia', 'Dress', 'Cutout Strappy Maxi Dress', 'Deep Green', 585, 'deluge', 'Dresses');
variant('Lucia', 'Headwear', 'Wide Brim Sun Hat', 'Light Brown Straw', 290, 'deluge', 'Headwear');
variant('Lucia', 'Eyewear', 'Round Rimless Shades', 'Gold & Brown', 285, 'deluge', 'Eyewear');
variant(
  'Lucia',
  'Footwear',
  'Skinny Thong Flip Flops',
  'Black Glitter',
  94,
  'deluge',
  'Flip Flops',
  shopSource,
);
variant('Lucia', 'Hair', '90s Beachy Waves', 'Current colour', 90, 'barnacle', 'Hairstyle', hairLucia);
const collection = [];
function entry(id, title, category, summary, source, extra = {}) {
  const item = {
    id,
    title,
    type: 'entry',
    category,
    summary,
    source,
    chapter: null,
    aliases: [],
    checked: CHECKED,
    ...extra,
  };
  collection.push(item);
  library.push(item);
  return item;
}
for (const [id, s] of Object.entries(locations))
  entry('shop-' + id, s.title, 'Shopping', s.directions, s.source, { region: s.region, store: id });
for (const row of broadcastCredits) {
  const matched = stations.find((s) => row.title.toUpperCase().startsWith(s.title.toUpperCase()));
  entry(
    'air-' + slug(row.title),
    row.title,
    row.kind,
    row.kind === 'TV show'
      ? 'Use a watchable television, choose Watch and browse the channels.'
      : row.kind === 'Radio station'
        ? 'Tune in on the in-game radio dial.'
        : row.kind === 'Radio programme'
          ? 'A separately credited radio programme.'
          : 'Rockstar Games official video.',
    row.source || CREDIT_SOURCE,
    { broadcast: row, preview: matched?.id, aliases: (row.tracks || []).flat().concat(row.hosts || []) },
  );
}
entry(
  'ocean-beach-trail',
  'A trail in Vice Beach',
  'Mystery',
  'Look closely at street-level details on your next walk through Vice Beach.',
  'https://www.pcgamer.com/games/grand-theft-auto/gta-6-truffade-thrax-andrew-node-no-flusher/',
  {
    region: 'vice-city',
    mystery: [
      'Look for recurring graffiti around Vice Beach.',
      'Use the WAiNK It app to scan the ten toilet graffiti stamps. One is on the pavement east of Shorefront bank, south of Easy Electronics. Follow the messages that arrive after the set.',
    ],
  },
);
entry(
  'tuff-bmx',
  'Spawn a Tuff BMX',
  'Story cheat',
  'After the story, complete five fitness challenges and check the Cheats menu. Activating cheats disables saving and trophies or achievements for that session. Save first.',
  'https://vicedex.app/gta-6-bmx-cheat/',
  {
    chapter: 5,
    instructions:
      'Open the phone with D-pad Up. Hold L1 and press R1 on PS5, or hold LB and press RB on Xbox. Enter Left, Up, Right, Down, Left, Left, Up, Right. Look for the bike beside your character.',
  },
);
entry(
  'autosave-fix',
  'Autosave did not update',
  'Patch note',
  'Rockstar documented an autosave correction for PS5 and Xbox Series X|S on 23 November 2026. Install the launch updates and check the timestamp on a new save before ending play.',
  'https://support.rockstargames.com/articles/sN5pEdFYZdlvijKXd6xpJ/grand-theft-auto-vi-launch-updates-ps5-xbox-series-x-or-s',
);
entry(
  'progress-database',
  'What counts towards 100%?',
  'Game systems',
  'Open the in-game Progress Database and check the requirements for each category. Completing story requirements and collecting every listed item are separate goals.',
  'research-gta-6-collectible-guide-progress-database',
);
const wardrobeItem = (id) => garments.find((g) => g.id === id);
const milestones = [
  ['Story finished', 1],
  ['Optional tasks', 100],
  ['Gang operations', 39],
  ['Bank jobs', 22],
  ['Payday loan jobs', 7],
  ['Smash ’n’ grabs', 34],
  ['Stick ups', 50],
  ['Narcotics fenced ($)', 100000],
  ['Jewellery fenced ($)', 100000],
  ['Marked bills fenced ($)', 250000],
  ['Vaults hit', 8],
  ['Vehicles fenced ($)', 200000],
  ['Kenton sets', 5],
  ['Collectible card sets', 15],
  ['WAiNK location scans', 100],
  ['Underwater discoveries', 33],
  ['Magazines, books and comics', 30],
  ['Meditation spots', 15],
  ['Cocaine flamingos', 100],
  ['Unique playlists', 2],
  ['Discovered styles', 70],
  ['Unique race wins', 30],
  ['Race challenge golds', 10],
  ['Shooting range golds', 42],
  ['Video games played', 4],
  ['Pool opponents beaten', 5],
  ['Mini golf locations', 2],
  ['Basketball hoops', 90],
  ['Drone time trials', 42],
  ['Stunts', 300],
  ['Challenges', 70],
  ['Bret’s target decks', 15],
  ['Base model vehicles scanned', 200],
  ['Standard issue weapons', 50],
  ['Animals studied', 100],
];
entry(
  'story-tracker',
  'Story 100% checklist',
  'Game systems',
  'Copy the counters from Progress → Stats → 100% Completion after the story. Each counter below is one requirement. Your completed-requirements total is independent of the percentage displayed by the game.',
  'research-gta-6-100-completion-checklist-guide',
  { chapter: 5, tracker: true },
);
entry(
  'vehicle-scan',
  'Scan a base model vehicle',
  'Vehicles',
  'Hold D-pad Up to bring out the WAiNK app. Aim at the vehicle and scan with R1 on PS5 or RB on Xbox. Check Progress → Vehicles for the registered model. Boats and aircraft count.',
  'research-gta-6-how-to-study-animals-scan-vehicles',
);
entry(
  'field-study',
  'Record an animal study',
  'Wildlife',
  'Equip binoculars, press D-pad Up to look through them, then hold R1 on PS5 or RB on Xbox to study the animal. Check Progress → Animals after the scan.',
  'research-gta-6-how-to-study-animals-scan-vehicles',
  { region: 'grassrivers' },
);
entry(
  'race-entry',
  'Race entry fees',
  'Economy',
  'Check the entry and vehicle rental costs before joining. Winning pays out, and a distinct race win can count towards the completion checklist.',
  'research-gta-6-all-unique-race-locations-racing-activities',
  { region: 'ambrosia' },
);
entry(
  'safehouse-tv',
  'Watch television at home',
  'Activities',
  'Approach a usable TV, select Watch, then browse the channels. WEAZEL and Visit Leonida have been observed on PS5. Open Broadcasts for the credited productions.',
  'https://howtovideogame.com/gta-6-tv-shows/',
);
const fieldRevisions = { story: '2026-11-30', online: null };
const menuSlots = {
  'Cuban Shirts': 'Top',
  'Tank Tops': 'Top',
  Eyewear: 'Eyewear',
  Pants: 'Bottom',
  Shorts: 'Bottom',
  Shirts: 'Top',
  'Swim Shorts': 'Bottom',
  Headwear: 'Headwear',
  Dresses: 'Dress',
  'T-Shirts': 'Top',
  Skirts: 'Bottom',
  'Bikini Tops': 'Top',
  'Bikini Bottoms': 'Bottom',
  Sarongs: 'Bottom',
  Sandals: 'Footwear',
  'Flip Flops': 'Footwear',
  Jewelry: 'Jewellery',
};
for (const [character, menu, title, variants] of oceanBeachStock)
  for (const [colour, price] of variants)
    variant(character, menuSlots[menu], title, colour, price, 'deluge', menu);
entry(
  'corsair-message',
  'A message in the Keys',
  'Mystery',
  'A small public building in the Keys has something worth scanning.',
  'https://www.windowscentral.com/gaming/how-to-start-and-complete-the-final-flush-hidden-side-mission-in-gta-6-and-get-a-permanent-stamina-increase',
  {
    region: keys,
    chapter: 1,
    anchor: 'corsair-key',
    mystery: [
      'Check the men’s restroom on Corsair Key. Inspect the poster on the wall.',
      'Scan its QR code and reply TRUTH. Follow the message pin to Frank’s Waffles, meet Dr. Merle and follow him. At the treatment plant, turn the three indicators green and tilt the right stick to open the stairs. Finishing grants a stamina increase.',
    ],
  },
);
entry(
  'gellhorn-photograph',
  'A photograph near the sound',
  'Mystery',
  'Compare the coast in your phone photographs with the Port Gellhorn shoreline.',
  'https://www.pcgamer.com/games/grand-theft-auto/gta-6-missing-persons-locations/',
  {
    region: 'port-gellhorn',
    chapter: 2,
    anchor: 'wild-hog-point',
    mystery: [
      'Start at Wild Hog Point. Look southeast of the hangar for a U-shaped inlet opening to Borrachero Sound.',
      'Match the view from the tree in the Creepy Photo. Search the submerged car for Donald Miller, then call the Kelly County tip line. The source covers the other photographs and the final meeting.',
    ],
  },
);
entry(
  'night-road',
  'A car after dark',
  'Mystery',
  'An unexpected encounter can begin on a quiet road in Kelly County at night.',
  'https://www.pcgamer.com/games/grand-theft-auto-6/gta-6-alien-ufo-location/',
  {
    mystery: [
      'Watch the roadside near woodland. Players reported different starting points, including east of Port Gellhorn and north of Capri.',
      'Investigate the abandoned vehicle and follow the encounter into the woods. When asked to fetch the car, return to the spot where you originally found it. The source follows the subsequent UFO encounters.',
    ],
  },
);
for (const [title, sequence, verified] of storyCodes) {
  if (title.toLowerCase().includes('tuff bmx')) continue;
  const arrows={Up:'↑',Right:'→',Down:'↓',Left:'←'};
  const evidence=communityReference.unlocks.find(row=>row.d_pad===sequence.map(key=>arrows[key]).join(' '));
  const disputed=title==='Raise heat level' && evidence?.name==='Lower / Escape Heat Level';
  const unlock=evidence && !disputed?' HintAtlas lists this unlock requirement. '+evidence.unlock_requirement+'.':'';
  entry(
    'code-' + slug(title),
    title,
    'Story cheat',
    (disputed?'Sources disagree on whether this sequence raises or lowers heat. Check its effect in Progress → Cheats.':
      'After finishing the story, open Progress → Cheats.'+unlock)+' Save your game first. Using a cheat suspends saving and achievements for the session.',
    'https://vicedex.app/gta-6-cheats/',
    {
      chapter: 5,
      sequence,
      instructions:
        'PS5 and Xbox Series X|S · Open the phone with D-pad Up. Hold L1 and press R1 (LB then RB while held on Xbox). Enter ' +
        sequence.join(' → ') +
        '. Retail-input check published ' +
        verified +
        '.',
    },
  );
}
for (const [title, price] of [
  ['Caesar Cut', 34],
  ['Buzz Cut', 35],
  ['Crew Cut', 38],
  ['Messy Fringe Side Swept', 52],
  ['Straight Side Part', 55],
  ['Wavy Slick Back', 66],
  ['Shaggy Side Fringe', null],
])
  variant('Jason', 'Hair', title, 'Current colour', price, 'barnacle', 'Hairstyle', salonSource);
for (const [title, price] of [
  ['5 O’Clock Shadow', 15],
  ['Smart Stubble', 18],
  ['Light Growth', 23],
  ['Medium Growth', 27],
  ['Heavy Growth', 30],
  ['Chevron Mustache', 31],
  ['Untrimmed Growth', null],
])
  variant(
    'Jason',
    'Facial hair',
    title,
    'Current colour',
    price,
    'barnacle',
    'Facial Hair Style',
    salonSource,
  );
for (const piece of garments) {
  const seller = locations[piece.store],
    service = ['Hair', 'Facial hair'].includes(piece.slot);
  entry(
    'style-' + piece.id,
    piece.title + ' · ' + piece.colour,
    service ? 'Hair and grooming' : 'Wardrobe',
    piece.character +
      ' · ' +
      seller.title +
      ' · ' +
      piece.menu +
      '. ' +
      (piece.price === null
        ? 'Price unavailable for this observation.'
        : 'Observed price $' + piece.price.toLocaleString('en-US') + '.'),
    piece.source,
    { region: seller.region, garment: piece.id, aliases: [piece.character, piece.menu, piece.slot] },
  );
}

;
// Map stop IDs connect the walkthroughs to the bundled discovery atlas.
(() => {
  const entries = [
    {
      id: "enc-final-flush",
      title: "The Final Flush",
      chapter: 1,
      region: "leonida-keys",
      placeId: "corsair-key",
      landmark: "Corsair Key restroom → Frank’s Waffles, Tequesta → Gloriana Key sewage plant",
      precision: "Corsair Key is an island reference. The discovery pin marks the meeting after you scan a poster.",
      prerequisite: "Start alone as Jason or Lucia.",
      summary: "Follow a restroom poster to a secret dinner meeting and a permanent stamina upgrade.",
      aliases: ["no flushers", "merle", "stamina", "franks waffles"],
      source: "research-gta-6-the-final-flush-meet-at-franks-waffles-walkthrough",
      steps: [
        ["Scan the restroom poster", "Open WAiNK at the No Flusher poster in the men’s restroom on Corsair Key. The campground east of Watson Bay has another poster. Reply TRUTH to the message."],
        ["Give the password at Frank’s", "Go to Frank’s Waffles in Tequesta. Approach the man in blue on the right, use the password from your phone and sit down."],
        ["Listen in the van", "Take Merle toward the southwest corner of the sewage plant on Gloriana Key. He calls out turns as you drive. Park on the coast at his signal."],
        ["Open the lower chamber", "Follow Merle inside. When you need a way down, climb the stairs to the walkway and use the console. Turn all three lights green and pull the right-hand lever."],
        ["Send Merle through first", "Follow him downstairs. Activate the button outside his chamber, then step in yourself. You wake at home with more stamina."],
      ],
      discoveryStops: [
        ["random-event-122", "Frank’s Waffles meeting"],
      ],
      references: [
        ["Windows Central · restroom and diner captures", "https://www.windowscentral.com/gaming/how-to-start-and-complete-the-final-flush-hidden-side-mission-in-gta-6-and-get-a-permanent-stamina-increase"],
      ],
    },
    {
      id: "enc-skunk-ape",
      title: "Kirk’s first skunk ape hunt",
      chapter: 1,
      region: "grassrivers",
      placeId: null,
      landmark: "Skeeter’s in Hamlet → Kirk’s truck near Pelican River",
      precision: "The bar and the swamp meeting have separate community pins.",
      prerequisite: "Read a skunk ape flyer and call Kirk. The search takes place at night.",
      summary: "Use Kirk’s drone and two ground clues to pick up Mr. Mangrove’s trail.",
      aliases: ["skunk apeology 101", "sasquatch", "bigfoot", "mr mangrove"],
      source: "research-gta-6-search-for-the-skunk-ape-walkthrough",
      steps: [
        ["Call the flyer number", "Read the flyer outside Skeeter’s in Hamlet. Call Kirk from Contacts, then meet him at his truck in the swamps at night."],
        ["Follow the drone", "Stay with Kirk’s drone until you hear a noise. At the centre of the search circle inspect the feeding site. Look a little farther east for the damaged tree."],
        ["Find the carving", "Follow the figure toward the edge of the search area. Examine the carving on the tree when the inspection prompt appears."],
        ["Get back to the truck", "When the boar appears, follow the truck marker. The collision is scripted. Let the scene finish to collect Kirk’s $1,000."],
      ],
      discoveryStops: [
        ["bar-012", "Skeeter’s flyer location"],
        ["random-event-017", "Kirk’s first search"],
      ],
      references: [
        ["GamesRadar+ · Joel Franey’s skunk ape hunt", "https://www.gamesradar.com/games/grand-theft-auto/gta-6-bigfoot-skunk-ape-mr-mangrove/"],
      ],
    },
    {
      id: "enc-tree-effigies",
      title: "The three Pelican Valley effigies",
      chapter: 1,
      region: "grassrivers",
      placeId: "pelican-valley",
      landmark: "Pelican Valley, inside Kirk’s swamp search area",
      precision: "Compass labels describe the three community pins relative to each other. Kirk accepts them in any order.",
      prerequisite: "Finish Kirk’s first skunk ape hunt, then wait for him to text.",
      summary: "Track each carved tree separately and send all three locations to Kirk.",
      aliases: ["effigies", "bigfoot", "kirk", "mr mangrove"],
      source: "research-gta-6-search-for-tree-effigies-locations-walkthrough",
      steps: [
        ["Wait for the search area", "Open Kirk’s message. The game marks a large patch of Pelican Valley. Use the three discovery pins to narrow your search."],
        ["Inspect the northwest carving", "At the northwest pin, look around the tree trunks for a carved face. Move close and follow the inspection and sharing prompts."],
        ["Inspect the southern carving", "Use the southernmost pin for the second tree. Circle the trunk if its carving faces away from your approach. Send Kirk the location."],
        ["Inspect the eastern carving", "Work toward the easternmost pin for the last carving. Inspect it and send its location. The search closes once Kirk has all three."],
      ],
      discoveryStops: [
        ["random-event-055", "Northwest effigy"],
        ["random-event-056", "Southern effigy"],
        ["random-event-057", "Eastern effigy"],
      ],
      references: [
        ["GamesRadar+ · Kirk’s quest and gameplay captures", "https://www.gamesradar.com/games/grand-theft-auto/gta-6-bigfoot-skunk-ape-mr-mangrove/"],
      ],
    },
    {
      id: "enc-mr-mangrove",
      title: "Mr. Mangrove at Cottonmouth Lake",
      chapter: 2,
      region: "leonida-keys",
      placeId: "cottonmouth-lake",
      landmark: "Cottonmouth Lake, at Kirk’s helicopter",
      precision: "The poster marks the lake. Kirk’s invitation supplies the meeting marker.",
      prerequisite: "Send Kirk all three effigy locations. Return at night as the same protagonist after his next text.",
      summary: "Follow the helicopter search, play through the swamp sequence and choose how Kirk’s hunt ends.",
      aliases: ["advanced skunk apeonomics", "bigfoot", "frog", "sasquatch"],
      source: "research-gta-6-help-kirk-find-mr-mangrove-walkthrough",
      steps: [
        ["Board the helicopter", "Meet Kirk at the lake. Watch the patch of swamp lit by the helicopter. When Kirk spots the creature, follow it with your view until the helicopter lands."],
        ["Check the shack", "Search the right-hand shack for Mr. Mangrove. Approach and use the interaction when he collapses."],
        ["Find the three feeding spots", "As the frog, eat the flies by the boar outside the shack, under the lantern and by the carcass below the docks."],
        ["Fly back to Kirk", "When control changes to the fly, head east toward the helicopter marker and listen to Kirk."],
        ["Choose the ending", "Giving Kirk the creature pays $10,000. You can also side with Mr. Mangrove or let the timer run out. All three choices finish the strand."],
      ],
      discoveryStops: [
      ],
      references: [
        ["GamesRadar+ · swamp hunt and endings", "https://www.gamesradar.com/games/grand-theft-auto/gta-6-bigfoot-skunk-ape-mr-mangrove/"],
      ],
    },
    {
      id: "enc-shirley-scooter",
      title: "Peggy’s scooter for Shirley",
      chapter: 1,
      region: "leonida-keys",
      placeId: "key-lento",
      landmark: "Shirley’s house and Peggy’s driveway, Key Lento",
      precision: "The discovery pin is at Shirley’s. Cross to Peggy’s side of the water for the scooter.",
      prerequisite: "As Jason, finish Get Shirley’s Rum. Complete this errand before starting Tourist Trap.",
      summary: "Bring Peggy’s scooter back to the one spot on Shirley’s porch that completes the errand.",
      aliases: ["steal the scooter", "peggy", "shirley", "missable"],
      source: "research-gta-6-steal-the-scooter-walkthrough",
      steps: [
        ["Return to Shirley", "Let roughly a game day pass after the rum errand. Speak to Shirley again by her house and accept the job."],
        ["Find Peggy’s driveway", "Look across the water from Shirley’s. Approach Peggy’s house and check the driveway beside the outside steps for the scooter."],
        ["Ride onto Shirley’s porch", "Take the road around the water. When Shirley opens the porch, ride the scooter all the way inside to finish."],
      ],
      discoveryStops: [
        ["random-event-075", "Shirley’s house"],
      ],
      references: [
      ],
    },
    {
      id: "enc-cal-parrotfish",
      title: "Cal’s two-pound parrotfish",
      chapter: 1,
      region: "leonida-keys",
      placeId: "gambit-bay",
      landmark: "Rusty Anchor docks → fishing water in Gambit Bay",
      precision: "The poster locates the bay. Cal’s mission marker identifies the water for this challenge.",
      prerequisite: "Finish Feng Shui as Jason and open Cal’s fishing message.",
      summary: "Beat Cal’s catch and collect the Focus increase and Baited My Tackle achievement.",
      aliases: ["baited my tackle", "fishing", "stoplight parrotfish", "cal"],
      source: "research-gta-6-catch-a-bigger-fish-walkthrough",
      steps: [
        ["Take a boat from the docks", "Start at the Rusty Anchor docks and head into Gambit Bay. Stop your boat inside the marked fishing area."],
        ["Drop anchor and rig the rod", "Open the vehicle menu and lower the anchor. Select the fishing rod from the bottom-right inventory slot and equip a Small Saltwater Lure."],
        ["Check the species and weight", "Cast and reel in a stoplight parrotfish. Cal wants one heavier than two pounds. Keep casting if the species or weight falls short."],
        ["Send the catch to Cal", "Use the send prompt on the qualifying catch. The completed challenge increases Focus."],
      ],
      discoveryStops: [
      ],
      references: [
      ],
    },
    {
      id: "enc-missing-tourists",
      title: "Gellhorn’s three missing tourists",
      chapter: 1,
      region: "port-gellhorn",
      placeId: null,
      landmark: "Port Gellhorn warehouse → Wild Hog Point inlet, junkyard and trailer park",
      precision: "Pins identify the locker and two discoveries. Use the water tower and trailer capture for Patrick.",
      prerequisite: "In Chapter 1, Jason can start at the abandoned warehouse. In Chapter 2, the missing-person posters in the Starlet Motel lobby also lead there. The case finale requires Chapter 2.",
      summary: "Match three photographs to the people they depict and report each discovery to the county tip line.",
      aliases: ["missing persons", "donald", "patrick", "susanne", "tip line"],
      source: "research-gta-6-gellhorns-missing-tourists-walkthrough",
      steps: [
        ["Inspect the photo lockers", "At the warehouse north of Moses’ auto shop, crawl through the opening in the side wall. Turn right at the far end into the red-lit room. Inspect the three lockers and the wall posters. The photos appear in your phone gallery."],
        ["Donald · the inlet", "Find the curved inlet southeast of the Wild Hog Point hangar. Search underwater for the car and inspect the person inside."],
        ["Susanne · the junkyard", "Across from the drive-in, find the junkyard by Pay ’n’ Spray on Gellhorn Avenue. Check the pink car with the PRTYGRL plate and inspect its trunk."],
        ["Patrick · the blue trailer", "Head west of Hank’s Waffles to the trailer park by the water tower. Inside the blue trailer, look at the loose floorboards."],
        ["Call in all three", "Interact again at each discovery to report it to the Kelly County Tip Line. The investigation continues when you receive another message."],
      ],
      discoveryStops: [
        ["random-event-027", "Photo locker"],
        ["random-event-043", "Donald’s submerged car"],
        ["random-event-044", "Susanne’s pink car"],
      ],
      references: [
        ["PC Gamer · Andrea Shearon’s location captures", "https://www.pcgamer.com/games/grand-theft-auto/gta-6-missing-persons-locations/"],
      ],
    },
    {
      id: "enc-trophy-room",
      title: "Return to the Trophy Room",
      chapter: 2,
      region: "port-gellhorn",
      placeId: null,
      landmark: "Port Gellhorn photo warehouse → Kalaga Reservoir mine on the solo branch",
      precision: "The discovery pin marks the warehouse. The mine appears as an objective on the solo branch.",
      prerequisite: "In Chapter 2, both Jason and Lucia must be available. Report all three missing tourists and wait for the invitation to return. You can arrive together or alone.",
      summary: "Your choice of company changes what happens behind the fourth locker.",
      aliases: ["alvan west", "missing person", "serial killer", "kalaga mine"],
      source: "research-gta-6-missing-person-return-to-the-trophy-room-walkthrough",
      steps: [
        ["Choose who returns", "Bring both protagonists for the short resolution, or arrive alone to play the mine rescue. Both routes begin at the original photo warehouse."],
        ["Inspect the fourth locker", "Enter through the opening on the northeast side and examine the newly available locker. With both characters present, your partner interrupts the encounter here."],
        ["Resolve your branch", "Together, collect Alvan’s glasses if you want the souvenir. Alone, take control of the other protagonist and follow the objective to the mine at Kalaga Reservoir."],
        ["Finish the rescue if playing solo", "Follow the lights to your partner. Use the prompts at the rocks, locate Alvan by his voice and finish the encounter in the tunnels. Return to your partner and help them out to end the mission."],
      ],
      discoveryStops: [
        ["random-event-027", "Warehouse photo locker"],
      ],
      references: [
      ],
    },
    {
      id: "enc-mckittrick",
      title: "Kyle’s crop-dusting job",
      chapter: 2,
      region: "port-gellhorn",
      placeId: null,
      landmark: "Starlet Motel reception → McKittrick Farm airstrip",
      precision: "The motel pin is the flyer building. The farm job has its own community marker east of town.",
      prerequisite: "Read Kyle’s job flyer outside the Starlet Motel reception.",
      summary: "Meet the pilot after he lands and finish one crop-dusting run over Kyle’s marked field.",
      aliases: ["pilot", "crop dusting", "cropduster", "mckittrick", "kyle"],
      source: "research-gta-6-check-out-mckittrick-farm-walkthrough",
      steps: [
        ["Read the notice at reception", "Look on the outside wall of the Starlet Motel reception. Inspect the flyer and follow the new marker east to the farm."],
        ["Wait beside the runway", "Let Kyle land and climb out of the plane. Talk to him and accept the job, then get into the crop duster."],
        ["Make the pass", "Fly over Kyle’s vehicle in the marked field. Use the plane’s Spray Chemicals action while passing over the target."],
        ["Return for payment", "Land on the runway where you met Kyle. Park the plane and speak to him again for the $400 payout."],
      ],
      discoveryStops: [
        ["safehouse-003", "Starlet Motel reception"],
        ["random-event-105", "McKittrick Farm job marker"],
      ],
      references: [
      ],
    },
    {
      id: "enc-thrillbillies",
      title: "First race at the Thrillbilly Mud Club",
      chapter: 2,
      region: "ambrosia",
      placeId: null,
      landmark: "Thrillbilly Mud Club, Kelly County",
      precision: "The discovery pin locates the venue. Merchandise, rentals and the race organiser are inside the club grounds.",
      prerequisite: "Finish Coffee Break and follow Wyman’s introduction to the mud club.",
      summary: "Get both characters dressed for the club and finish ahead of someone in Billy’s crew.",
      aliases: ["billy", "roostere", "motocross", "mud club"],
      source: "research-gta-6-thrillbillies-check-out-the-mud-club-walkthrough",
      steps: [
        ["Visit the merchandise stall", "At the club, go to the merch tent and buy the required outfits for both protagonists. Leave the shop to advance the objective."],
        ["Rent a dirt bike", "Find Roostere’s Rentals. Choose a Sanchez or Manchez and take it to the marked race organiser."],
        ["Beat one crew member", "Follow the circuit through the mud. With fourteen riders, thirteenth place is enough for the mission. First place pays $2,500."],
        ["Hear Billy out", "Stay through the conversation after the finish. Billy’s offer closes this introduction."],
      ],
      discoveryStops: [
        ["landmark-022", "Thrillbilly Mud Club"],
      ],
      references: [
      ],
    },
    {
      id: "enc-unknown-stuntman",
      title: "Papa Audacity’s Ocean Beach stunt",
      chapter: 3,
      region: "vice-city",
      placeId: "ocean-beach",
      landmark: "Beachfront park at the south end of Ocean Beach",
      precision: "The noticeboard is at Bayside Apartments. The poster marks Ocean Beach, where the crew sets up.",
      prerequisite: "Reach Chapter 3. Look for a production notice or visit the crew at the beachfront park.",
      summary: "Help Papa Audacity’s film crew and give the engineer your details to open the next trial.",
      aliases: ["the unknown stuntman", "audacity", "engineer", "stunt crew"],
      source: "research-gta-6-the-unknown-stuntman-walkthrough",
      steps: [
        ["Find the production", "The noticeboard at Bayside Apartments points to the shoot. Go to the southern end of Ocean Beach and find Papa Audacity in the white suit."],
        ["Use the ramp interaction", "Speak to the crew. Follow the marker to the side of the ramp and interact with the canister, then return to the bike."],
        ["Give the engineer your details", "Use the prompted interaction at the front of the bike and watch the stunt. Approach the engineer afterwards and select Give Details for the next invitation."],
      ],
      discoveryStops: [
        ["safehouse-002", "Bayside Apartments noticeboard building"],
      ],
      references: [
      ],
    },
    {
      id: "enc-trial-by-tire",
      title: "Trial by Tire at La Perle",
      chapter: 3,
      region: "vice-city",
      placeId: null,
      landmark: "La Perle parking garage, lower deck and roof",
      precision: "Open the engineer’s message for the garage entrance. The captures show the course and rooftop.",
      prerequisite: "Finish The Unknown Stuntman and return as the protagonist who gave the engineer their details.",
      summary: "Clear the two garage trials and finish Papa Audacity’s rooftop stunt.",
      aliases: ["papa audacity", "dirt bike", "50x", "la perle", "stuntman"],
      source: "research-gta-6-trial-by-tire-meet-the-audacity-engineer-walkthrough",
      steps: [
        ["Meet the engineer", "After the invitation arrives, visit the garage in La Perle and take the dirt bike beside the crew."],
        ["Ride the marked course", "Follow the arrows on the lower deck and steer around the pink boxes. Loop back to the engineer when the course ends."],
        ["Build the rooftop multiplier", "Go up to the next trial. Use the larger central ramps to build your multiplier before the timer expires. The target is 50×."],
        ["Take the corner ramp", "Once the rooftop trial clears, take the large ramp in the corner. After the water landing, swim to the engineer at the wall and listen to the call."],
      ],
      discoveryStops: [
      ],
      references: [
      ],
    },
    {
      id: "enc-salton-race",
      title: "Yago’s first Salton street race",
      chapter: 3,
      region: "vice-city",
      placeId: null,
      landmark: "Hit ’n’ Run VC race meet in Salton",
      precision: "Use Manuel’s text for the live race marker. The publisher’s captures identify the start.",
      prerequisite: "As Jason, finish Dealer’s Choice and wait for Manuel to add you to the group chat.",
      summary: "Meet Yago at the Salton race and see what first place pays before picking a rental.",
      aliases: ["yago", "hit n run", "manuel", "street races"],
      source: "research-gta-6-join-a-street-race-walkthrough",
      steps: [
        ["Find Manuel’s meetup", "Open the new group message and head to the marked location in Salton as Jason. Bring at least $600 for a rental."],
        ["Pick a car", "Choose from the three cars at the start. Rentals cost $600–$900. Compare the handling and speed shown on the selection screen."],
        ["Finish the circuit", "Meet Yago at the starting line and follow the race checkpoints. The winner earns $3,000. Stay for Yago’s conversation after the finish to continue his story."],
      ],
      discoveryStops: [
      ],
      references: [
      ],
    },
    {
      id: "enc-cellerichain",
      title: "Andy’s three Cellerica deliveries",
      chapter: 3,
      region: null,
      placeId: null,
      landmark: "Belville → Waning Sands → north Vice City → Ambrosia",
      precision: "This delivery chain crosses multiple regions. Andy’s texts and the location captures identify each stop.",
      prerequisite: "As Lucia, answer Andy’s call in Chapter 3 and wait for her new home address.",
      summary: "Keep track of three separate handoffs, including the optional magazine beside the final package.",
      aliases: ["mlm", "andy", "cellerica", "waning sands", "magazine"],
      source: "research-gta-6-climbing-the-cellerichain-walkthrough",
      steps: [
        ["Pick up the kit in Belville", "Visit Andy at her new house. Open the essentials kit on the kitchen counter and pick up the first package."],
        ["Waning Sands · backyard table", "Go to the recipient’s home. Carry the parcel into the yard and put it on the table. Return to Andy when she calls."],
        ["Market · Cellerica stall", "Take Andy’s promotional photo in her seating room. Pick up the next box and leave it on the table at the market stall in north Vice City."],
        ["Ambrosia · homeowner’s garage", "Retrieve the third parcel from Andy’s garage and read the magazine beside it if collecting. At the delivery house, knock and keep the parcel when the stranger asks. Leave it inside when the homeowner opens the garage."],
      ],
      discoveryStops: [
      ],
      references: [
        ["Gameplay video · Climbing the Cellerichain", "https://www.youtube.com/watch?v=HsCyWI5qU3Y"],
      ],
    },
    {
      id: "enc-alien-abduction",
      title: "Alien abduction and the Hamlet bunker",
      category: "Easter eggs",
      chapter: 1,
      region: "port-gellhorn",
      placeId: null,
      landmark: "Kelly County night encounter → home → abandoned building south of Hamlet",
      precision: "The car can appear at several places. The bunker pin identifies the final building west of the river.",
      prerequisite: "Explore Kelly County after dark. Continue the sleep sequence with the character who saw the encounter.",
      summary: "Follow the clothes trail, decipher your own keypad code and bring the alien outside for three permanent stat increases.",
      aliases: ["ufo", "alien", "stat boost", "alien abduction", "egg maze"],
      source: "https://www.pcgamer.com/games/grand-theft-auto-6/gta-6-alien-ufo-location/",
      sourceLabel: "Mollie Taylor’s gameplay and photographs · PC Gamer",
      steps: [
        ["Spot the car", "Look for open doors and headlights pointing into woodland. Search east of Port Gellhorn or north of Capri at night. Follow the clothing trail until the scene plays, then return to the car."],
        ["Sleep at home", "Use the same character’s bed until the dream begins. In the white room, walk through the dark oval doorway."],
        ["Cross the egg maze", "Take the wider gaps. Blue eggs warn of proximity. Back away from yellow eggs before they crack and reset your progress."],
        ["Record the dream code", "Look at Earth in the planet room. At the keypad, count the strokes in each symbol from left to right. Write down your four digits."],
        ["Solve the chamber", "Set all four lights green and pull the left lever. Take milk from the left room to the machine in the right room."],
        ["Return to the real facility", "Enter the building south of Hamlet and open the ground-floor double doors. Downstairs, enter your dream code and ride the lift."],
        ["Carry the alien outside", "Repeat the lights and milk sequence. Pick up the alien and return through the lift and double doors. The extraction raises health, stamina and Focus."],
      ],
      discoveryStops: [
        ["random-event-063", "One reported roadside encounter"],
        ["easter-egg-019", "Hamlet bunker"],
      ],
      references: [
      ],
    },
    {
      id: "enc-ufo-house",
      title: "The San Andreas UFO photograph",
      category: "Easter eggs",
      chapter: 1,
      region: null,
      placeId: null,
      landmark: "Belville, at the cream bungalow with two palms in front",
      precision: "The discovery pin is a community placement for the self-aware NPC’s house. Visit in daylight to see inside.",
      prerequisite: "Visit Belville during the day.",
      summary: "Find the home pictured in San Andreas: The Definitive Edition and read the garage wall in Leonida.",
      aliases: ["simulation", "self-aware npc", "lil probe inn", "ufo house", "belville"],
      source: "https://www.pcgamer.com/games/grand-theft-auto/the-5-year-long-mystery-of-the-ufo-house-has-finally-been-solved-in-gta-6-but-one-npc-knows-too-much/",
      sourceLabel: "Belville visit and gallery · PC Gamer",
      steps: [
        ["Match the old photograph", "Use the Belville discovery pin. Compare the pale single-storey house and its two front palms with the photograph that appeared in San Andreas."],
        ["Read the garage wall", "Visit during daylight and enter the garage. The resident has connected handwritten observations about repeated faces, the map boundary and the two protagonists."],
        ["Look for the exit plan", "Check the boat brochures around the room. Compare your visit with xGarbett’s footage or the PC Gamer gallery."],
      ],
      discoveryStops: [
        ["easter-egg-056", "Belville UFO house"],
      ],
      references: [
        ["xGarbett · original discovery video", "https://www.youtube.com/shorts/vsPFEyMl5aw"],
      ],
    },
    {
      id: "enc-wyman-wrecks",
      title: "Wyman’s fifteen wreck scans",
      chapter: 2,
      region: null,
      placeId: null,
      landmark: "Port Gellhorn, the Keys, Ambrosia and Vice City → Wyman’s scrapyard east of Capri",
      precision: "Each pin locates a wreck reported on the community map. Wyman sends requests one car at a time.",
      prerequisite: "Ultimate Edition. Complete Collect the Dominator Buggy and wait for Wyman’s call. The Wild Hog container needs the tool from Meet the Heders in Chapter 3.",
      summary: "Scan fifteen wrecks with WAiNK across four rebuilds. Wyman offers a fifth car after the last set.",
      aliases: ["car builds", "find cars for wyman", "wreck scans", "riata", "transgressor", "mamba gt", "reynolds", "deviant"],
      source: "research-gta-6-find-cars-for-wyman-walkthrough-all-wyman-car-locations",
      steps: [
        ["Transgressor · Tanglewood Lane", "Inside the trailer park northwest of Dunk’s trailer, look for the paved patch in the pig field. Scan the wreck."],
        ["Transgressor · Gellhorn Avenue", "At the blue house with sunflowers, follow the right-hand side to the rear garage."],
        ["Transgressor · south Port Gellhorn", "Search behind the wooden hut by the broken fence. With all three scans sent, await Wyman’s call and pay $1,500 through BuckMe for the rebuild."],
        ["Riata · Key Lento", "On Sunset Drive, check beneath the raised house opposite the police impound. The wreck sits in front of the shed."],
        ["Riata · Southwind", "Find Cangrejo Street near the Xero station. The wreck is under a house at the end of the street."],
        ["Riata · Old Fort Road", "Head north from Grassrivers Cafe & Deli. Scan the wreck behind the disused fuel station, then settle Wyman’s next request."],
        ["Mamba GT · East Gellhorn", "North of the state prison, check the grey farmhouse garage."],
        ["Mamba GT · Ambrosia", "Find the alley south of the Xero station. Open the grey garage door on the green building."],
        ["Mamba GT · broken bridge", "Take the path down from the broken bridge north of Buck Creek Country Store. The car is in the water."],
        ["Mamba GT · mud club", "Check the pond east of the Thrillbilly dirt circuit for the last scan. Look out for Wyman’s message about the rebuild."],
        ["Reynolds · Salton", "Visit Willie’s Service Center on SW 7th Avenue and search the garage."],
        ["Reynolds · Casanova Island", "Find the empty plot on the island’s north side. The neighbouring house has a wooden gate with the wreck behind it."],
        ["Reynolds · Wild Hog Point", "Find the SCOOP container on the shore west of Port Gellhorn. Use the in-game cut-off tool from Meet the Heders."],
        ["Reynolds · Watson Bay", "Check behind Donnie’s Auto Repair by Pay ’n’ Spray. The wreck is in the alley by the shutters."],
        ["Reynolds · Capri", "On the northwest road, look across from the construction site. Check the garage at the end of the house’s right-hand driveway."],
        ["Collect the fifth car", "Complete the final rebuild and give Wyman a few in-game days. His last offer costs $1,000 through BuckMe. Collect the ’72 Deviant at his scrapyard east of Capri."],
      ],
      discoveryStops: [
        ["wyman-car-001", "Transgressor · Tanglewood Lane"],
        ["wyman-car-002", "Transgressor · Gellhorn Avenue"],
        ["wyman-car-003", "Transgressor · south Port Gellhorn"],
        ["wyman-car-004", "Riata · Key Lento"],
        ["wyman-car-005", "Riata · Southwind"],
        ["wyman-car-006", "Riata · Old Fort Road"],
        ["wyman-car-007", "Mamba GT · East Gellhorn"],
        ["wyman-car-008", "Mamba GT · Ambrosia"],
        ["wyman-car-009", "Mamba GT · broken bridge"],
        ["wyman-car-010", "Mamba GT · mud club"],
        ["wyman-car-011", "Reynolds · Salton"],
        ["wyman-car-012", "Reynolds · Casanova Island"],
        ["wyman-car-013", "Reynolds · Wild Hog Point"],
        ["wyman-car-014", "Reynolds · Watson Bay"],
        ["wyman-car-015", "Reynolds · Capri"],
      ],
      references: [
      ],
    },
    {
      id: "enc-kenton-check-in",
      title: "Check in at Kenton’s dive shop",
      chapter: 1,
      region: "leonida-keys",
      placeId: "key-lento",
      landmark: "Kenton’s shop in Key Lento",
      precision: "The shop pin is the meeting for the handover. Kenton marks the next dive sites after the conversation.",
      prerequisite: "As Jason, complete the first three sets of dive-site finds for Kenton.",
      summary: "Return to Kenton between batches of dive sites to unlock the next three markers.",
      aliases: ["diving", "dive sites", "kenton sets", "treasure hunting"],
      source: "research-gta-6-check-in-with-kenton-walkthrough",
      steps: [
        ["Finish Kenton’s first three sets", "Check off all three dive sites he supplied. Wait for Kenton to ask Jason back to the shop."],
        ["Visit the shop in Key Lento", "Follow the shop pin and enter as Jason. Watch the conversation with Kenton and Todd."],
        ["Wait for the next batch", "Continue playing after the meeting. Kenton contacts Jason again and marks three more dive sites."],
      ],
      discoveryStops: [
        ["fence-014", "Kenton’s shop, Key Lento"],
      ],
      references: [
      ],
    },
  ];

  const sourcePath = (url) => url?.replace(/\/$/, "");
  for (const entry of entries) {
    const mission = missions.find((item) => sourcePath(item.source) === sourcePath(entry.source));
    const guide = addGuide(entry.id, entry.title, entry.category || "Side missions", entry.chapter, entry.summary, entry.steps, {
      checked: "2026-12-01",
      prerequisite: entry.prerequisite,
      aliases: entry.aliases,
      region: entry.region,
      source: entry.source,
      sourceLabel: entry.sourceLabel || "Mission research · PowerPyx",
      references: entry.references,
      missionId: mission?.id || null,
      encounter: {
        landmark: entry.landmark,
        precision: entry.precision,
        placeId: entry.placeId,
        discoveryStops: entry.discoveryStops.map(([id, label]) => ({ id, label })),
      },
    });
    if (mission && !mission.guide) {
      mission.guide = guide.id;
      mission.region = guide.region;
    }
    companionGuides.push(guide);
    library.push(guide);
  }
})();

;
// Completion targets use the game's progress menu. Pins come from the bundled atlas.
(() => {
  const checklist = 'research-gta-6-100-completion-checklist-guide';
  const playlistSource = 'research-gta-6-all-unique-playlist-collectible-locations';
  const sculptureSource = 'research-gta-6-all-sculptures-scan-locations';
  function register(id,title,summary,rows,source) {
    const guide = addGuide(id,title,'Collectibles',1,summary,rows.map(([name,body])=>[name,body]),{
      source, sourceLabel:'Completion research · PowerPyx', checked:'2026-12-01',
      stepPaths:rows.map(row=>row[2] || ''), aliases:['100 percent','completion','collectibles']
    });
    companionGuides.push(guide);
    library.push(guide);
  }
  const map = type => '#discover/search/'+encodeURIComponent(type);
  register('completion-story','100% · Story and jobs','Compare these twelve milestones with the Story & Tasks page in the game. Tick a row when you have reached its target.',[
    ['Finish the main story','Use the chapter walkthroughs to pick up where you left off.','#guides'],
    ['Complete 100 optional tasks','Count completed optional tasks in the progress menu.'],
    ['Clear 39 gang operations','Collect the key valuables at each operation.',map('Gang operation')],
    ['Finish 22 bank jobs','Check the job completion result for each bank.',map('Bank')],
    ['Finish 7 payday loan jobs','Complete every payday lender job.',map('Payday loan')],
    ['Finish 34 smash-and-grabs','There are 35 in the game. You have one to spare.',map("Smash 'n' Grab")],
    ['Complete 50 stickups','You can choose from 91.'],
    ['Fence $100,000 in narcotics','Use the narcotics total in the game’s progress menu.',map('Fence')],
    ['Fence $100,000 in jewellery','Track jewellery sales separately from other fence proceeds.',map('Fence')],
    ['Fence $250,000 in marked bills','Check the marked-bill total after each sale.',map('Fence')],
    ['Hit 8 vaults','All eight count towards this target.'],
    ['Fence $200,000 in vehicles','Count vehicle sales towards this line.'],
  ],checklist);
  register('completion-exploration','100% · Exploration and activities','Twenty exploration milestones. Many accept a subset of the available locations, so you can plan around the ones near your route.',[
    ['Finish 5 Kenton sets','There are seven sets to choose from.'],
    ['Finish 15 collectible card sets','Count complete sets. There are eighteen in total.',map('collectible card')],
    ['Scan 100 WAiNK locations','Sculptures are one of the five scan categories.','#guides/guide/sculpture-scans'],
    ['Find 33 underwater discoveries','Record each discovery in the game and check the full collection.'],
    ['Find 30 magazines, books or comics','The game counts publications and book swaps towards this goal.',map('Magazine')],
    ['Complete 15 meditations','There are 18 meditation credits across 10 locations. Most sites count once for Jason and once for Lucia. Check Progress → Collections → Exploration → Meditations for your total.',map('Meditation spot')],
    ['Break 100 collectible flamingos','Look for the black-and-white beak. There are 125 collectible figures.','#guides/guide/flamingo-keys'],
    ['Unlock both playlists','Visit the five poster locations in Vice City.','#guides/guide/playlist-posters'],
    ['Discover 70 styles','Magazine styles, tattoos and luxury watches contribute to the total of 79.',map('Luxury Watch')],
    ['Win 30 different races','Forty unique races are available.',map('Race')],
    ['Earn 10 race challenge golds','Thirteen race challenges offer a gold medal.'],
    ['Earn 42 shooting range golds','Collect all the range gold medals.',map('Shooting range')],
    ['Play 4 video games','Play each of the four different games.',map('Arcade')],
    ['Beat 5 pool opponents','Choose five of the seven opponents.',map('Pool')],
    ['Play at 2 mini golf locations','Visit two of the three eligible locations.'],
    ['Score at 90 basketball hoops','Count distinct hoops. There are 100.',map('Basketball hoop')],
    ['Finish 42 drone time trials','Complete every trial.',map('Drone race')],
    ['Complete 300 stunts','The progress menu groups 397 possible stunts.',map('Stunt jump')],
    ['Finish 70 challenges','Choose seventy of the eighty challenges.'],
    ['Complete Bret’s 15 target decks','Finish every deck in the series.'],
  ],checklist);
  register('completion-discovery','100% · Discovery','The discovery tab counts different models, weapons and animal species. Repeating the same entry does not advance its total.',[
    ['Scan 200 base vehicle models','The game lists 277. Use the vehicle compendium to keep a separate scan record.','#garage'],
    ['Find 50 standard-issue weapons','The collection includes 66 weapons across firearms, melee and explosives.',map('Weapon pickup')],
    ['Study 100 animal species','The full wildlife collection has 255 entries.'],
  ],checklist);
  register('playlist-posters','Unlock both collectible playlists','Scan four posters for The Sniper of La Perle and one for The Vault. Use the last map link for the club entrance.',[
    ['Aunt Zola’s Soul Food','In La Perle, look beside the cashier for the first poster.','#discover/playlist-003'],
    ['TWA Ponya Tattoo','Look at the table beside the tattoo studio entrance.','#discover/playlist-002'],
    ['Drip Drops','At the clothing counter, scan the poster next to the clerk.','#discover/playlist-001'],
    ['Jack of Hearts','Go upstairs in the Crosstown club. The eastern recording booth has a poster on a crate. The four scans unlock The Sniper of La Perle under On Demand.','#discover/playlist-004'],
    ['The Vault','Inside the Downtown nightclub entrance, scan the red poster. Tune to The Vault under Radio.','#discover/nightclub-005'],
  ],playlistSource);
  // Each pin is matched to its named sculpture. This order follows the in-game list.
  const sculptures = [
    [17,'Leonida Snow','Downtown'],[8,'Gimme All Your Oil','Decor District'],[14,'Flam Gummies','Panos Plaza'],
    [21,'Grassrivers Visitor Center Statue','Shoeless Keys'],[1,'Junkyard T-Rex','Tallaloko'],[23,'Fatal Incursion Plaque','Key Lento'],
    [20,'Triangler Sculpture','Corsair Key'],[2,'Chariot to Valhalla','southwest Lummox County'],[6,'Monument of Leonida','Port Gellhorn'],
    [3,'Mother Rushwood','Millport'],[16,'Large Lure','Ocean Beach'],[10,'Catalan Blvd Garden','Bayside'],[19,'Colossus','Peacock Bay'],
    [13,'Blanco Memorial','Salton Memorial Island'],[12,'Buckskin Swamp Totem','Buckskin Swamp'],[18,'Pixel Fountain','Tequesta'],
    [5,'Thrillbilly Mascot','Frogswater'],[15,'The Grand Turkey of Capri','Capri'],[7,'Neptune Rises','Washington Beach'],
    [11,'Vice Museum of Art Sculpture','Washington Beach'],[22,'The Wonder Whale','Key Lento'],
    [9,'Princess Robot Bubblegum Statue','Washington Beach'],[4,'Monument of Leonidan Supremacy','Manifest Canyon'],
  ];
  register('sculpture-scans','Scan all 23 sculptures','Open a pin, scan the sculpture with WAiNK and tick it here. The order matches Collections → WAiNK Locations → Sculptures.',sculptures.map(([id,name,district])=>[
    name,district,'#discover/waink-sculpture-'+String(id).padStart(3,'0')
  ]),sculptureSource);
})();

;
// The pin and photograph come from the same local atlas record as the walk.
(() => {
  const base='https://grindcoast.com/';
  const hunts=[
    {
      id:'belville-photo-house',title:'Find the San Andreas photograph house',region:'',
      pin:'hidden-package-123',aliases:['Belville mystery house','Lil Probe Inn','GTA San Andreas easter egg'],
      summary:'Compare a house in Belville with the photo that appeared in the Definitive Edition of San Andreas.',
      steps:[['Visit the Belville pin','Open the pin and use its location photo to recognise the house from the street.'],
        ['Match the view','Look at the roofline and palms from across the road. The older photo appeared on the wall of the Lil’ Probe’Inn in Bone County.']],
      source:'gta-6-news/gta-6-san-andreas-mystery-house-found',
      evidence:['VGC','https://www.videogameschronicle.com/news/gta-6-players-discover-our-real-first-look-at-the-game-was-likely-hidden-in-a-2021-remaster/'],
    },
    {
      id:'key-lento-liberty-memoir',title:'Read the Liberty City memoir',region:'leonida-keys',
      pin:'magazine-041',aliases:['Lethal by Design','GTA IV book','Jason house table'],
      summary:'During Chapter 1, read Lethal by Design at Jason’s house in Key Lento.',
      steps:[['Find the round table','Enter the house on Peach Palm Drive and look near the back door. The pin shows the Chapter 1 copy.'],
        ['Open the book','Read the memoir and look for its reference to Liberty City in 2008. Check your reading collection in the in-game Progress menu.']],
      source:'gta-6-secrets/gta-6-liberty-city-memoir-book',
      evidence:['Push Square','https://www.pushsquare.com/guides/gta-6-magazines-books-and-comics-locations'],
    },
    {
      id:'vespucci-film-car',title:'Find the green Penumbra FF',region:'vice-city',
      pin:'standout-vehicle-086',aliases:['Paul Walker car','Fast and Furious Eclipse','green tuner','Vespucci Island garage'],
      summary:'Look for the movie tribute in a villa garage on Vespucci Island, west of Vice Beach.',
      steps:[['Locate the villa garage','Start at the recorded vehicle pin on Vespucci Island. Use the attached capture to identify the car.'],
        ['Identify the special finish','Look for the bright green body, side graphics and rear wing. Mark this find once you have seen the tribute car.']],
      source:'gta-6-secrets/gta-6-paul-walker-eclipse-location',
      evidence:['Vice Keys','https://getvicekeys.com/guides/gta-6-paul-walker-car-location'],
    },
    {
      id:'trinity-apartments',title:'Visit Dexter’s apartment building',region:'vice-city',
      pin:'easter-egg-003',aliases:['Trinity Apartments','Dexter Morgan','Washington Island'],
      summary:'Visit the waterfront apartment block on Washington Island that recreates the setting of Dexter.',
      steps:[['Identify Trinity Apartments','In eastern Vice City, look near Vice Beach Top Fun Drones for the light-blue building with a rounded stairwell.'],
        ['Check the exterior','The apartment door is locked. Explore the rooftop and look along the dock for the references to the show.']],
      source:'gta-6-secrets/gta-6-dexter-apartment-location',
      evidence:['Dexerto','https://www.dexerto.com/gta/gta-6-players-find-dexters-apartment-serial-killer-kit-and-can-even-steal-his-boat-3429888/'],
    },
  ];
  for (const hunt of hunts) {
    const guide=addGuide(hunt.id,hunt.title,'Easter eggs',1,hunt.summary,hunt.steps,{
      region:hunt.region, aliases:hunt.aliases, source:base+hunt.source, sourceLabel:'Grind Coast', references:[hunt.evidence],
      checked:'2026-12-02', stepPaths:['#discover/'+hunt.pin], huntPin:hunt.pin,
    });
    companionGuides.push(guide);
    library.push(guide);
  }
})();

;
(() => {
  const source = 'research-gta-6-randys-wish-list-car-locations-walkthrough';
  const other = 'https://allthings.how/gta-6-randys-wish-list-car-locations/';
  // A vehicle request pin identifies a community sighting. A district search is a broader reference.
  const requests = [
    ['Granforma Zorrusso','Ocean Beach. Go to Hathaway Apartments and check the east side of the ground-floor parking area during Clonin’ Keys, Makin’ Gs. This delivery opens the wish list.','vehicle-request-013'],
    ['Pegassi Vitello','Waning Sands. Look in the grounds of the mansion on the southeastern tip.','vehicle-request-006'],
    ['Pegassi Infernus','Crosstown. The police parking garage has a reported pickup on level seven.','vehicle-request-011'],
    ['Buckingham Windsor Drop','Bayside. Inside the dealer west of Dynamix Fitness, look in the northeast corner.','Bayside'],
    ['Pegassi Toros','Southside. Check the middle of the three hexagonal showrooms. Northern Capri is another reported sighting.','Southside'],
    ['Pegassi Tempesta','Tallaloko Resort. Check the second cabin’s driveway. A separate sighting is on Vespucci Island.','vehicle-request-002'],
    ['Ascot Paragon','Bayside. Check the south corner inside the dealership west of Dynamix Fitness. Another reported spawn is near the Chateau Cellerica runway.','vehicle-request-008'],
    ['Ocelot Jugular','Belville. Look for the residential garage north of Peewees. Another reported pickup is outside Bite on Atlantic Avenue, Vice Beach.','Belville'],
    ['Buckingham Jubilee','Bayside. Inside the dealership west of Dynamix Fitness, look behind the front desk.','Bayside'],
    ['Grotti Itali RSX','Bayside. Look along the south side of the dealership west of Dynamix Fitness. Cars have also been reported on Vespucci Island.','Bayside'],
    ['Pfister Growler','Southside. Check around the northernmost hexagonal showroom and inside it.','Southside'],
    ['Bravado Gauntlet Hellfire','Hamlet. Check the M7 scrapyard. A second reported pickup is under hotel parking southwest of Hair by Clair in Capri.','vehicle-request-016'],
    ['Piccia Furia','Peacock Estates has a reported mansion spawn. On Vespucci Island, check the second driveway north of the central road.','vehicle-request-015'],
    ['Benefactor Dubsta','Bayside. Check the spaces to the left of the dealership entrance, west of Dynamix Fitness.','vehicle-request-017'],
    ['Bravado Banshee','Southside. Check the middle showroom at Sunrise Premium Autos.','vehicle-request-014'],
    ['Gallivanter Baller ST-D','Casanova Island. Check the second residential driveway north of the central road.','Casanova Island'],
    ['Invetero Coquette D10','Ask Randy for his current lead at the showroom and follow the in-game marker. The map also has a community request pin.','vehicle-request-012'],
    ['Truffade Thrax','Dalton Island Club. Check the club car park for the final request.','Dalton Island'],
  ];
  const wish = addGuide('randys-wish-list','Randy’s wish list · where to find the cars','Vehicle requests',3,
    'The Zorrusso is the story delivery. After it, visit Randy at Leonida Auto World or open Map → Robberies → Randy’s Wish List. Tick each car after delivery. Model spawns can vary.',requests.map(([name,body])=>[name,body]),{
      source,sourceLabel:'Vehicle locations · PowerPyx',references:[['Additional vehicle sightings · All Things How',other]],
      aliases:['randys car','randy cars','randy wishlist','randy wish list','key cloner','car requests','where to get randys cars'],
      stepPaths:requests.map(([,,loc])=>loc.startsWith('vehicle-request-')?'#discover/'+loc:'#discover/search/'+encodeURIComponent(loc)),
      encounter:{landmark:'Start with the Hathaway Apartments pickup in Ocean Beach. Deliver wish-list vehicles to Randy’s showroom at Leonida Auto World.',
        discoveryStops:[{id:'fence-009',label:'Randy’s showroom and delivery point'}]},checked:'2026-12-01'
    });
  const patch='https://support.rockstargames.com/articles/2Xfk96a8GyQSMKFrogTzNL/gtavi-title-update-930-087-001-notes-ps5-xbox-series-x-or-s';
  const bugs=addGuide('glitch-help','Glitches and stuck objectives','Troubleshooting',null,
    'Match your symptom to the entry below. The Rockstar fixes listed here are for PS5 and Xbox Series X|S title update 930.087.001, released 30 November 2026.',[
      ['Catering Truck appears twice','Rockstar says the update allows a full game restart to clear the duplicate objective. Close the game from the console home screen, then launch it again.'],
      ['GPS takes you to the wrong destination','The update addresses incorrect routes, early spoken turns and missing minimap directions. Check your installed version before following an older workaround.'],
      ['BuckMe interest stops arriving','Rockstar fixed a blocked interest-payment issue in this version. Check the installed update before changing your account balance.'],
      ['Phone leaves the camera stuck in first person','This camera lock is listed as fixed. Install the update and test the phone again.'],
      ['Unwanted Attention ignores the disguise','Community workaround reported by NiaMeowDB: wait for the equipment wheel to close, then put on the disguise at the garage prompt.'],
      ['Feng Shui stalls at the fridge','Community report: bringing beer from outside can stall this task. Use the beer in Jason’s fridge when the on-screen objective asks.'],
    ],{source:patch,sourceLabel:'Version 930.087.001 · Rockstar Support',references:[['Community observations · NiaMeowDB','https://meowdb.com/gta6/glitches']],
      aliases:['glitches','glitch','gitches','glitchs','bug','bugs','stuck','workarounds','patch notes'],checked:'2026-12-01'});
  for(const guide of [wish,bugs]) {companionGuides.push(guide);library.push(guide);}
})();

function finderTerms(query) {
  const synonyms={randys:'randy',cars:'car',gitches:'glitch',gitch:'glitch',glitches:'glitch',glitchs:'glitch',eggs:'egg',secrets:'secret'};
  const skip=new Set(['where','can','could','i','me','do','does','how','to','get','is','are','the','a','an','my','of','in','find','all','please','buy','purchase','cost','price','sell','sells','which','gta','vi','6']);
  return normalise(query).split(' ').filter(t=>!skip.has(t)).map(t=>synonyms[t] || t);
}

function finderLinks(terms) {
  let links=[];
  function add(title,path,note) {links.push('<li><a data-action="discovery-search" href="'+esc(path)+'">'+esc(title)+'</a><small>'+esc(note)+'</small></li>');}
  const wish=findItem('guide','randys-wish-list');
  const carTerms=terms.filter(term=>!['randy','car','request','requests','wish','list'].includes(term));
  const related=carTerms.length && wish.steps.find(step=>carTerms.every(t=>normalise(step.title).includes(t)));
  if(terms.includes('randy') || related) add(wish.title,'#guides/guide/'+wish.id,
    allowed(wish,state)?(related?.body || '18 requests · start, pickup areas and showroom'):'Chapter 3 · open to review spoiler settings');
  if(allowed(wish,state) && (related || (terms.includes('randy') && !carTerms.length))) {
    const step=related || wish.steps[0],path=wish.stepPaths[wish.steps.indexOf(step)];
    if(path?.startsWith('#discover/vehicle-request-')) {
      const label=step.title+(related?'':' · first delivery');
      links.push('<li><span>'+esc(label)+'</span>'+pinPreviewButton(path,step.title)+'</li>');
    }
  }
  if(terms.some(t=>['glitch','bug','bugs','stuck'].includes(t))) add('Glitches and stuck objectives','#guides/guide/glitch-help','Patch status and community workarounds');
  if(terms.includes('easter') || terms.includes('secret')) add('Easter egg locations','#discover/search/Easter%20Egg','Open the map’s Easter egg collection · contains spoilers');
  if(terms.length) {
    for (const [section,records] of [['vehicles',vehicleResearch],['wildlife',wildlifeResearch]]) {
      const names=records.map(r=>section==='vehicles'?r[0]:r.name);
      const matches=names.filter(name=>terms.every(t=>normalise(name).includes(t))).slice(0,4);
      for(const name of matches) add(name,'#database/'+section+'/q='+encodeURIComponent(name),section==='vehicles'?'Vehicle database':'Wildlife database');
    }
  }
  return links.length?'<section class="map-search-matches"><h3>Where to find it</h3><ul>'+links.join('')+'</ul></section>':'';
}

;
// Stable guide IDs keep checklist records independent of the mission index order.
(() => {
  const routes = [
    {
      id: "story-ch5-bird-in-the-hand",
      source: "research-gta-6-bird-in-the-hand-walkthrough",
      region: "vice-city",
      placeId: null,
      landmark: "Tequesta Retreat penthouse → coast guard base → Key Lento → hangar",
      precision: "The pin locates the building. The room and current mission marker are inside the penthouse.",
      prerequisite: "Finish Starting from Zero in Chapter 4.",
      summary: "Find Giorgio in the gym, identify Lucia’s survey targets and take over the helicopter controls when prompted.",
      steps: [
        ["Dress and go downstairs", "Use the bedroom wardrobe, then go down one floor. The door beside the lifts leads into the gym where Giorgio is waiting."],
        ["Identify the four survey targets", "Fly to the base marker. As Lucia, look at the open garage and the group by the pallet near the water. After the helicopter turns, inspect the drawbridge and the boat by the dock."],
        ["Meet Kevin near Key Lento", "Follow the bridge marker west of Vice City, then fly south. When the jump starts, land on the marked boat and drive to the next checkpoint."],
        ["Reach the roof hatch", "Stay with Vinny through the night sequence. Follow the hangar objective and enter through the marked hatch on the roof."],
        ["Board for the return flight", "As Lucia, operate the walkway console at the end of the hangar. When the helicopter backs out, board on cue and complete the character-switch prompts during the flight."],
      ],
      stops: [
        ["safehouse-006", "Pegassi Residences penthouse"],
      ],
    },
    {
      id: "story-ch5-taking-liberties",
      source: "research-gta-6-taking-liberties-walkthrough",
      region: "vice-city",
      placeId: null,
      landmark: "Tequesta Retreat penthouse, spa beside the gym → Giorgio’s office",
      precision: "The pin locates the building. The room and current mission marker are inside the penthouse.",
      prerequisite: "Finish Bird in the Hand.",
      summary: "The spa and the office are two separate stops in this short conversation mission.",
      steps: [
        ["Meet Giorgio in the spa", "Back at the penthouse, head for the gym. Take the marked room beside it and approach Giorgio in the spa."],
        ["Follow him to his office", "Wait for him to stand, then stay with him upstairs. Let the office conversation finish. Vinny and Mattia become available separately afterwards."],
      ],
      stops: [
        ["safehouse-006", "Pegassi Residences penthouse"],
      ],
    },
    {
      id: "story-ch5-doggie-bag",
      source: "research-gta-6-doggie-bag-meet-vinny-walkthrough",
      region: "vice-city",
      placeId: null,
      landmark: "Tequesta Retreat pool balcony → ship’s upper deck → southeast helipad",
      precision: "The pin locates the building. The room and current mission marker are inside the penthouse.",
      prerequisite: "Finish Taking Liberties, then meet Vinny on the balcony beside the pool.",
      summary: "Find Rocco on the ship and bring him to the waiting helicopter.",
      steps: [
        ["Meet Vinny and board", "Start beside the penthouse pool. When control returns as Lucia, enter the open loading bay and follow the marker through the blue Storage door to the ship."],
        ["Reach the upper deck", "Follow the interior route to the lift and ride up. Head outside, turning southeast along the ship towards the pool. Look for Rocco nearby."],
        ["Bring Rocco with you", "Let the dog approach, focus on him and select the biscuit interaction. Wait for the objective to change to the landing zone."],
        ["Find the helipad", "Follow the outer deck towards the far southeast end. Board the waiting helicopter to finish the pickup."],
      ],
      stops: [
        ["safehouse-006", "Pegassi Residences penthouse"],
      ],
    },
    {
      id: "story-ch5-vc-baby",
      source: "research-gta-6-vc-baby-talk-to-mattia-walkthrough",
      region: "vice-city",
      placeId: null,
      landmark: "Tequesta Retreat penthouse → garage lift → hospital northeast of the building",
      precision: "The penthouse pin locates Kat and Mattia’s starting building. Enter the garage through the car lift during the driving branch.",
      prerequisite: "Finish Taking Liberties and approach Kat and Mattia at the penthouse.",
      summary: "Choose whether to help Mattia. Accepting opens a timed hospital drive and changes a later credits scene.",
      steps: [
        ["Follow Mattia to the lift", "Start the conversation with Kat and Mattia, then walk with them to the elevator. Accept Mattia’s request to drive him, or refuse to end the mission here."],
        ["Get the fob if you accepted", "Stay near the living area while Lucia draws Dardan away. When his phone lands in the pool, take the key fob from the couch."],
        ["Use the car lift", "Rejoin Mattia by the car elevator. Ride down and choose a vehicle in Giorgio’s garage."],
        ["Make the hospital visit", "Take the hospital marker northeast. You have just under four minutes. Follow Mattia indoors when you arrive and stay for the return to the penthouse."],
      ],
      stops: [
        ["safehouse-006", "Pegassi Residences penthouse"],
        ["garage-013", "Pegassi Residences garage"],
      ],
    },
    {
      id: "story-ch5-operation-savage-glory",
      source: "research-gta-6-operation-savage-glory-walkthrough",
      region: "vice-city",
      placeId: null,
      landmark: "Tequesta Retreat penthouse → marked bridge → cargo ship → National Coast Guard offices",
      precision: "The pin locates the building. The room and current mission marker are inside the penthouse.",
      prerequisite: "Complete both Doggie Bag and VC Baby. Meet Vinny upstairs.",
      summary: "Follow both protagonists through the bridge, ship and cargo pickup. The completion scene restores your equipment and opens the penthouse.",
      steps: [
        ["Reach the first checkpoint", "Meet Vinny upstairs in the penthouse. As Lucia, drive the boat to the marked pier and finish the on-screen bridge objective."],
        ["Stay with Rocco on deck", "The game switches to Jason. After landing, follow Rocco between the marked containers. Each interaction advances his search. Board Kevin’s helicopter when it arrives."],
        ["Follow Vinny below the bridge", "Back as Lucia, finish the control-room interaction. Enter the water, follow Vinny through the marked tunnel and continue to the coast guard offices."],
        ["Open the shutter", "Find the large garage room inside the building and use the shutter interaction. When the view switches to Jason, follow the flight marker back towards the base."],
        ["Finish the cargo pickup", "Follow the truck and switch characters on cue until Lucia gets the winch prompt. Attach it and complete the return flight. Check the penthouse for your recovered gear."],
      ],
      stops: [
        ["safehouse-006", "Pegassi Residences penthouse"],
      ],
    },
    {
      id: "story-ch5-honest-abe",
      source: "research-gta-6-honest-abe-negotiate-a-deal-with-abe-walkthrough",
      region: "vice-city",
      placeId: null,
      landmark: "Pegassi Residences exit → Abe’s office in Downtown Vice City",
      precision: "The penthouse pin identifies the departure building. Abe’s office gets its own story marker after you leave.",
      prerequisite: "Complete Operation Savage Glory.",
      summary: "Leave the penthouse to trigger the next meeting and reopen free roam after Abe’s conversation.",
      steps: [
        ["Step outside the penthouse", "After Operation Savage Glory, leave the residence for the first time. The story updates to the office visit."],
        ["Meet Abe downtown", "Go to the marked Lucretia Law Firm and enter the office. Watch the conversation, then leave to resume free roam and see Abe’s fee in the story list."],
      ],
      stops: [
        ["safehouse-006", "Pegassi Residences penthouse"],
      ],
    },
    {
      id: "story-ch5-unfinished-business",
      source: "research-gta-6-unfinished-business-walkthrough",
      region: "vice-city",
      placeId: null,
      landmark: "Story list and phone → Lucretia Law Firm, Downtown Vice City",
      precision: "This planning objective appears in the Story list. The next physical destination is Abe’s office after payment.",
      prerequisite: "Finish Honest Abe.",
      summary: "Use the last free-roam interval before the two-part finale. Your banking app and the law firm’s reply tell you when it is ready.",
      steps: [
        ["Find the entry in Story", "Open the map’s Story section after leaving Abe. Unfinished Business appears there without a new waypoint. Use this interval for remaining errands."],
        ["Prepare your balance", "Keep $150,000 available for the law firm. Review Family Savings before meeting Abe again: the finale affects cash on hand, while deposited family funds are preserved."],
        ["Check the new message", "Pay Abe through BuckMe and wait for the firm’s reply. Its suggested $2 million family balance is optional for starting the finale."],
        ["Choose when to return", "Go to Abe’s Downtown office when you are ready for two consecutive missions. Choose Postpone at the confirmation to keep exploring."],
      ],
      stops: [
      ],
    },
    {
      id: "story-ch5-pay-abes-fee",
      source: "research-gta-6-pay-abes-fee-walkthrough-chapter-5",
      region: "vice-city",
      placeId: null,
      landmark: "BuckMe on the in-game phone, after the Downtown law office meeting",
      precision: "The payment is made entirely on the in-game phone. No trip or pin is required.",
      prerequisite: "Finish Honest Abe and have $150,000 available.",
      summary: "Send the Chapter 5 fee to the correct recipient and watch the Story list update.",
      steps: [
        ["Check the active fee", "Open the Story list after leaving Abe’s office. The Chapter 5 objective asks for $150,000. The earlier Chapter 4 payment was $75,000."],
        ["Pay Lucretia Law Group", "Open BuckMe on the phone. Select the law group and send $150,000. Confirm that the objective clears once."],
        ["Look for Abe’s invitation", "Read the follow-up message and use the office marker when ready to start Protective Custody."],
      ],
      stops: [
      ],
    },
    {
      id: "story-ch5-protective-custody",
      source: "research-gta-6-protective-custody-walkthrough",
      region: "vice-city",
      placeId: null,
      landmark: "Abe’s Downtown office → Pegassi penthouse → southeast Panos Plaza → Hamlet precinct and warehouse",
      precision: "The precinct and penthouse pins are route landmarks. Start at Abe’s own Downtown story marker.",
      prerequisite: "Pay Abe’s $150,000 fee. Accepting his office prompt starts both final missions in sequence.",
      summary: "Keep track of the drop bench and each character switch on the trip from the plaza to Hamlet.",
      steps: [
        ["Confirm at Abe’s office", "Choose Postpone for more free roam or accept to continue. Drive back to the penthouse and play Lucia’s shot at the pool table."],
        ["Find the drop bench", "As Jason, head to the far southeast corner of Panos Plaza. Sit on the marked bench, then return towards Dardan after the pickup."],
        ["Follow the precinct sequence", "Walk with Fitzroy to the holding cell. When the game cuts to Lucia, complete the transport escape prompts and ride south towards Jason."],
        ["Reach the warehouse", "As Jason, follow Fitzroy through the station. Continue toward the east exit, then the armoury. Cross to the marked warehouse when the objective changes."],
        ["Bring the two routes together", "Lucia resumes on Hamlet’s outskirts. Follow the warehouse marker to Jason and complete the final encounter with Méndez. The next mission begins automatically."],
      ],
      stops: [
        ["police-station-008", "Hamlet Police Station"],
        ["safehouse-006", "Pegassi Residences penthouse"],
      ],
    },
    {
      id: "story-ch5-the-end-of-the-road",
      source: "research-gta-6-the-end-of-the-road-walkthrough",
      region: "leonida-keys",
      placeId: "key-lento",
      landmark: "Brian’s hangar in Key Lento → Tequesta Retreat → Cal’s house → Fleming Key",
      precision: "Key Lento is the printed island label. The penthouse pin marks the building in the middle of the route.",
      prerequisite: "Protective Custody leads straight into this finale.",
      summary: "Retrieve the hard drive, reunite in the garage and make the final choice at Fleming Key.",
      steps: [
        ["Leave Brian’s hangar", "Prepare at the hangar, then walk out of the pink minimap zone. After the flight, guide Jason to the back office and approach Giorgio’s desk to connect Cal’s equipment."],
        ["Recover the drive", "Play through Lucia’s flight section. Back inside as Jason, climb the collapsed floor opposite and go around the lifts to reach the office. Collect the drive from the floor."],
        ["Reunite in the garage", "As Lucia, run to the far end of the falling crane and use the jump prompt. As Jason, descend the lift shaft and help her out from under the debris."],
        ["Reach Cal’s house", "Cross to the blue car on the far side of the garage. Complete the car sequence and take the lift at the construction site. Follow the new driving marker to Cal."],
        ["Choose at Fleming Key", "Drive south until the car stops. Swim For It leaves Lucia free and Jason in prison. No Surrender ends with both protagonists dead. The credits reflect your choice."],
      ],
      stops: [
        ["safehouse-006", "Pegassi Residences penthouse"],
      ],
    },
  ];

  for (const route of routes) {
    const mission = missions.find((item) => item.chapter === 5 && item.source === route.source);
    if (!mission) continue;
    const guide = addGuide(route.id, mission.title, "Story missions", 5, route.summary, route.steps, {
      checked: "2026-12-01",
      missionId: mission.id,
      region: route.region,
      source: route.source,
      sourceLabel: "Mission research · PowerPyx",
      prerequisite: route.prerequisite,
      aliases: [route.landmark],
      encounter: {
        landmark: route.landmark,
        placeId: route.placeId,
        precision: route.precision,
        discoveryStops: route.stops.map(([id, label]) => ({ id, label })),
      },
    });
    mission.guide = guide.id;
    mission.region = route.region;
    companionGuides.push(guide);
    library.push(guide);
  }
})();
