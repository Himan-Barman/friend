import portrait from '../assets/brishti-baddie.jpg'
import kitchen from '../assets/gallery-masterchef.jpg'
import fuchka from '../assets/gallery-fuchka.jpg'
import kailash from '../assets/gallery-kailash.jpg'
import drama from '../assets/gallery-drama.jpg'
import books from '../assets/gallery-books.jpg'
import hair from '../assets/gallery-hair-stache.jpg'
import pen from '../assets/gallery-pen-stache.jpg'

export const MEMORY_PHOTOS = [
  { id: 'kitchen', src: kitchen, title: 'Chef Kuchupuchu’s Kitchen', caption: 'Paneer Masala, Veg Pulao, Chana, Roti and Gulab Jamun. Official taste-tester reporting for duty!' },
  { id: 'fuchka', src: fuchka, title: 'The Fuchka Champion Battle', caption: 'Scoreboard on the line and full dramatic pout mode. Only one Fuchka Champion leaves standing!' },
  { id: 'kailash', src: kailash, title: 'Kailash Yatra Together', caption: 'Snowy mountain winds, camera ready, and goofy selfies at Kailash.' },
  { id: 'drama', src: drama, title: 'Roasting vs. Dramatic Pout', caption: 'Unlimited roasting on the left, iconic Future Advocate pout on the right.' },
  { id: 'books', src: books, title: 'LLB, MasterChef and Travel Plans', caption: 'Law books, cooking dreams, travel plans, pink mugs, and cookie breaks all in one frame.' },
  { id: 'hair', src: hair, title: 'The Hair-Moustache Incident', caption: 'An instant hair moustache and a Chef Advocate armed with a wooden spoon.' },
  { id: 'pen', src: pen, title: 'LLB Notes vs. Pen Moustache', caption: 'Serious law student energy in yellow, and a pen moustache with full peace-sign vibes.' },
  { id: 'baddie', src: portrait, title: 'Real Baddie', caption: 'Sunset shades certified. Main character energy, as always.' },
] as const

export type MemoryPhoto = typeof MEMORY_PHOTOS[number]
