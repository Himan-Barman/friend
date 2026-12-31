import type { ValleyTime, ValleyWeather } from './valleyEnvironment'

export type Cloth = 'cotton' | 'silk' | 'wool' | 'raincloth'

export interface BengaliOutfit {
  name: string
  cloth: 'cotton' | 'silk'
  main: string
  pleat: string
  blouse: string
  border: string
  thread: string
  lower: string
  shoe: string
  wrap?: { cloth: Cloth; main: string; fold: string; edge: string }
}

export const BENGALI_WARDROBE = {
  normal: {
    day: {
      brishti: { name: 'Red-bordered ivory sari', cloth: 'cotton', main: '#f1dbb3', pleat: '#c6a88c', blouse: '#a92d47', border: '#ae304b', thread: '#f1c276', lower: '#ecdbc5', shoe: '#863c46' },
      himan: { name: 'Ivory Panjabi and dhoti', cloth: 'cotton', main: '#eadaac', pleat: '#baa58c', blouse: '#f3e5c2', border: '#a8424d', thread: '#d7ac70', lower: '#ebe1c9', shoe: '#74503f' },
    },
    night: {
      brishti: { name: 'Mulberry silk sari', cloth: 'silk', main: '#8c3669', pleat: '#5e2850', blouse: '#502448', border: '#c1556b', thread: '#f3bf72', lower: '#76315c', shoe: '#563049' },
      himan: { name: 'Emerald silk Panjabi', cloth: 'silk', main: '#28746b', pleat: '#214f52', blouse: '#398379', border: '#cfab65', thread: '#ead59c', lower: '#d4c2a6', shoe: '#443344', wrap: { cloth: 'silk', main: '#3a7166', fold: '#265257', edge: '#e0bd78' } },
    },
  },
  rainy: {
    day: {
      brishti: { name: 'Teal sari and coral rain cape', cloth: 'cotton', main: '#3d8b87', pleat: '#26625f', blouse: '#3e6e7f', border: '#d87c75', thread: '#f3bf96', lower: '#3e6570', shoe: '#365359', wrap: { cloth: 'raincloth', main: '#cc6969', fold: '#a65060', edge: '#f0b695' } },
      himan: { name: 'Indigo Panjabi and moss rain cape', cloth: 'cotton', main: '#4e7790', pleat: '#34566e', blouse: '#4a6d83', border: '#cc9e67', thread: '#e4ca94', lower: '#5a676b', shoe: '#334b48', wrap: { cloth: 'raincloth', main: '#657e4d', fold: '#445c46', edge: '#b5c180' } },
    },
    night: {
      brishti: { name: 'Indigo sari and lavender rain cape', cloth: 'silk', main: '#545f9d', pleat: '#384576', blouse: '#535082', border: '#c987af', thread: '#e8bdd0', lower: '#494773', shoe: '#443a57', wrap: { cloth: 'raincloth', main: '#7771a6', fold: '#514f83', edge: '#bdb2dc' } },
      himan: { name: 'Plum Panjabi and ink-blue rain cape', cloth: 'cotton', main: '#855477', pleat: '#554063', blouse: '#705279', border: '#d4a082', thread: '#eac2a0', lower: '#57526b', shoe: '#3a3c57', wrap: { cloth: 'raincloth', main: '#456583', fold: '#30465e', edge: '#8cb3c8' } },
    },
  },
  winter: {
    day: {
      brishti: { name: 'Marigold sari and berry wool shawl', cloth: 'cotton', main: '#c58f4a', pleat: '#9c673f', blouse: '#833948', border: '#963d52', thread: '#f2c587', lower: '#805851', shoe: '#744448', wrap: { cloth: 'wool', main: '#ae4d6d', fold: '#7e3654', edge: '#ed9f9e' } },
      himan: { name: 'Maroon Panjabi and ochre wool shawl', cloth: 'cotton', main: '#81434e', pleat: '#5f3545', blouse: '#954f53', border: '#d49d70', thread: '#f0bd8c', lower: '#bea485', shoe: '#664746', wrap: { cloth: 'wool', main: '#b77b4c', fold: '#895740', edge: '#e3ac73' } },
    },
    night: {
      brishti: { name: 'Royal blue silk sari and mauve wool shawl', cloth: 'silk', main: '#515c9e', pleat: '#354076', blouse: '#5f456e', border: '#967bba', thread: '#dccaed', lower: '#4f486a', shoe: '#523d59', wrap: { cloth: 'wool', main: '#9e77a7', fold: '#704f82', edge: '#eacee0' } },
      himan: { name: 'Midnight Panjabi and glacier-blue wool shawl', cloth: 'cotton', main: '#424d79', pleat: '#323953', blouse: '#53628b', border: '#ada5cc', thread: '#d0c8df', lower: '#827a90', shoe: '#41435f', wrap: { cloth: 'wool', main: '#758ca6', fold: '#526987', edge: '#b7c4da' } },
    },
  },
} as const satisfies Record<ValleyWeather, Record<ValleyTime, Record<'brishti' | 'himan', BengaliOutfit>>>
