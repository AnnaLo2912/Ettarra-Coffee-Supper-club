import {createMailer} from './mail.js'
import express from 'express'
import {adminRouter} from './admin.js'
import {communityRouter} from './community.js'
import {readCatalog} from './catalog.js'
import {cleanEmail, parseBooking, parseTasting} from './validation.js'

export async function createApp(db, signupCode = process.env.ADMIN_SIGNUP_CODE, notify = createMailer()) {
  const app = express()
  const members = db.collection('members')
  await members.createIndex({email: 1}, {unique: true})

  app.use(express.json({limit: '16kb'}))
  app.use('/api/admin', await adminRouter(db,signupCode,notify))
  app.use('/api/community', await communityRouter(db))
  app.get('/api/catalog',async (req,res) => res.json(await readCatalog(db)))
  async function saveRequest(collection,booking,res) {
    const {insertedId} = await db.collection(collection).insertOne(booking)
    const emailStatus = await notify({...booking,_id:insertedId})
    res.status(201).json({reference:insertedId.toString(),status:booking.status,emailStatus})
  }
  app.post('/api/tastings',async (req,res) => {
    const {booking,error} = parseTasting(req.body)
    if (error) return res.status(400).json({error})
    await saveRequest('tastings',booking,res)
  })
  app.post('/api/bookings', async (req, res) => {
    const {booking, error} = parseBooking(req.body,await readCatalog(db))
    if (error) return res.status(400).json({error})
    if (req.body.expectedUSD !== undefined && booking.drinksUSD !== req.body.expectedUSD)
      return res.status(409).json({error:'The menu price changed. Reload and review your selections before submitting.'})
    await saveRequest('bookings',booking,res)
  })
  app.post('/api/members', async (req, res) => {
    const email = cleanEmail(req.body?.email)
    if (!email) return res.status(400).json({error: 'Enter a valid email address.'})
    await members.updateOne({email}, {$setOnInsert: {email, joinedAt: new Date()}}, {upsert: true})
    res.json({joined: true})
  })
  app.use('/api', (req, res) => res.status(404).json({error: 'Unknown request.'}))
  app.use((error, req, res, next) => {
    if (error.status === 400 || error.status === 413)
      return res.status(error.status).json({error: 'Invalid request body.'})
    console.error('Request failed:', error.name)
    res.status(503).json({error: 'Unable to save right now. Please try again.'})
  })
  return app
}
