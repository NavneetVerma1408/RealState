import {
  Accessibility,
  AirVent,
  ArrowUpDown,
  BatteryCharging,
  Bike,
  Building2,
  Baby,
  Bus,
  Car,
  Cctv,
  CircleCheck,
  CloudRain,
  Droplets,
  Dumbbell,
  Fence,
  FireExtinguisher,
  Flame,
  Flower2,
  Footprints,
  Gamepad2,
  Hospital,
  Lightbulb,
  PawPrint,
  Phone,
  School,
  ShieldCheck,
  ShoppingCart,
  Sofa,
  SquareParking,
  Sun,
  Theater,
  TreePine,
  Trees,
  Trophy,
  Users,
  Utensils,
  Warehouse,
  Waves,
  Wifi,
  Wrench,
  type IconNode,
} from 'lucide';

/**
 * Amenity icons (Lucide, ISC licence). The key is what Admin → Amenities stores in Amenity.Icon.
 * Amenities without an icon (or with an unknown key) get one guessed from their name.
 */
export interface AmenityIcon {
  key: string;
  label: string;
  node: IconNode;
}

export const AMENITY_ICONS: AmenityIcon[] = [
  { key: 'lift', label: 'Lift', node: ArrowUpDown },
  { key: 'power-backup', label: 'Power backup', node: BatteryCharging },
  { key: 'security', label: 'Security', node: ShieldCheck },
  { key: 'cctv', label: 'CCTV', node: Cctv },
  { key: 'parking', label: 'Parking', node: SquareParking },
  { key: 'car', label: 'Car', node: Car },
  { key: 'pool', label: 'Swimming pool', node: Waves },
  { key: 'gym', label: 'Gym', node: Dumbbell },
  { key: 'club-house', label: 'Club house', node: Building2 },
  { key: 'play-area', label: "Kids' play area", node: Baby },
  { key: 'garden', label: 'Garden', node: Trees },
  { key: 'park', label: 'Park', node: TreePine },
  { key: 'landscaping', label: 'Landscaping', node: Flower2 },
  { key: 'rain-water', label: 'Rain water harvesting', node: CloudRain },
  { key: 'water', label: 'Water supply', node: Droplets },
  { key: 'gated', label: 'Gated community', node: Fence },
  { key: 'intercom', label: 'Intercom', node: Phone },
  { key: 'fire-safety', label: 'Fire safety', node: FireExtinguisher },
  { key: 'jogging', label: 'Jogging track', node: Footprints },
  { key: 'cycling', label: 'Cycling track', node: Bike },
  { key: 'sports', label: 'Sports', node: Trophy },
  { key: 'indoor-games', label: 'Indoor games', node: Gamepad2 },
  { key: 'community-hall', label: 'Community hall', node: Users },
  { key: 'amphitheatre', label: 'Amphitheatre', node: Theater },
  { key: 'lounge', label: 'Lounge', node: Sofa },
  { key: 'cafeteria', label: 'Cafeteria', node: Utensils },
  { key: 'wifi', label: 'Wi-Fi', node: Wifi },
  { key: 'ac', label: 'Air conditioning', node: AirVent },
  { key: 'solar', label: 'Solar power', node: Sun },
  { key: 'gas', label: 'Gas pipeline', node: Flame },
  { key: 'lighting', label: 'Street lighting', node: Lightbulb },
  { key: 'maintenance', label: 'Maintenance', node: Wrench },
  { key: 'storage', label: 'Storage', node: Warehouse },
  { key: 'pets', label: 'Pet friendly', node: PawPrint },
  { key: 'accessibility', label: 'Wheelchair access', node: Accessibility },
  { key: 'shopping', label: 'Shopping', node: ShoppingCart },
  { key: 'school', label: 'School nearby', node: School },
  { key: 'hospital', label: 'Hospital nearby', node: Hospital },
  { key: 'transport', label: 'Public transport', node: Bus },
  { key: 'check', label: 'Generic (tick)', node: CircleCheck },
];

const BY_KEY = new Map(AMENITY_ICONS.map((i) => [i.key, i]));

/** Name keywords → icon key. Order matters: the first match wins ("car parking" before "park"). */
const GUESSES: [RegExp, string][] = [
  [/lift|elevator/, 'lift'],
  [/power|backup|generator|\bdg\b|inverter/, 'power-backup'],
  [/cctv|camera|surveillance/, 'cctv'],
  [/security|guard|24\s*x\s*7|watchman/, 'security'],
  [/parking|garage/, 'parking'],
  [/pool|swim/, 'pool'],
  [/gym|fitness|workout/, 'gym'],
  [/club/, 'club-house'],
  [/play|kids|children|creche|toddler/, 'play-area'],
  [/rain|harvest/, 'rain-water'],
  [/water|tank|borewell/, 'water'],
  [/landscap|flower/, 'landscaping'],
  [/garden|lawn/, 'garden'],
  [/\bpark\b|green|tree/, 'park'],
  [/gated|boundary|fence|compound/, 'gated'],
  [/intercom|phone/, 'intercom'],
  [/fire|sprinkler/, 'fire-safety'],
  [/jog|walk|track|running/, 'jogging'],
  [/cycl|bicycle|bike/, 'cycling'],
  [/indoor|game|billiard|pool table|table tennis/, 'indoor-games'],
  [/sport|tennis|badminton|court|cricket|basketball|football|squash/, 'sports'],
  [/community|banquet|\bhall\b|party/, 'community-hall'],
  [/amphi|theat|cinema/, 'amphitheatre'],
  [/lounge|lobby|reception/, 'lounge'],
  [/cafe|restaurant|food|dining/, 'cafeteria'],
  [/wi-?fi|internet|broadband/, 'wifi'],
  [/\bac\b|air.?condition|hvac/, 'ac'],
  [/solar/, 'solar'],
  [/gas|png|lpg/, 'gas'],
  [/light/, 'lighting'],
  [/maintenance|housekeeping|repair/, 'maintenance'],
  [/storage|store room|locker/, 'storage'],
  [/\bpets?\b/, 'pets'],
  [/wheelchair|accessib|ramp|disab/, 'accessibility'],
  [/shop|mall|market|store/, 'shopping'],
  [/school|college/, 'school'],
  [/hospital|clinic|medical|pharmacy/, 'hospital'],
  [/metro|bus|transport|station/, 'transport'],
];

/** Icon key suggested by an amenity's name ("check" when nothing matches). */
export function guessAmenityIcon(name: string): string {
  const n = name.toLowerCase();
  return GUESSES.find(([pattern]) => pattern.test(n))?.[1] ?? 'check';
}

/** The icon to show: the chosen key when known, else a guess from the name. */
export function resolveAmenityIcon(icon: string | null | undefined, name: string): AmenityIcon {
  return BY_KEY.get(icon ?? '') ?? BY_KEY.get(guessAmenityIcon(name))!;
}

export function amenityIconByKey(key: string): AmenityIcon | undefined {
  return BY_KEY.get(key);
}
