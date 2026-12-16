export const packages = [
  { id: 'board', name: 'The Board Room', detail: 'Corporate takeover · Private space' },
  { id: 'social', name: 'Social Gatherings', detail: 'Up to 25 guests · Open bar · Barista service', limit: 25 },
  { id: 'master', name: 'Masterclass Sessions', detail: 'Bean to cup · Tasting flights · Waitlist only' }
]

export const menu = [
  { id: 'nitro', name: 'Nitro Sky', price: 12, detail: 'Double shot, cold foam, lavender infusion', options: ['Original', 'No foam', 'No lavender'] },
  { id: 'flight', name: 'V60 Flight', price: 18, detail: 'Three single origins, Geisha selection', options: ['Original', 'Iced', 'Hot'] },
  { id: 'chai', name: 'Super Chai', price: 10, detail: 'House blend, spicy peppercorn, oat milk', options: ['Original', 'Mild spice', 'Extra spice'] },
  { id: 'ceremony', name: 'Ceremony', price: 14, detail: 'Wuji matcha, raw honey, whisked ritual', options: ['Original', 'Light honey', 'No honey'] },
  { id: 'latte', name: 'Palm Latte', price: 11, detail: 'Iced espresso, coconut milk, palm sugar', options: ['Original', 'Oat milk', 'No added sugar'] },
  { id: 'espresso', name: 'Short Wave', price: 6, detail: 'Double espresso with a dark chocolate finish', options: ['Double', 'Single', 'Decaf'] },
  { id: 'citrus', name: 'Lemon Drop', price: 8, detail: 'Black tea, fresh lemon, cane sugar over ice', options: ['Original', 'Unsweetened', 'Extra lemon'] },
  { id: 'cocoa', name: 'Cloud Cocoa', price: 9, detail: 'Hot dark chocolate, vanilla, mini marshmallows', options: ['Original', 'Oat milk', 'No marshmallows'] },
  { id: 'cappuccino', name: 'Bandra Cap', price: 8, detail: 'Double espresso, steamed milk, cinnamon dust', options: ['Original', 'Oat milk', 'No cinnamon'] },
  { id: 'iced', name: 'Coast Cold Brew', price: 9, detail: 'Slow-steeped coffee over ice with a splash of tonic', options: ['Original', 'No tonic', 'Light ice'] },
  { id: 'orange', name: 'Sunrise Press', price: 7, detail: 'Fresh orange juice with ginger and a pinch of kala namak', options: ['Original', 'No ginger', 'No salt'] },
  { id: 'berry', name: 'Berry Shake', price: 10, detail: 'Strawberries, vanilla ice cream and chilled milk', options: ['Original', 'Extra strawberries', 'Light ice cream'] }
]

export const bestSellers = ['nitro','flight','chai','ceremony','latte','espresso','citrus','cocoa']
export const categories = {
  Coffee: ['cappuccino','iced','nitro','flight','latte','espresso'],
  'Tea & matcha': ['chai','ceremony','citrus'],
  'Juice & treats': ['orange','berry','cocoa']
}

export const tastings = [
  {id:'pour', name:'V60 origins',cover:'flight',detail:'Compare three single origins side by side, guided by a barista.'},
  {id:'espresso',name:'Espresso lab',cover:'espresso',detail:'Explore how grind, dose and extraction change the flavour of a shot.'},
  {id:'matcha',name:'Matcha ritual',cover:'ceremony',detail:'Whisk a bowl of matcha and taste the difference between water and milk preparations.'}
]
export const times = ['19:00', '20:00', '21:00']
export const timeLabel = time => (Number(time.slice(0, 2)) - 12) + ':00 PM'
export const subtotal = (drinks,items = menu) => items.reduce((sum, item) =>
  sum + item.price * (drinks[item.id]?.quantity || 0), 0)

export function venueTime(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(now)
  const {year, month, day, hour, minute} = Object.fromEntries(parts.map(p => [p.type, p.value]))
  return [year, month, day].join('-') + 'T' + hour + ':' + minute
}

export function scheduleError({packageId, date, time, guests}, now) {
  const event = packages.find(p => p.id === packageId)
  if (!event) return 'Choose a package.'
  if (event.limit && guests > event.limit) return 'Social gatherings are limited to 25 guests.'
  return slotError({date,time,guests},now)
}

export function slotError({date,time,guests},now) {
  if (!Number.isSafeInteger(guests) || guests < 1 || guests > 999) return 'Enter a guest count between 1 and 999.'
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date ||
    !times.includes(time) || date + 'T' + time <= venueTime(now)) return 'Choose a future date and time in Mumbai.'
}
