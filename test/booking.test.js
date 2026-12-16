import test from 'node:test'
import assert from 'node:assert/strict'
import {parseBooking} from '../server/validation.js'
import {scheduleError,venueTime} from '../shared/catalog.js'

const valid = {
  name:' Sample ', email:'TEST@example.com', packageId:'social', date:'2099-06-15',
  time:'19:00', guests:25, drinks:{chai:{quantity:2,option:'Original',price:1}}
}
test('server uses catalog prices, normalizes contact details and saves requests', () => {
  const {booking} = parseBooking({...valid,drinksUSD:0,status:'confirmed'})
  assert.equal(booking.drinksUSD,20)
  assert.equal(booking.status,'requested')
  assert.equal(booking.email,'test@example.com')
  assert.equal(booking.name,'Sample')
})
test('masterclass uses waitlist status even with no drinks', () => {
  const {booking} = parseBooking({...valid,packageId:'master',drinks:{}})
  assert.equal(booking.status,'waitlisted')
  assert.equal(booking.drinksUSD,0)
})
test('rejects invalid packages, dates, guests, contacts and menu choices', () => {
  for (const bad of [
    {date:'2020-01-01'},{date:'2099-02-29'},{time:'23:00'},{guests:26},{guests:0},
    {guests:1.5},{packageId:'unsupported'},{email:'a@b'},{name:' '},{notes:'x'.repeat(601)},
    {drinks:{other:{quantity:1}}},{drinks:{chai:{quantity:-1,option:'Original'}}},
    {drinks:{chai:{quantity:2,option:'unsupported'}}}
  ]) assert.ok(parseBooking({...valid,...bad}).error,JSON.stringify(bad))
})
test('uses Mumbai time in both seasons and rejects past time slots', () => {
  assert.equal(venueTime(new Date('2027-01-16T00:00Z')),'2027-01-16T05:30')
  const now = new Date('2027-07-15T14:30Z')
  assert.equal(venueTime(now),'2027-07-15T20:00')
  assert.ok(scheduleError({...valid,date:'2027-07-15',time:'20:00'},now))
  assert.equal(scheduleError({...valid,date:'2027-07-15',time:'21:00'},now),undefined)
})
