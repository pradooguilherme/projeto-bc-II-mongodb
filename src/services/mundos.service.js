import { query, getClient } from '../db/index.js'
import {
    obterTipoEntidadePorId,
    obterTipoEstruturaPorId,
    obterTipoPortalPorId
} from './tipos.service.js'

export async function listarMundos() {
    const { rows } = await query(
        'SELECT id, nome, seed, tick_rate FROM mundo ORDER BY id'
    )

    return rows.map(formatarMundo)
}

export async function getDetalhesMundo(id) {
    const { rows: mundos } = await query(
        'SELECT id, nome, seed, tick_rate FROM mundo WHERE id = $1',
        [id]
    )

    const mundo = formatarMundo(mundos[0])

    if (!mundo) {
        const error = new Error('Mundo não encontrado')
        error.status = 404
        throw error
    }

    const { rows: biomas } = await query(
        `SELECT b.id, b.nome
        FROM mundo_contem_bioma mcb
        JOIN bioma b ON b.id = mcb.bioma_id
        WHERE mcb.mundo_id = $1`,
        [id]
    )

    const { rows: portais } = await query(
        `SELECT 
            p.id,
            p.tipo_portal,
            origem.nome AS origem_mundo,
            destino.nome AS destino_mundo,
            p.x,
            p.y,
            p.z
        FROM portal p
        JOIN mundo origem ON origem.id = p.origem_mundo
        JOIN mundo destino ON destino.id = p.destino_mundo
        WHERE p.origem_mundo = $1 OR p.destino_mundo = $1
        ORDER BY p.id`,
        [id]
    )

    const { rows: estruturas } = await query(
        `SELECT 
            e.id,
            e.tipo,
            e.x,
            e.y,
            e.z
        FROM mundo_contem_estrutura mce
        JOIN estrutura e ON e.id = mce.estrutura_id
        WHERE mce.mundo_id = $1
        ORDER BY e.id`,
        [id]
    )

    const { rows: entidades } = await query(
        `SELECT 
            e.id,
            e.tipo,
            e.nome,
            e.vida_atual,
            e.inventario,
            ce.x,
            ce.y,
            ce.z
        FROM mundo_contem_entidade mce
        JOIN entidade e ON e.id = mce.entidade_id
        LEFT JOIN coordenada_entidade ce ON ce.entidade_id = e.id
        WHERE mce.mundo_id = $1
        ORDER BY e.id`,
        [id]
    )

    return {
        mundo,
        biomas,
        portais,
        estruturas,
        entidades
    }
}

export async function getEstatisticas(id) {
    const { rowCount } = await query('SELECT id FROM mundo WHERE id = $1', [id])

    if (!rowCount) {
        const error = new Error('Mundo não encontrado')
        error.status = 404
        throw error
    }

    const { rows: entidadesRows } = await query(
        `SELECT e.tipo AS tipo, COUNT(*) AS quantidade
        FROM mundo_contem_entidade mce
        JOIN entidade e ON e.id = mce.entidade_id
        WHERE mce.mundo_id = $1
        GROUP BY e.tipo
        ORDER BY quantidade DESC`,
        [id]
    )

    const { rows: estruturasRows } = await query(
        `SELECT e.tipo AS tipo, COUNT(*) AS quantidade
        FROM mundo_contem_estrutura mce
        JOIN estrutura e ON e.id = mce.estrutura_id
        WHERE mce.mundo_id = $1
        GROUP BY e.tipo
        ORDER BY quantidade DESC`,
        [id]
    )

    const entidades = entidadesRows.map((row) => ({
        tipo: row.tipo,
        quantidade: Number(row.quantidade)
    }))

    const estruturas = estruturasRows.map((row) => ({
        tipo: row.tipo,
        quantidade: Number(row.quantidade)
    }))

    return { entidades, estruturas }
}

export async function criarEntidade(mundoId, payload) {
    const tipoNome = await obterTipoEntidadePorId(payload.tipo_id)
    if (!tipoNome) {
        const error = new Error('Tipo de entidade inválido')
        error.status = 400
        throw error
    }

    const client = await getClient()
    try {
        await client.query('BEGIN')

        const { rows } = await client.query(
            `INSERT INTO entidade (nome, tipo, vida_atual, inventario)
            VALUES ($1, $2, $3, $4)
            RETURNING id, nome, tipo, vida_atual, inventario`,
            [payload.nome, tipoNome, payload.vida_atual ?? null, payload.inventario ?? null]
        )

        const entidade = rows[0]

        if (payload.x !== undefined && payload.y !== undefined && payload.z !== undefined) {
            await client.query(
                `INSERT INTO coordenada_entidade (entidade_id, x, y, z)
                VALUES ($1, $2, $3, $4)`,
                [entidade.id, payload.x, payload.y, payload.z]
            )
        }

        await client.query(
            `INSERT INTO mundo_contem_entidade (mundo_id, entidade_id)
            VALUES ($1, $2)`,
            [mundoId, entidade.id]
        )

        await client.query('COMMIT')
        return entidade
    } catch (error) {
        await client.query('ROLLBACK')
        throw error
    } finally {
        client.release()
    }
}

export async function criarEstrutura(mundoId, payload) {
    const tipoNome = await obterTipoEstruturaPorId(payload.tipo_id)
    if (!tipoNome) {
        const error = new Error('Tipo de estrutura inválido')
        error.status = 400
        throw error
    }

    const client = await getClient()
    try {
        await client.query('BEGIN')

        const { rows } = await client.query(
            `INSERT INTO estrutura (tipo, x, y, z)
            VALUES ($1, $2, $3, $4)
            RETURNING id, tipo, x, y, z`,
            [tipoNome, payload.x, payload.y, payload.z]
        )

        const estrutura = rows[0]

        await client.query(
            `INSERT INTO mundo_contem_estrutura (mundo_id, estrutura_id)
            VALUES ($1, $2)`,
            [mundoId, estrutura.id]
        )

        await client.query('COMMIT')
        return estrutura
    } catch (error) {
        await client.query('ROLLBACK')
        throw error
    } finally {
        client.release()
    }
}

async function getMundoPorId(id) {
    const { rows } = await query('SELECT id, nome, seed, tick_rate FROM mundo WHERE id = $1', [id])
    const mundo = formatarMundo(rows[0])
    if (!mundo) {
        const error = new Error('Mundo não encontrado')
        error.status = 404
        throw error
    }
    return mundo
}

function inferirDimensao(nome) {
    const base = (nome ?? '').toLowerCase()
    if (base.includes('nether')) return 'nether'
    if (base.includes('end')) return 'end'
    return 'overworld'
}

function formatarMundo(mundo) {
    if (!mundo) return null
    return {
        ...mundo,
        dimensao: inferirDimensao(mundo.nome)
    }
}

function validarCompatibilidadePortal(tipoNome, origemDimensao, destinoDimensao) {
    const normalTipo = (tipoNome ?? '').toLowerCase()
    const origem = (origemDimensao ?? '').toLowerCase()
    const destino = (destinoDimensao ?? '').toLowerCase()

    const conjunto = new Set([origem, destino])

    if (normalTipo.includes('nether')) {
        return conjunto.has('overworld') && conjunto.has('nether')
    }

    if (normalTipo.includes('end')) {
        return conjunto.has('overworld') && conjunto.has('end')
    }

    return true
}

export async function criarPortal(mundoId, payload) {
    const tipoNome = await obterTipoPortalPorId(payload.tipo_id)
    if (!tipoNome) {
        const error = new Error('Tipo de portal inválido')
        error.status = 400
        throw error
    }

    const origemMundo = await getMundoPorId(mundoId)
    const destinoMundo = await getMundoPorId(payload.destino_mundo_id)

    if (!validarCompatibilidadePortal(tipoNome, origemMundo.dimensao, destinoMundo.dimensao)) {
        const error = new Error('Portal incompatível com os mundos selecionados')
        error.status = 400
        throw error
    }

    const { rows } = await query(
        `INSERT INTO portal (tipo_portal, origem_mundo, destino_mundo, x, y, z)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, tipo_portal, origem_mundo, destino_mundo, x, y, z`,
        [tipoNome, mundoId, payload.destino_mundo_id, payload.x, payload.y, payload.z]
    )

    return rows[0]
}
