import type {
  PerkAddon,
  PersonalizationConfig,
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
    accentColor: '#FF6B8B',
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
    accentColor: '#3BB29D',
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
