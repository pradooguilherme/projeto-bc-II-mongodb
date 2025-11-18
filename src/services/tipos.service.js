import { query } from '../db/index.js'

const tipoQueries = {
    entidade: {
        table: 'entidade',
        column: 'tipo'
    },
    estrutura: {
        table: 'estrutura',
        column: 'tipo'
    },
    portal: {
        table: 'portal',
        column: 'tipo_portal'
    }
}

function buildDistinctTipoQuery({ table, column }) {
    return `
        SELECT
            ROW_NUMBER() OVER (ORDER BY ${column}) AS id,
            ${column} AS nome
        FROM (
            SELECT DISTINCT ${column}
            FROM ${table}
            WHERE ${column} IS NOT NULL AND ${column} <> ''
        ) AS base
    `
}

async function listarTipos(config) {
    const { rows } = await query(
        `
        SELECT id, nome
        FROM (
            ${buildDistinctTipoQuery(config)}
        ) AS enumerated
        ORDER BY nome
        `
    )
    return rows
}

async function obterTipoPorId(config, id) {
    const { rows } = await query(
        `
        SELECT nome
        FROM (
            ${buildDistinctTipoQuery(config)}
        ) AS enumerated
        WHERE id = $1
        `,
        [id]
    )
    return rows[0]?.nome ?? null
}

export async function listarTiposEntidades() {
    return listarTipos(tipoQueries.entidade)
}

export async function listarTiposEstruturas() {
    return listarTipos(tipoQueries.estrutura)
}

export async function listarTiposPortais() {
    return listarTipos(tipoQueries.portal)
}

export async function obterTipoEntidadePorId(tipoId) {
    return obterTipoPorId(tipoQueries.entidade, tipoId)
}

export async function obterTipoEstruturaPorId(tipoId) {
    return obterTipoPorId(tipoQueries.estrutura, tipoId)
}

export async function obterTipoPortalPorId(tipoId) {
    return obterTipoPorId(tipoQueries.portal, tipoId)
}
