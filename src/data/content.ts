export const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Rooms & Suites', to: '/rooms' },
  { label: 'Dining', to: '/dining' },
  { label: 'Experiences', to: '/experiences' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'About', to: '/about' },
]

export const HOTEL = {
  name: 'Maison Élysée',
  tagline: 'An Experience Beyond Expectations.',
  location: "Pointe d'Élysée, Mahé, Seychelles",
  shortLocation: 'Mahé · Seychelles',
  phone: '+248 4 000 000',
  reservations: 'reservations@maisonelysee.com',
  concierge: 'concierge@maisonelysee.com',
  address: "Pointe d'Élysée, Mahé, Republic of Seychelles",
  coordinates: "4°40' S · 55°29' E",
  established: 1998,
  currency: 'USD',
}

export const STATS = [
  { value: '34', label: 'Suites & villas' },
  { value: '3', label: 'Restaurants' },
  { value: '400 m', label: 'Private beach' },
  { value: '1998', label: 'Established' },
]

export const DINING = [
  {
    slug: 'elysee-restaurant',
    name: 'Élysée Restaurant',
    kicker: 'Fine dining',
    tagline: 'The main house, after dark.',
    description:
      'Seven courses drawn from the island and the sea, served in the candlelit dining room of the original house. Chef Lucien Roche works with a small brigade and a daily delivery from the fishing boats at Port Glaud; the menu is written each afternoon.',
    detail:
      'The room seats thirty-two. Dinner is a single sitting, so the pace belongs to the table rather than the kitchen. A cellar of old Champagne, Burgundy and island rarities is overseen by our sommelier, and a vegetarian menu of equal length is always available.',
    hours: 'Dinner · 18:30 – 22:30, Tuesday to Sunday',
    dress: 'Elegant',
    setting: 'The Main House',
    image: '/images/dining/elysee-restaurant.jpg',
    imageAlt: 'Élysée Restaurant at candlelight, tables dressed in white linen',
    secondary: '/images/dining/elysee-restaurant-2.jpg',
    secondaryAlt: 'A tasting course of local seafood plated on marble',
    highlights: ['Line-caught jobfish, citrus and wild fennel', 'Aged beef, tamarind and black pepper', 'Island vanilla, salted caramel and cocoa'],
  },
  {
    slug: 'le-jardin',
    name: 'Le Jardin',
    kicker: 'Garden restaurant',
    tagline: 'Breakfast, lunch and the long afternoon.',
    description:
      'A timber pavilion open to the gardens, where breakfast begins with fruit from the estate and lunch is a generous, market-led table. Le Jardin is the room the house uses every day: barefoot, unhurried and full of light.',
    detail:
      'The kitchen cooks over wood and charcoal, with a menu that moves between Creole, French and the wider Indian Ocean. Tables sit under the tamarind trees or at the counter beside the garden; children are welcome, and a smaller menu is made for them.',
    hours: 'Breakfast · 07:00 – 10:30 · Lunch · 12:00 – 15:00, daily',
    dress: 'Resort casual',
    setting: 'The Garden Court',
    image: '/images/dining/le-jardin.jpg',
    imageAlt: "Le Jardin's timber dining room surrounded by foliage",
    secondary: '/images/dining/le-jardin-2.jpg',
    secondaryAlt: 'Garden table set with wine glasses and shared plates',
    highlights: ['Estate fruit, coconut yoghurt and honey', 'Grilled fish of the day, lime and plantain', 'Creole curry of the garden, rice and chutney'],
  },
  {
    slug: 'azure-lounge',
    name: 'Azure Lounge',
    kicker: 'Rooftop dining',
    tagline: 'The last light, and the first cocktail.',
    description:
      'Above the pool, with nothing between the terrace and the horizon. Azure is for aperitifs at six, small plates as the light goes, and dinners that continue long after the stars appear.',
    detail:
      'The terrace seats forty, with low chairs, linen parasols and a bar built around island rums and a very good martini. The food is lighter than in the main house — raw fish, grilled shellfish, flatbreads from the wood oven — and the music stays low enough for conversation.',
    hours: 'Aperitifs · 16:00 · Dinner · 18:00 – 23:00, daily',
    dress: 'Smart casual',
    setting: 'Above the pool',
    image: '/images/dining/azure-lounge.jpg',
    imageAlt: 'Azure Lounge dining terrace above the pool at golden hour',
    secondary: '/images/dining/azure-lounge-2.jpg',
    secondaryAlt: 'Poolside dining room with long tables and low light',
    highlights: ['Tuna crudo, green mango and chilli', 'Wood-fired prawns, garlic butter and lime', 'Dark rum, banana and bitters'],
  },
]

export const EXPERIENCES = [
  {
    slug: 'spa',
    number: '01',
    title: 'The Spa at Élysée',
    kicker: 'Restoration',
    description:
      'Five treatment rooms, a hammam and an outdoor pavilion hidden in the garden. Our therapists work with island plants, warm oils and a pace that refuses to hurry.',
    detail:
      'Rituals last from sixty to one hundred and eighty minutes. Arrive early for the steam room and a glass of lemongrass tea; leave with a bottle of the oil that was blended for you.',
    image: '/images/experiences/spa.jpg',
    imageAlt: 'Outdoor spa pavilion with a linen-draped massage table',
  },
  {
    slug: 'pool',
    number: '02',
    title: 'The Infinity Pool',
    kicker: 'Water',
    description:
      'Thirty-two metres of still water at the edge of the estate, where the pool appears to end and the ocean begins. Cabanas, cold towels and a quiet bar are close at hand.',
    detail:
      'The pool is for guests of the Maison and is kept deliberately uncrowded. Early morning is for laps; late afternoon belongs to the sun loungers and the sound of the reef.',
    image: '/images/experiences/pool.jpg',
    imageAlt: "The estate's infinity pool meeting the ocean horizon",
  },
  {
    slug: 'beach',
    number: '03',
    title: 'The Private Beach',
    kicker: 'The sea',
    description:
      'Four hundred metres of pale sand at Anse d’Élysée, reached by a garden path. Cabanas, kayaks, snorkelling and a beach butler who remembers how you take your drink.',
    detail:
      'The reef lies a short swim from the shore. Our marine team leads guided snorkelling at low tide and can arrange a private boat to the neighbouring islands.',
    image: '/images/experiences/beach.jpg',
    imageAlt: 'White sand and turquoise water at the private beach',
  },
  {
    slug: 'wellness',
    number: '04',
    title: 'Fitness & Wellness',
    kicker: 'Vitality',
    description:
      'A light-filled gym, a shaded yoga pavilion and personal trainers who work to your rhythm. Wellness here is less a programme than a way of keeping the day in balance.',
    detail:
      'Complimentary yoga is held at sunrise and again before dinner. Private sessions, breathwork and guided walks through the estate can be arranged with the concierge.',
    image: '/images/experiences/wellness.jpg',
    imageAlt: 'The estate gym with timber floors and morning light',
  },
  {
    slug: 'events',
    number: '05',
    title: 'Private Events',
    kicker: 'Celebration',
    description:
      'A garden pavilion, a dining room and a terrace above the sea. We host weddings, anniversaries and small gatherings of up to eighty guests, with the same care we give to a table for two.',
    detail:
      'Our events team works with you on menus, flowers, music and timing. The estate can be taken privately for a limited number of days each year.',
    image: '/images/experiences/events.jpg',
    imageAlt: 'Long banquet table dressed for a private celebration',
  },
  {
    slug: 'private-dining',
    number: '06',
    title: 'Private Dining',
    kicker: 'At your table',
    description:
      'Dinner on your terrace, a picnic on a deserted beach, or a tasting in the cellar with the chef. Private dining is arranged around where you would like to be — and how long you would like to stay.',
    detail:
      'Menus are written with you in advance. A dedicated waiter serves the evening; the kitchen does the rest. Available for suites, villas and the penthouse.',
    image: '/images/experiences/private-dining.jpg',
    imageAlt: 'Private dining table with seafood, wine and candles',
  },
]

export const TESTIMONIALS = [
  {
    quote:
      'We came for four nights and stayed seven. What stays with me is the quiet — and the way the team seemed to know what we needed before we did.',
    name: 'Eleanor & James H.',
    location: 'London',
    stay: 'Executive Ocean Suite · November 2025',
  },
  {
    quote:
      'The Garden Villa was perfect for our family. The children lived in the pool; we lived on the terrace. Breakfast appeared as if by magic.',
    name: 'The Ferreira family',
    location: 'Lisbon',
    stay: 'Garden Villa · August 2025',
  },
  {
    quote:
      'Dinner at Élysée was the best meal of our trip, and the sommelier’s pairing made it memorable. A rare place that is both polished and warm.',
    name: 'Daniel K.',
    location: 'Singapore',
    stay: 'Presidential Suite · March 2025',
  },
]

export const GALLERY = [
  { src: '/images/gallery/architecture.jpg', alt: "The Maison's architecture reflected in a still garden pond", category: 'Architecture', caption: 'The main house, from the garden pond' },
  { src: '/images/gallery/pool.jpg', alt: 'Infinity pool blending into the ocean horizon', category: 'The Estate', caption: 'The infinity pool at midday' },
  { src: '/images/gallery/suite.jpg', alt: 'A suite in beige and ivory, made up for the evening', category: 'Rooms', caption: 'An ocean suite, turned down for the evening' },
  { src: '/images/gallery/dining.jpg', alt: 'Table set with crystal, linen and a single stem', category: 'Dining', caption: 'Before service at Élysée' },
  { src: '/images/gallery/spa.jpg', alt: "Heated stone loungers in the spa's quiet room", category: 'Wellness', caption: 'The spa’s quiet room' },
  { src: '/images/gallery/beach.jpg', alt: 'Palm shadows on the beach at sunrise', category: 'The Estate', caption: 'Anse d’Élysée, early' },
  { src: '/images/gallery/garden.jpg', alt: 'A stone path winding through the frangipani garden', category: 'Architecture', caption: 'The garden path to the villas' },
  { src: '/images/gallery/lobby.jpg', alt: "The lobby's modern colonnade and reflecting floor", category: 'Architecture', caption: 'The entrance colonnade' },
  { src: '/images/gallery/cocktails.jpg', alt: 'Tropical cocktails on the Azure Lounge terrace', category: 'Dining', caption: 'At Azure, just before six' },
  { src: '/images/gallery/bath.jpg', alt: 'A guest bathroom with a garden view', category: 'Rooms', caption: 'A bathroom open to the garden' },
  { src: '/images/gallery/dinner.jpg', alt: 'An intimate dinner in the oceanfront pavilion', category: 'Dining', caption: 'A private dinner by the sea' },
  { src: '/images/gallery/sunset.jpg', alt: 'Beach umbrellas at sunset, the tide going out', category: 'The Estate', caption: 'The last hour on the beach' },
]

export const GALLERY_CATEGORIES = ['All', 'Architecture', 'Rooms', 'Dining', 'Wellness', 'The Estate']

export const VALUES = [
  {
    number: 'I',
    title: 'A house, not a hotel',
    text: 'Thirty-four rooms is deliberate. It allows us to know your name, your coffee and the table you prefer — and to keep the estate quiet even when it is full.',
  },
  {
    number: 'II',
    title: 'The island first',
    text: 'Fish from the boats at Port Glaud, fruit from the estate, stone from the hills. We build with what is here, and we protect what makes it worth visiting.',
  },
  {
    number: 'III',
    title: 'Service without theatre',
    text: 'The best hospitality is often invisible. A umbrella moved before the rain, a book remembered, a table held without being asked. We train for the details.',
  },
]

export const TIMELINE = [
  { year: '1998', title: 'The estate', text: 'A private colonial-era house and its gardens are acquired above Anse d’Élysée.' },
  { year: '2003', title: 'The Maison opens', text: 'The main house is restored and opens with twelve rooms and one restaurant.' },
  { year: '2012', title: 'The spa', text: 'The garden spa and hammam are added, followed by the infinity pool.' },
  { year: '2019', title: 'The villas', text: 'Six garden and ocean villas open at the edge of the estate.' },
  { year: '2024', title: 'A new chapter', text: 'The penthouse and Élysée Restaurant complete a decade-long restoration.' },
]

export const CONTACT_SUBJECTS = [
  'Reservation enquiry',
  'Dining reservation',
  'Spa & wellness',
  'Weddings & private events',
  'Press & partnerships',
  'Something else',
]
