import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {MongoClient} from 'mongodb'
import {createMailer} from '../server/mail.js'
import {createApp} from '../server/api.js'

test('MongoDB handles member access, stories, staff updates and booking prices', async t => {
  const client = new MongoClient('mongodb://127.0.0.1:27017',{serverSelectionTimeoutMS:3000})
  await client.connect()
  const db = client.db('ettara_test_' + randomUUID().replaceAll('-',''))
  t.after(async () => {
    try {await db.dropDatabase()} finally {await client.close()}
  })
  const password = randomUUID()
  const messages = []
  const notify = createMailer({key:randomUUID(),from:'club@example.org',send:async (_,options) => {
    messages.push(JSON.parse(options.body))
    return {ok:true}
  }})
  const app = await createApp(db,password,notify)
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
  const {reference,emailStatus} = await res.json()
  assert.equal(emailStatus,'accepted')
  assert.equal(messages.length,1)
  assert.deepEqual(messages[0].to,[email])
  assert.ok(messages[0].text.includes(reference))
  assert.match(messages[0].text,/pending club approval/)
  const bookings = await db.collection('bookings').find().toArray()
  assert.equal(bookings.length,1)
  assert.equal(bookings[0]._id.toString(),reference)
  assert.equal(bookings[0].drinksUSD,72)

  const details = {name:'Jules', email, password:randomUUID()}
  const joined = await send('community/join',details)
  assert.equal(joined.status,201)
  assert.equal((await send('community/join',details)).status,409)
  assert.equal((await send('community/login',{...details,password:randomUUID()})).status,401)
  const memberLogin = await send('community/login',details)
  assert.equal(memberLogin.status,200)
  const memberCookie = memberLogin.headers.get('set-cookie').split(';')[0]
  const community = 'http://127.0.0.1:' + server.address().port + '/api/community'
  const memberHeaders = {cookie:memberCookie,'Content-Type':'application/json'}
  const me = () => fetch(community+'/me',{headers:memberHeaders}).then(r => r.json())
  assert.equal((await me()).member.name,details.name)
  const memory = {title:'Coffee night',date:'2025-02-10',cover:'flight',body:'A great evening.',author:'Fake name'}
  const publish = data => fetch(community+'/stories',{method:'POST',headers:memberHeaders,body:JSON.stringify(data)})
  assert.equal((await send('community/stories',memory)).status,401)
  assert.equal((await publish({...memory,date:'2099-01-01'})).status,400)
  const published = await (await publish(memory)).json()
  const feed = () => fetch(community+'/stories').then(r => r.json())
  const first = (await feed()).stories[0]
  assert.equal(first._id,published.story._id)
  assert.equal(first.author,'Jules')
  assert.equal(first.accountId,undefined)
  assert.equal(first.email,undefined)
  await fetch(community+'/logout',{method:'POST',headers:memberHeaders,body:'{}'})
  assert.equal((await me()).member,null)

  const base = 'http://127.0.0.1:' + server.address().port + '/api/admin'
  assert.equal((await fetch(base + '/overview')).status,401)
  assert.equal((await send('admin/login',{password:'incorrect'})).status,401)
  const staff = {email,password:randomUUID()}
  assert.equal((await send('admin/login',details)).status,401)
  assert.equal((await send('admin/signup',{...staff,code:randomUUID()})).status,403)
  assert.equal((await send('admin/signup',{...staff,code:password})).status,201)
  assert.equal((await send('admin/signup',{...staff,email:'other@example.org',code:password})).status,409)
  const login = await send('admin/login',staff)
  assert.equal(login.status,200)
  const cookie = login.headers.get('set-cookie').split(';')[0]
  const other = (await createApp(db,'')).listen(0,'127.0.0.1')
  await once(other,'listening')
  t.after(() => other.close())
  const secondOverview = () => fetch('http://127.0.0.1:' + other.address().port + '/api/admin/overview',{headers:{cookie}})
  assert.equal((await secondOverview()).status,200)
  const overview = () => fetch(base + '/overview',{headers:{cookie}})
  const data = await (await overview()).json()
  assert.equal(data.members.length,1)
  assert.equal(data.subscribers.length,1)
  assert.equal(data.members[0].hash,undefined)
  const updateCatalog = value => fetch(base+'/catalog',{
    method:'PUT',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(value)
  })
  const {catalog} = data
  catalog.menu[0].price = -1
  assert.equal((await updateCatalog(catalog)).status,400)
  catalog.menu[0].price = 16
  catalog.packages[0].name = 'Studio'
  assert.equal((await updateCatalog(catalog)).status,200)
  const live = await (await fetch('http://127.0.0.1:'+server.address().port+'/api/catalog')).json()
  assert.equal(live.packages[0].name,'Studio')
  await db.collection('settings').updateOne({_id:'catalog'},{$set:{menu:live.menu.slice(0,4)}})
  const expanded = (await (await overview()).json()).catalog
  assert.equal(expanded.menu[0].price,16)
  assert.equal(expanded.menu.length,12)
  assert.equal(expanded.packages[0].name,'Studio')
  const tasting = {name:'Jules',email,packageId:'board',date:'2099-02-10',time:'20:00',guests:4,
    notes:'Private V60 tasting',expectedUSD:52,drinks:{
      flight:{option:'Original',quantity:1},latte:{option:'Oat milk',quantity:1},
      espresso:{option:'Decaf',quantity:1},citrus:{option:'Unsweetened',quantity:1},
      cocoa:{option:'No marshmallows',quantity:1}
    }}
  assert.equal((await send('bookings',tasting)).status,201)
  const savedTasting = await db.collection('bookings').findOne({notes:tasting.notes})
  assert.equal(savedTasting.drinksUSD,52)
  assert.equal(savedTasting.items.length,5)
  const session = {name:'Jules',email,tastingId:'pour',date:'2099-06-20',time:'19:00',guests:3}
  assert.equal((await send('tastings',{...session,tastingId:'board'})).status,400)
  assert.equal((await send('tastings',{...session,date:'2000-01-01'})).status,400)
  const receipt = await (await send('tastings',session)).json()
  const after = await (await overview()).json()
  assert.equal(after.tastings[0]._id,receipt.reference)
  assert.ok(!after.events.some(row => row._id === receipt.reference))
  const decision = await fetch(base+'/tastings/'+receipt.reference,{
    method:'PATCH',headers:{cookie,'Content-Type':'application/json'},
    body:JSON.stringify({status:'confirmed',previous:'requested'})
  })
  assert.equal(decision.status,200)
  assert.match(messages.at(-1).subject,/Private tasting confirmed/)
  assert.equal((await db.collection('tastings').findOne()).status,'confirmed')
  const booking = {name:'Jules',email,packageId:'board',date:'2099-01-01',time:'19:00',
    guests:2,drinks:{nitro:{option:'Original',quantity:2}}}
  assert.equal((await send('bookings',{...booking,expectedUSD:24})).status,409)
  assert.equal((await send('bookings',{...booking,expectedUSD:32})).status,201)
  assert.equal((await db.collection('bookings').findOne({packageId:'board',date:booking.date})).drinksUSD,32)
  const moderate = hidden => fetch(base+'/stories/'+first._id,{
    method:'PATCH',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify({hidden})
  })
  assert.equal((await moderate(true)).status,200)
  assert.ok(!(await feed()).stories.some(s => s._id === first._id))
  assert.equal((await moderate(false)).status,200)
  assert.equal((await feed()).stories[0]._id,first._id)
  assert.equal(data.events[0]._id,reference)
  const change = (status, auth = cookie) => fetch(base + '/bookings/' + reference,{
    method:'PATCH',headers:{cookie:auth,'Content-Type':'application/json'},
    body:JSON.stringify({status,previous:'requested'})
  })
  assert.equal((await change('confirmed','')).status,401)
  assert.equal((await change('invalid')).status,400)
  assert.equal((await change('confirmed')).status,200)
  assert.equal((await change('declined')).status,409)
  assert.equal(messages.filter(m => m.text.includes(reference)).length,2)
  assert.match(messages.at(-1).subject,/Event confirmed/)
  const refreshed = await (await overview()).json()
  assert.equal(refreshed.events.find(event => event._id === reference).status,'confirmed')
  await fetch(base + '/logout',{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:'{}'})
  assert.equal((await overview()).status,401)
  assert.equal((await secondOverview()).status,401)
})

test('mail failures are reported without throwing',async () => {
  const booking = {_id:randomUUID(),status:'confirmed',email:'test@example.org'}
  assert.equal(await createMailer({key:''})(booking),'unconfigured')
  const offline = createMailer({key:randomUUID(),from:'club@example.org',send:async () => {throw Error()}})
  assert.equal(await offline(booking),'failed')
})
