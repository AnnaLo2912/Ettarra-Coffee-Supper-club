import {Router} from 'express'
import {randomBytes, scrypt, timingSafeEqual, createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {cleanEmail} from './validation.js'

const derive = promisify(scrypt)
const cookie = 'ettara_member'
const lifetime = 7 * 86400000
const sessionKey = req => {
  const token = req.headers.cookie?.split(/; */).find(c => c.startsWith(cookie+'='))?.slice(cookie.length+1)
  return token && createHash('sha256').update(token).digest('hex')
}
const profile = account => ({id:account._id, name:account.name, email:account.email})

export async function communityRouter(db) {
  const router = Router()
  const accounts = db.collection('accounts')
  const sessions = db.collection('memberSessions')
  await accounts.createIndex({email:1},{unique:true})
  await sessions.createIndex({expiresAt:1},{expireAfterSeconds:0})
  const attempts = new Map()

  router.use((req,res,next) => {
    res.set('Cache-Control','no-store')
    if (req.method !== 'GET' && !req.is('application/json'))
      return res.status(415).json({error:'Expected JSON.'})
    next()
  })

  async function current(req) {
    const id = sessionKey(req)
    if (!id) return null
    const session = await sessions.findOne({_id:id,expiresAt:{$gt:new Date()}})
    return session && accounts.findOne({_id:session.accountId},{projection:{name:1,email:1}})
  }

  router.get('/me',async (req,res) => {
    const account = await current(req)
    res.json({member:account && profile(account)})
  })

  router.post(['/join','/login'],async (req,res) => {
    const joining = req.path === '/join'
    const {password,name} = req.body || {}
    const email = cleanEmail(req.body?.email)
    if (!email || typeof password !== 'string' || password.length < 10 || password.length > 128)
      return res.status(400).json({error:'Enter a valid email and a password of 10–128 characters.'})
    if (joining && (typeof name !== 'string' || !name.trim() || name.length > 40 || name.includes('@')))
      return res.status(400).json({error:'Choose a public display name without an email address.'})

    for (const [ip,attempt] of attempts) if (attempt.until <= Date.now()) attempts.delete(ip)
    const attempt = attempts.get(req.ip) || {count:0,until:Date.now()+60000}
    if (++attempt.count > 12) return res.status(429).json({error:'Please wait a minute before trying again.'})
    attempts.set(req.ip,attempt)
    let account
    if (joining) {
      const salt = randomBytes(16).toString('hex')
      const hash = (await derive(password,salt,64)).toString('hex')
      account = {name:name.trim(),email,salt,hash,joinedAt:new Date()}
      try {await accounts.insertOne(account)} catch (err) {
        if (err.code === 11000) return res.status(409).json({error:'This email already has a membership. Please sign in.'})
        throw err
      }
    } else {
      account = await accounts.findOne({email})
      const key = await derive(password,account?.salt || 'unknown',64)
      if (!account || !timingSafeEqual(key,Buffer.from(account.hash,'hex')))
        return res.status(401).json({error:'Check your email and password.'})
    }
    const token = randomBytes(32).toString('hex')
    const previous = sessionKey(req)
    if (previous) await sessions.deleteOne({_id:previous})
    await sessions.insertOne({_id:createHash('sha256').update(token).digest('hex'),
      accountId:account._id,expiresAt:new Date(Date.now()+lifetime)})
    res.cookie(cookie,token,{httpOnly:true,sameSite:'strict',path:'/api/community',
      secure:req.secure || process.env.NODE_ENV === 'production',maxAge:lifetime})
    res.status(joining ? 201 : 200).json({member:profile(account)})
  })

  router.post('/logout',async (req,res) => {
    const id = sessionKey(req)
    if (id) await sessions.deleteOne({_id:id})
    res.clearCookie(cookie,{path:'/api/community'})
    res.json({member:null})
  })

  return router
}
