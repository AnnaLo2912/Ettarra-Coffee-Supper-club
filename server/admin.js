import {Router} from 'express'
import {createHash, randomBytes, timingSafeEqual} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {parseCatalog,readCatalog} from './catalog.js'

const digest = text => createHash('sha256').update(text).digest()
const lifetime = 60 * 60 * 1000
const cookieName = 'ettara_staff'

export async function adminRouter(db, password) {
  const router = Router()
  const sessions = db.collection('staffSessions')
  await sessions.createIndex({expiresAt:1},{expireAfterSeconds:0})
  const attempts = new Map()
  const bookings = db.collection('bookings')

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (!password || password.length < 16)
      return res.status(503).json({error:'Staff sign-in is temporarily unavailable.'})
    if (req.method !== 'GET' && !req.is('application/json'))
      return res.status(415).json({error:'Expected JSON.'})
    const token = req.headers.cookie?.split(/; */).find(c => c.startsWith(cookieName + '='))?.slice(cookieName.length + 1)
    if (token) req.staffId = digest(token).toString('hex')
    next()
  })

  router.post('/login', async (req,res) => {
    for (const [ip, entry] of attempts) if (entry.until <= Date.now()) attempts.delete(ip)
    const entry = attempts.get(req.ip) || {count:0, until:Date.now() + 60000}
    if (entry.count >= 6) return res.status(429).json({error:'Wait a minute before trying again.'})
    const value = req.body?.password
    if (typeof value !== 'string' || !timingSafeEqual(digest(value),digest(password))) {
      entry.count++
      attempts.set(req.ip,entry)
      return res.status(401).json({error:'Incorrect staff password.'})
    }
    attempts.delete(req.ip)
    if (req.staffId) await sessions.deleteOne({_id:req.staffId})
    const id = randomBytes(32).toString('hex')
    await sessions.insertOne({_id:digest(id).toString('hex'),expiresAt:new Date(Date.now()+lifetime)})
    res.cookie(cookieName,id,{path:'/api/admin',httpOnly:true,sameSite:'strict',
      secure:req.secure || process.env.NODE_ENV === 'production',maxAge:lifetime})
    res.json({signedIn:true})
  })

  router.post('/logout',async (req,res) => {
    if (req.staffId) await sessions.deleteOne({_id:req.staffId})
    res.clearCookie(cookieName,{path:'/api/admin'})
    res.json({signedIn:false})
  })

  router.use(async (req,res,next) => {
    if (!req.staffId || !await sessions.findOne({_id:req.staffId,expiresAt:{$gt:new Date()}}))
      return res.status(401).json({error:'Please sign in to the club dashboard.'})
    next()
  })

  router.get('/overview', async (req,res) => {
    const [events,members,subscribers,stories,tastings] = await Promise.all([
      bookings.find({}, {projection:{name:1,email:1,guests:1,date:1,time:1,packageId:1,
        timeZone:1,notes:1,status:1,items:1,drinksUSD:1,packageName:1}}).sort({_id:-1}).toArray(),
      db.collection('accounts').find({}, {projection:{name:1,email:1,joinedAt:1}}).sort({joinedAt:-1}).toArray(),
      db.collection('members').find({}, {projection:{email:1,joinedAt:1}}).sort({joinedAt:-1}).toArray(),
      db.collection('stories').find({}, {projection:{accountId:0}}).sort({createdAt:-1}).toArray(),
      db.collection('tastings').find({}).sort({_id:-1}).toArray()
    ])
    res.json({events,members,subscribers,stories,tastings,catalog:await readCatalog(db)})
  })

  router.put('/catalog',async (req,res) => {
    const catalog = parseCatalog(req.body)
    if (!catalog) return res.status(400).json({error:'Check names, descriptions and whole-dollar prices.'})
    await db.collection('settings').updateOne({_id:'catalog'},{$set:catalog},{upsert:true})
    res.json(catalog)
  })

  router.patch('/stories/:id',async (req,res) => {
    const {id} = req.params
    const hidden = req.body?.hidden
    if (typeof hidden !== 'boolean') return res.status(400).json({error:'Choose a visibility setting.'})
    const result = await db.collection('stories').updateOne(
      {_id:ObjectId.isValid(id) ? new ObjectId(id) : id},{$set:{hidden}})
    if (!result.matchedCount) return res.status(404).json({error:'Story not found.'})
    res.json({hidden})
  })

  router.patch(['/bookings/:id','/tastings/:id'], async (req,res) => {
    const {status,previous} = req.body || {}
    const states = ['requested','waitlisted','confirmed','declined']
    if (!ObjectId.isValid(req.params.id) || !states.includes(status) || !states.includes(previous))
      return res.status(400).json({error:'Invalid booking or status.'})
    const collection = req.path.startsWith('/tastings/') ? db.collection('tastings') : bookings
    const result = await collection.updateOne({_id:new ObjectId(req.params.id),status:previous},
      {$set:{status,updatedAt:new Date()}})
    if (!result.matchedCount) return res.status(409).json({error:'This booking changed. Refresh and review it again.'})
    res.json({status})
  })
  return router
}
