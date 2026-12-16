import {Router} from 'express'
import {createHash, randomBytes, timingSafeEqual, scrypt} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {parseCatalog,readCatalog} from './catalog.js'

import {promisify} from 'node:util'
import {cleanEmail} from './validation.js'

const derive = promisify(scrypt)
const digest = text => createHash('sha256').update(text).digest()
const lifetime = 60 * 60 * 1000
const cookieName = 'ettara_staff'

export async function adminRouter(db, signupCode, notify) {
  const router = Router()
  const accounts = db.collection('staffAccounts')
  await accounts.createIndex({email:1},{unique:true})
  const sessions = db.collection('staffSessions')
  await sessions.createIndex({expiresAt:1},{expireAfterSeconds:0})
  const attempts = new Map()
  const bookings = db.collection('bookings')

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (req.method !== 'GET' && !req.is('application/json'))
      return res.status(415).json({error:'Expected JSON.'})
    const token = req.headers.cookie?.split(/; */).find(c => c.startsWith(cookieName + '='))?.slice(cookieName.length + 1)
    if (token) req.staffId = digest(token).toString('hex')
    next()
  })

  router.post(['/login','/signup'], async (req,res) => {
    for (const [ip, entry] of attempts) if (entry.until <= Date.now()) attempts.delete(ip)
    const entry = attempts.get(req.ip) || {count:0, until:Date.now() + 60000}
    if (entry.count >= 6) return res.status(429).json({error:'Wait a minute before trying again.'})
    const signup = req.path === '/signup'
    const email = cleanEmail(req.body?.email)
    const {password,code} = req.body || {}
    function reject(message, status = 401) {
      entry.count++
      attempts.set(req.ip,entry)
      return res.status(status).json({error:message})
    }
    if (!email || typeof password !== 'string' || password.length < 12 || password.length > 128)
      return reject('Use a staff email and a password of 12–128 characters.')
    let account
    if (signup) {
      if (!signupCode || signupCode.length < 16)
        return reject('Staff registration is closed. Ask the owner for an invitation.',403)
      if (typeof code !== 'string' || !timingSafeEqual(digest(code),digest(signupCode)))
        return reject('Invalid staff invitation.',403)
      if (password === code) return reject('Choose a personal password different from the invitation.',400)
      const salt = randomBytes(16).toString('hex')
      const hash = (await derive(password,salt,64)).toString('hex')
      // A unique key makes simultaneous uses of one invitation atomic.
      account = {_id:digest(code).toString('hex'),email,salt,hash,createdAt:new Date()}
      try {await accounts.insertOne(account)} catch (err) {
        if (err.code === 11000) return reject('Email or invitation already used. Sign in or ask the owner for help.',409)
        throw err
      }
    } else {
      account = await accounts.findOne({email})
      const hash = await derive(password,account?.salt || randomBytes(16),64)
      if (!account || !timingSafeEqual(hash,Buffer.from(account.hash,'hex')))
        return reject('Incorrect staff email or password.')
    }
    attempts.delete(req.ip)
    if (req.staffId) await sessions.deleteOne({_id:req.staffId})
    const id = randomBytes(32).toString('hex')
    await sessions.insertOne({accountId:account._id,_id:digest(id).toString('hex'),expiresAt:new Date(Date.now()+lifetime)})
    res.cookie(cookieName,id,{path:'/api/admin',httpOnly:true,sameSite:'strict',
      secure:req.secure || process.env.NODE_ENV === 'production',maxAge:lifetime})
    res.status(signup ? 201 : 200).json({signedIn:true})
  })

  router.post('/logout',async (req,res) => {
    if (req.staffId) await sessions.deleteOne({_id:req.staffId})
    res.clearCookie(cookieName,{path:'/api/admin'})
    res.json({signedIn:false})
  })

  router.use(async (req,res,next) => {
    if (!req.staffId || !await sessions.findOne({accountId:{$exists:true},_id:req.staffId,expiresAt:{$gt:new Date()}}))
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
    const result = await collection.findOneAndUpdate({_id:new ObjectId(req.params.id),status:previous},
      {$set:{status,updatedAt:new Date()}},{returnDocument:"after"})
    if (!result) return res.status(409).json({error:'This booking changed. Refresh and review it again.'})
    const emailStatus = previous === status ? 'unchanged' : await notify(result)
    res.json({status,emailStatus})
  })
  return router
}
