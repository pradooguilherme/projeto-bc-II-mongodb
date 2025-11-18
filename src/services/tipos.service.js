import { query } from '../db/index.js'

export async function listarTiposEntidades() {
    const { rows } = await query('SELECT id, nome FROM entidade_tipo ORDER BY nome')
    return rows
}

export async function listarTiposEstruturas() {
    const { rows } = await query('SELECT id, nome FROM estrutura_tipo ORDER BY nome')
    return rows
}

export async function listarTiposPortais() {
    const { rows } = await query('SELECT id, nome FROM portal_tipo ORDER BY nome')
    return rows
}
