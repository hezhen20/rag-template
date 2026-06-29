import 'reflect-metadata'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { AppDataSource } from './config/data-source.js'
import { env } from './config/env.js'
import { errorHandler } from './middleware/error-handler.js'
import routes from './routes/index.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()

app.use(helmet())
app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.text({ type: 'text/plain' }))
app.use('/uploads', (req, res, next) => {
  const ext = path.extname(req.path).toLowerCase()
  const mimeMap: Record<string, string> = {
    '.md': 'text/markdown; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.csv': 'text/csv; charset=utf-8',
  }
  if (mimeMap[ext]) {
    res.setHeader('Content-Type', mimeMap[ext])
  }
  next()
})
app.use('/uploads', express.static(path.resolve(__dirname, '../..', 'uploads')))
app.use('/api', routes)
app.use(errorHandler)

await AppDataSource.initialize()

app.listen(env.appPort, () => {
  console.log(`DocMind backend listening on http://localhost:${env.appPort}`)
})
