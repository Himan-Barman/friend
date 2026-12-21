import chocolatePhoto from '../assets/chocolate.jpg'
import kinderJoyPhoto from '../assets/kinder-joy.jpg'
import type {
  PerkAddon,
  PersonalizationConfig,
  StickerCatalogItem,
  SubscriptionPlan,
} from '../types/friendship'

export const DEFAULT_PERSONALIZATION: PersonalizationConfig = {
  friendName: 'Brishti',
  senderName: 'Himan',
  ownerEmail: import.meta.env.VITE_OWNER_EMAIL || 'srhimonbarman@gmail.com',
  customNote:
    'Hey Brishti! Your official BestiePass™ subscription with Himan is up for renewal. Choose your tier below and decide whether to activate another year of chaos & good vibes!',
  yearsLabel: 'Official Bestie',
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'starter',
    name: 'Free Tier',
    tagline: 'Sad & angry mode: not talking to you! 🥺😠',
    priceLabel: 'Free',
    paymentMethod: 'Cost: $0 (100% Free!)',
    accentColor: '#7B8CDE',
    bgTint: 'from-[#EEF1FF] to-[#F9FAFF]',
    stickerType: 'rain-cloud',
    features: [
      'I will get super sad & hurt by $0 🥺💔',
      'Officially angry — not talking to you! 😤',
      'Zero bakbak — only dry "hmm" & "ok" replies 😠',
      'Silent treatment until Kinder Joy or Chocolate arrives 🍫',
    ],
  },
  {
    id: 'bestie-pro',
    name: 'Bestie Pro',
    tagline: 'The fan-favorite official renewal',
    priceLabel: '1 Kinder Joy',
    paymentMethod: 'Paid in 1 Kinder Joy 🥚',
    badge: 'MOST LOVED',
    accentColor: '#FF6B8B',
    bgTint: 'from-[#FFF0F5] to-[#FFF9FC]',
    stickerType: 'kinder-joy',
    photoSrc: kinderJoyPhoto,
    photoAlt: 'High-quality studio photo of a Kinder Joy chocolate treat egg',
    features: [
      'Nonstop 2AM Himan bakbak (zero mute button! 🗣️)',
      'First-reader VIP pass to my dramatic poems 📜',
      '24/7 terrible jokes & weird midnight questions 🤔',
      '30 daily reels + unfiltered voice notes (no skip!) 🎙️',
    ],
  },
  {
    id: 'soulmate-vip',
    name: 'Chocolate VIP',
    tagline: 'Lifetime VIP with sweet treat status',
    priceLabel: '1 Chocolate',
    paymentMethod: 'Paid in 1 chocolate bar 🍫',
    badge: 'SWEETEST VIP',
    accentColor: '#3BB29D',
    bgTint: 'from-[#EAFCF7] to-[#F8FFFD]',
    stickerType: 'chocolate-bar',
    photoSrc: chocolatePhoto,
    photoAlt: 'High-quality studio photo of an unwrapped milk chocolate bar',
    features: [
      'Everything in Bestie Pro + breaking-news gossip 🗞️',
      'My full craziness unlocked (zero uninstall button!) 🤪',
      'Random thoughtful surprises & nonstop funny teasing 🎁',
      'Official Kailash Yatra partner unlocked! 🏔️',
    ],
  },
]

export const PERK_ADDONS: PerkAddon[] = [
  {
    id: 'snack-runs',
    label: 'Surprise Treat Drops',
    emoji: '🥚',
    costNote: 'Free w/ smile',
    description: 'Emergency Kinder Joy & chocolate summons.',
  },
  {
    id: 'meme-drops',
    label: '3AM Meme Drops',
    emoji: '📱',
    costNote: '+100 serotonin',
    description: 'Curated reels sent while both pretending to sleep.',
  },
  {
    id: 'rant-hotline',
    label: 'Unfiltered Rant Hotline',
    emoji: '🎙️',
    costNote: 'No judgment',
    description: '6-minute voice notes always listened to on 1x.',
  },
  {
    id: 'movie-nights',
    label: 'Cozy Bad-Movie Nights',
    emoji: '🍿',
    costNote: 'Snacks required',
    description: '90% talking over the movie, 10% plot.',
  },
  {
    id: 'hype-alerts',
    label: 'Outfit & Selfie Hype',
    emoji: '✨',
    costNote: 'Instant boost',
    description: 'Mandatory fire emoji + essay under every post.',
  },
  {
    id: 'pep-talks',
    label: 'Emergency Pep Talks',
    emoji: '🫂',
    costNote: '24/7 SLA',
    description: 'Immediate reminder that you are iconic.',
  },
]

export const FRIENDSHIP_WRAPPED_STATS = [
  {
    label: 'Inside Jokes Created',
    value: '999+',
    subtext: 'None explainable in public',
    sticker: 'sparkle-cat' as const,
    bg: 'bg-[#FFF3CD]/60 border-[#FFE082]',
  },
  {
    label: 'Emergency Vent SLA',
    value: '< 2 min',
    subtext: 'Voice-note ready 24/7',
    sticker: 'kinder-joy' as const,
    bg: 'bg-[#FFE8F0]/70 border-[#FFB6CE]',
  },
  {
    label: 'Real Baddie Energy',
    value: '100/10',
    subtext: 'Sunset shades certified 😎',
    sticker: 'real-baddie' as const,
    bg: 'bg-[#E5FAF4]/70 border-[#A3EAD7]',
  },
  {
    label: 'Snack & Chocolate Tax',
    value: 'Worth It',
    subtext: 'Zero regrets so far',
    sticker: 'chocolate-bar' as const,
    bg: 'bg-[#EEF1FF]/75 border-[#C7D0FA]',
  },
]

export const STICKER_CATALOG: StickerCatalogItem[] = [
  { kind: 'real-baddie', label: 'Real Baddie', caption: 'Main Character' },
  { kind: 'mochi', label: 'Mochi Mascot', caption: 'Certified Bestie' },
  { kind: 'kinder-joy', label: 'Kinder Joy', caption: 'Bestie Pro Tax' },
  { kind: 'chocolate-bar', label: 'Chocolate', caption: 'Sweetest VIP' },
  { kind: 'boba', label: 'Boba Buddy', caption: 'Sweet Treat Time' },
  { kind: 'sparkle-cat', label: 'Sparkle Kitty', caption: 'Pure Good Vibes' },
  { kind: 'cozy-frog', label: 'Sprout Froggy', caption: 'Free Tier Vibes' },
  { kind: 'love-letter', label: 'Heart Mail', caption: 'VIP Priority' },
  { kind: 'star-trophy', label: 'Star Trophy', caption: 'Bestie of the Year' },
  { kind: 'disco-heart', label: 'Candy Heart', caption: '100% Loyal' },
]

export const CANCEL_STAGES = {
  'cancel-1': {
    badge: 'WAIT A SECOND!!',
    title: 'Are you really cancelling your BestiePass™?!',
    subtitle:
      'Think of the orphaned inside jokes! Your free meme & snack delivery pipeline will disconnect immediately.',
    keepButton: 'Wait no, Activate & Renew! 💖',
    leaveButton: 'Yes, cancel anyway 😔',
  },
  'cancel-2': {
    badge: 'LAST CHANCE OFFER 🚨',
    title: 'What if we throw in bonus chocolates & zero judgment?',
    subtitle:
      'Mochi is already packing a very tiny, very dramatic suitcase. Please reconsider before we trigger Puppy-Eye Protocol.',
    keepButton: 'Okay fine! Renew Friendship ✨',
    leaveButton: 'Still pause subscription',
  },
}
