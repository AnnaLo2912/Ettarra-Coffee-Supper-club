import {menu, packages, scheduleError, slotError, subtotal, tastings} from '../shared/catalog.js'

export function cleanEmail(value) {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  return email.length <= 254 && /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email) ? email : null
}

function contact(body) {
  const {name, notes = ''} = body
  const email = cleanEmail(body.email)
  if (!email || typeof name !== 'string' || !name.trim() || name.length > 100)
    return {error: 'Enter your name and a valid email address.'}
  if (typeof notes !== 'string' || notes.length > 600)
    return {error: 'Please keep your notes under 600 characters.'}
  return {name:name.trim(),email,notes:notes.trim()}
}

export function parseTasting(body) {
  const tasting = tastings.find(item => item.id === body?.tastingId)
  if (!tasting) return {error:'Choose a tasting.'}
  const details = contact(body)
  const error = details.error || slotError(body)
  if (error) return {error}
  const {date,time,guests} = body
  return {booking:{...details,tastingId:tasting.id,packageName:tasting.name,
    date,time,guests,timeZone:'Asia/Kolkata',status:'requested',createdAt:new Date()}}
}

export function parseBooking(body, catalog = {menu,packages}) {
  if (!body || typeof body !== 'object') return {error: 'Booking details are required.'}
  const {packageId, date, time, guests, drinks} = body
  const details = contact(body)
  const error = scheduleError(body) || details.error
  if (error) return {error}
  if (!drinks || typeof drinks !== 'object' || Array.isArray(drinks))
    return {error: 'Invalid drinks list.'}
  const items = []
  for (const [id, selection] of Object.entries(drinks)) {
    const item = catalog.menu.find(drink => drink.id === id)
    const {quantity, option} = selection || {}
    if (!item || !Number.isInteger(quantity) || quantity < 1 || quantity > 999 || !item.options.includes(option))
      return {error: 'Check your drink selections.'}
    items.push({id, name:item.name, quantity, option, unitPrice: item.price})
  }
  return {booking: {
    timeZone:'Asia/Kolkata', packageId, packageName:catalog.packages.find(p => p.id === packageId).name,
    date, time, guests, items, drinksUSD: subtotal(drinks,catalog.menu),
    ...details,
    status: packageId === 'master' ? 'waitlisted' : 'requested', createdAt: new Date()
  }}
}
