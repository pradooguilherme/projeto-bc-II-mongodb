import { MongoClient } from 'mongodb'
import dotenv from 'dotenv'
dotenv.config()

const connectionString = process.env.MONGO_URL
    || process.env.MONGODB_URI
    || process.env.DATABASE_URL
    || 'mongodb://localhost:27017/minecraftdb'

const mongoClient = new MongoClient(connectionString)
let dbInstance = null

function resolveDbName(uri) {
    if (process.env.MONGO_DB_NAME) return process.env.MONGO_DB_NAME

    try {
        const parsed = new URL(uri)
        const name = (parsed.pathname ?? '').replace(/^\//, '')
        return name || 'minecraftdb'
    } catch (error) {
        const parts = uri.split('/')
        const last = parts[parts.length - 1] ?? ''
        return last.split('?')[0] || 'minecraftdb'
    }
}

async function connect() {
    if (dbInstance) {
        return dbInstance
    }

    await mongoClient.connect()
    const dbName = resolveDbName(connectionString)
    dbInstance = mongoClient.db(dbName)
    return dbInstance
}

export async function getDb() {
    return connect()
}

export async function getCollection(name) {
    const db = await getDb()
    return db.collection(name)
}

export async function assertDatabaseIsUp() {
    const db = await getDb()
    await db.command({ ping: 1 })
}
