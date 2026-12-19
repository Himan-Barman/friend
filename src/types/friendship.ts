export type MascotMood =
  | 'hopeful'
  | 'excited'
  | 'pleading'
  | 'paused'
  | 'celebrating'

export type FlowStage =
  | 'review'
  | 'cancel-1'
  | 'cancel-2'
  | 'paused'
  | 'activated'
  | 'member'

export interface SavedSubscription {
  friendEmail: string
  selectedPlan: PlanId
  selectedPerks: string[]
  passCode: string
  activationTime: string
}

export type PlanId = 'starter' | 'bestie-pro' | 'soulmate-vip'

export interface SubscriptionPlan {
  id: PlanId
  name: string
  tagline: string
  priceLabel: string
  paymentMethod: string
  badge?: string
  accentColor: string
  bgTint: string
  features: string[]
  stickerType: StickerKind
  photoSrc?: string
  photoAlt?: string
}

export interface PerkAddon {
  id: string
  label: string
  emoji: string
  costNote: string
  description: string
}

export type StickerKind =
  | 'mochi'
  | 'real-baddie'
  | 'boba'
  | 'kinder-joy'
  | 'chocolate-bar'
  | 'sparkle-cat'
  | 'cozy-frog'
  | 'love-letter'
  | 'rain-cloud'
  | 'star-trophy'
  | 'disco-heart'

export interface StickerCatalogItem {
  kind: StickerKind
  label: string
  caption: string
}

export interface PlacedSticker {
  uid: string
  kind: StickerKind
  x: number // percentage 8..92
  y: number // percentage 10..88
  rotate: number
  scale: number
}

export interface PersonalizationConfig {
  friendName: string
  senderName: string
  ownerEmail: string
  customNote: string
  yearsLabel: string
}

export type EmailDeliveryStatus =
  | 'idle'
  | 'sending'
  | 'sent'
  | 'not_configured'
  | 'error'

export interface EmailDeliveryState {
  status: EmailDeliveryStatus
  message: string
}
