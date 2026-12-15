import {MongoClient} from 'mongodb'
import express from 'express'
import {createApp} from './api.js'

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ettara', {
  serverSelectionTimeoutMS: 5000
})
const port = Number(process.env.PORT || 3000)
try {
  await client.connect()
  const app = await createApp(client.db())
  if (process.argv.includes('--dev')) {
    const {createServer} = await import('vite')
    const vite = await createServer({server: {middlewareMode: true}, appType: 'spa'})
    app.use(vite.middlewares)
  } else {
    app.use(express.static('dist'))
  }
  const server = app.listen(port, () => console.log('Ettara ready at http://localhost:' + port))
  const stop = () => server.close(async () => {
    await client.close()
    process.exit(0)
  })
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
} catch (error) {
  console.error('Startup failed. Check MongoDB and the project setup.', error.name)
  await client.close()
  process.exitCode = 1
}
