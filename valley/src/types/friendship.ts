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
  accentColor: string
  features: string[]
}

export interface PerkAddon {
  id: string
  label: string
  emoji: string
  costNote: string
  description: string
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
