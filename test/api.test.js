import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {MongoClient} from 'mongodb'
import {createApp} from '../server/api.js'

test('local MongoDB stores a booking and a unique member, rejecting invalid input', async t => {
  const client = new MongoClient('mongodb://127.0.0.1:27017',{serverSelectionTimeoutMS:3000})
  await client.connect()
  const db = client.db('ettara_test_' + randomUUID().replaceAll('-',''))
  t.after(async () => {
    try {await db.dropDatabase()} finally {await client.close()}
  })
  const app = await createApp(db)
  const server = app.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(() => server.close())
  const send = (path,data) => fetch('http://127.0.0.1:' + server.address().port + '/api/' + path,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  })
  const email = 'demo@example.org'
  for (let n=0; n<2; n++) assert.equal((await send('members',{email})).status,200)
  assert.equal(await db.collection('members').countDocuments(),1)
  assert.equal((await send('bookings',{})).status,400)
  const res = await send('bookings',{
    email,name:'Example',packageId:'social',date:'2099-04-10',time:'20:00',guests:12,
    drinks:{flight:{option:'Iced',quantity:4}}
  })
  assert.equal(res.status,201)
  const {reference} = await res.json()
  const bookings = await db.collection('bookings').find().toArray()
  assert.equal(bookings.length,1)
  assert.equal(bookings[0]._id.toString(),reference)
  assert.equal(bookings[0].drinksUSD,72)
})
