export const LETTER_ROLES = [
  { emoji: '⚖️', label: 'Future Advocate' },
  { emoji: '👩‍🍳', label: 'Aspiring MasterChef' },
  { emoji: '🗺️', label: 'Travel Enthusiast' },
  { emoji: '🎭', label: 'Little Drama Queen' },
]

export const RENEWAL_LETTER_PARAGRAPHS = [
  "After a whole year of observing you, I've come to one very important conclusion: You are a beautifully confusing combination of a future Advocate, an aspiring MasterChef, a travel enthusiast, and a little drama queen whose mood deserves its own weather forecast! 😂",
  'Your arguments could challenge the Supreme Court, your cooking dreams could impress MasterChef, and your travel plans could keep Google Maps busy for a lifetime!',
  "And your cute little way of making people laugh (sorry, haha 😂), turning ordinary conversations into endless ones, and bringing your own special kind of madness everywhere... well, that's something even you probably don't realise.",
  'Honestly, life would be a little less entertaining without your random stories, silly conversations, and adorable craziness.',
  'So, here I am, presenting three exclusive Friendship Subscription Plans for 2027!',
  'Choose wisely, Your Honour. Your decision is extremely important to this highly unofficial friendship department! 😌',
]

export const LETTER_RULE =
  'One little rule: More memories, more laughter, more adventures, and absolutely no shortage of bakbak! ❤️'

export const LETTER_PS =
  "P.S. You can tease me, laugh at my jokes, disagree with my arguments, and occasionally question my sanity. But please don't let our friendship subscription expire. Some connections are simply too precious to put an expiry date on. ❤️"

export interface TermClause {
  number: number
  text: string
}

export const LETTER_PAGES = [
  { title: 'A year with you', paragraphs: RENEWAL_LETTER_PARAGRAPHS.slice(0, 2) },
  { title: 'The little things', paragraphs: RENEWAL_LETTER_PARAGRAPHS.slice(2, 4) },
  { title: 'Your 2027 invitation', paragraphs: RENEWAL_LETTER_PARAGRAPHS.slice(4) },
  { title: 'One last thing', paragraphs: [LETTER_RULE, LETTER_PS] },
]

export const TERMS_AND_CONDITIONS: TermClause[] = [
  { number: 1, text: 'Laugh at my terrible jokes (fake laughs accepted).' },
  { number: 2, text: 'Answer random midnight philosophy & weird questions.' },
  { number: 3, text: 'Kailash trip together is a mandatory promise! 🏔️' },
  {
    number: 4,
    text: "No pretending on tough days — I'm always here to listen.",
  },
  { number: 5, text: 'Chocolate VIPs occasionally owe bestie chocolates! 🍫' },
]

export const SPECIAL_PRIVILEGES = [
  { emoji: '🗣️', title: 'Unlimited Bakbak Access' },
  { emoji: '📜', title: 'Lifetime Poetry Reading Duties' },
  { emoji: '📱', title: 'Unlimited Memes & Random Conversations' },
  { emoji: '🍫', title: 'Occasional Chocolate Treats' },
  { emoji: '🫂', title: 'Unlimited Support & Encouragement' },
  { emoji: '👑', title: 'Lifetime Bestie Privileges' },
]

export const PROMISE_PARAGRAPHS = [
  'Keep being the wonderfully weird, ambitious, funny, and kind-hearted person you are.',
  'Keep chasing your dreams, winning your little battles, exploring beautiful places, experimenting in the kitchen, and collecting reasons to smile.',
  'I hope 2027 brings you countless beautiful moments. And I hope I get to be part of quite a few of them.',
  "After all, some friendships don't need perfect people. They just need two people who make each other's ordinary days a little more special. 🥹❤️",
]
