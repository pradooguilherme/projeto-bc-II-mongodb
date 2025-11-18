import express from 'express'
import path from 'path'
import { fileURLToPath } from 'url'
import { registerRoutes } from './routes/index.js'

const app = express()
app.use(express.json())

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const publicDir = path.resolve(__dirname, '../public')
const stylesDir = path.resolve(__dirname, './styles')

app.use(express.static(publicDir))
app.use('/assets/styles', express.static(stylesDir))

registerRoutes(app)

app.get('/mundos/:id', (req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'))
})

export default app
