import {MongoClient} from 'mongodb'
import {createApp} from '../server/api.js'

// Concurrent requests on one warm instance share the pool and app initialization.
let pendingApp
async function connect() {
  if (!process.env.MONGODB_URI) throw new Error('Missing database configuration')
  const client = new MongoClient(process.env.MONGODB_URI, {
    maxPoolSize: 5, maxIdleTimeMS: 60000, serverSelectionTimeoutMS: 8000
  })
  try {
    await client.connect()
    return await createApp(client.db())
  } catch (error) {
    await client.close()
    throw error
  }
}

export default async function handler(req, res) {
  let app
  try {
    pendingApp ??= connect().catch(error => {
      pendingApp = undefined
      throw error
    })
    app = await pendingApp
  } catch (error) {
    console.error('API initialization failed', error.name)
    res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'})
    return res.end(JSON.stringify({error:'The club is temporarily unavailable. Please try again shortly.'}))
  }
  return app(req,res)
}
