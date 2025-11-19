import dotenv from 'dotenv'
dotenv.config()
import app from './app.js'
import { env } from '../config/env.js'
import { assertDatabaseIsUp } from './db/index.js'

app.get('/', (req, res) => res.send('Hello World'))

const port = Number(env.PORT) || 3000

const start = async () => {

    try {
        await assertDatabaseIsUp()
        app.listen(port, () => {
            console.log(`App available on http://localhost:${port}`)
        })
    } catch (e) {
        console.error('DB connection failed', e)
        process.exit(1)
    }
}

start()
