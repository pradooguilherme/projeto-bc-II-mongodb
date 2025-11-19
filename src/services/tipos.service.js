import { query } from '../db/index.js'

async function listarTipos(tableName) {
    const { rows } = await query(`SELECT id, nome FROM ${tableName} ORDER BY nome`)
    return rows
}

async function obterTipoPorId(tableName, id) {
    const { rows } = await query(`SELECT id, nome FROM ${tableName} WHERE id = $1`, [id])
    return rows[0] ?? null
}

export async function listarTiposEntidades() {
    return listarTipos('entidade_tipo')
}

export async function listarTiposEstruturas() {
    return listarTipos('estrutura_tipo')
}

export async function listarTiposPortais() {
    return listarTipos('portal_tipo')
}

export async function obterTipoEntidadePorId(tipoId) {
    return obterTipoPorId('entidade_tipo', tipoId)
}

export async function obterTipoEstruturaPorId(tipoId) {
    return obterTipoPorId('estrutura_tipo', tipoId)
}

export async function obterTipoPortalPorId(tipoId) {
    return obterTipoPorId('portal_tipo', tipoId)
}
