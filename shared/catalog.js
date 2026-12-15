export const packages = [
  { id: 'board', name: 'The Board Room', detail: 'Corporate takeover · Private space' },
  { id: 'social', name: 'Social Gatherings', detail: 'Up to 25 guests · Open bar · Barista service', limit: 25 },
  { id: 'master', name: 'Masterclass Sessions', detail: 'Bean to cup · Tasting flights · Waitlist only' }
]

export const menu = [
  { id: 'nitro', name: 'Nitro Sky', price: 12, detail: 'Double shot, cold foam, lavender infusion', options: ['Original', 'No foam', 'No lavender'] },
  { id: 'flight', name: 'V60 Flight', price: 18, detail: 'Three single origins, Geisha selection', options: ['Original', 'Iced', 'Hot'] },
  { id: 'chai', name: 'Super Chai', price: 10, detail: 'House blend, spicy peppercorn, oat milk', options: ['Original', 'Mild spice', 'Extra spice'] },
  { id: 'ceremony', name: 'Ceremony', price: 14, detail: 'Wuji matcha, raw honey, whisked ritual', options: ['Original', 'Light honey', 'No honey'] }
]

export const times = ['19:00', '20:00', '21:00']
export const timeLabel = time => (Number(time.slice(0, 2)) - 12) + ':00 PM'
export const subtotal = drinks => menu.reduce((sum, item) =>
  sum + item.price * (drinks[item.id]?.quantity || 0), 0)
