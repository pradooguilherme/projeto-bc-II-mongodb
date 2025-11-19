import pkg from "pg";
const { Pool } = pkg;
import dotenv from "dotenv";
dotenv.config();

export const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

export const query = async (text, params) => {
    const start = Date.now()
    const res = await pool.query(text, params)
    const duration = Date.now() - start
    console.log('Executed query', {text, duration, rows: res.rowCount})
    return res
}

export const getClient = async () => {
    const client = await pool.connect()
    const originalQuery = client.query
    const originalRelease = client.release

    const timeout = setTimeout(() => {
        console.error('A client has been checked out for more than 5 seconds!')
        console.error(`The last executed query on this client was: ${client.lastQuery}`)
    }, 5000)

    client.query = (...args) => {
        client.lastQuery = args
        return originalQuery.apply(client, args)
    }

    client.release = () => {
        clearTimeout(timeout)
        client.query = originalQuery
        client.release = originalRelease
        return originalRelease.apply(client)
    }
    return client
}

export async function assertDatabaseIsUp(params) {
    await pool.query('SELECT 1')
}
