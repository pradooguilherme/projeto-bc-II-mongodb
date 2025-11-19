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
            pi.id,
            pt.nome AS tipo_portal,
            origem.nome AS origem_mundo,
            destino.nome AS destino_mundo
        FROM portal_instancia pi
        JOIN portal_tipo pt ON pt.id = pi.tipo_id
        JOIN mundo origem ON origem.id = pi.origem_mundo_id
        JOIN mundo destino ON destino.id = pi.destino_mundo_id
        WHERE pi.origem_mundo_id = $1 OR pi.destino_mundo_id = $1
        ORDER BY pi.id`,
        [id]
    )

    const { rows: estruturas } = await query(
        `SELECT 
            si.id,
            st.nome AS tipo,
            si.x,
            si.y,
            si.z
        FROM estrutura_instancia si
        JOIN estrutura_tipo st ON st.id = si.tipo_id
        WHERE si.mundo_id = $1
        ORDER BY si.id`,
        [id]
    )

    const { rows: entidadesRows } = await query(
        `SELECT 
            e.id,
            et.nome AS tipo,
            e.nome,
            e.vida_atual,
            e.inventario,
            ce.x,
            ce.y,
            ce.z
        FROM entidade e
        JOIN entidade_tipo et ON et.id = e.tipo_id
        LEFT JOIN coordenada_entidade ce ON ce.entidade_id = e.id
        WHERE e.mundo_id = $1
        ORDER BY e.id`,
        [id]
    )

    const entidades = entidadesRows ?? []
    const entidadesComItens = await anexarItensEntidades(entidades)

    return {
        mundo,
        biomas,
        portais,
        estruturas,
        entidades: entidadesComItens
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
        `SELECT et.nome AS tipo, COUNT(*) AS quantidade
        FROM entidade e
        JOIN entidade_tipo et ON et.id = e.tipo_id
        WHERE e.mundo_id = $1
        GROUP BY et.nome
        ORDER BY quantidade DESC`,
        [id]
    )

    const { rows: estruturasRows } = await query(
        `SELECT st.nome AS tipo, COUNT(*) AS quantidade
        FROM estrutura_instancia si
        JOIN estrutura_tipo st ON st.id = si.tipo_id
        WHERE si.mundo_id = $1
        GROUP BY st.nome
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
    const tipo = await obterTipoEntidadePorId(payload.tipo_id)
    if (!tipo) {
        const error = new Error('Tipo de entidade inválido')
        error.status = 400
        throw error
    }

    const client = await getClient()
    try {
        await client.query('BEGIN')

        const { rows } = await client.query(
            `INSERT INTO entidade (tipo_id, mundo_id, nome, vida_atual, inventario)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, tipo_id, mundo_id, nome, vida_atual, inventario`,
            [payload.tipo_id, mundoId, payload.nome, payload.vida_atual ?? null, payload.inventario ?? null]
        )

        const entidade = rows[0]

        if (payload.x !== undefined && payload.y !== undefined && payload.z !== undefined) {
            await client.query(
                `INSERT INTO coordenada_entidade (entidade_id, x, y, z)
                VALUES ($1, $2, $3, $4)`,
                [entidade.id, payload.x, payload.y, payload.z]
            )
        }

        await client.query('COMMIT')
        return { ...entidade, tipo: tipo.nome }
    } catch (error) {
        await client.query('ROLLBACK')
        throw error
    } finally {
        client.release()
    }
}

export async function criarEstrutura(mundoId, payload) {
    const tipo = await obterTipoEstruturaPorId(payload.tipo_id)
    if (!tipo) {
        const error = new Error('Tipo de estrutura inválido')
        error.status = 400
        throw error
    }

    const { rows } = await query(
        `INSERT INTO estrutura_instancia (tipo_id, mundo_id, x, y, z)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, tipo_id, mundo_id, x, y, z`,
        [payload.tipo_id, mundoId, payload.x, payload.y, payload.z]
    )

    const estrutura = rows[0]
    return { ...estrutura, tipo: tipo.nome }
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
    const portalTipo = await obterTipoPortalPorId(payload.tipo_id)
    if (!portalTipo) {
        const error = new Error('Tipo de portal inválido')
        error.status = 400
        throw error
    }

    const origemMundo = await getMundoPorId(mundoId)
    const destinoMundo = await getMundoPorId(payload.destino_mundo_id)

    if (!validarCompatibilidadePortal(portalTipo.nome, origemMundo.dimensao, destinoMundo.dimensao)) {
        const error = new Error('Portal incompatível com os mundos selecionados')
        error.status = 400
        throw error
    }

    const { rows } = await query(
        `INSERT INTO portal_instancia (tipo_id, origem_mundo_id, destino_mundo_id)
        VALUES ($1, $2, $3)
        RETURNING id, tipo_id, origem_mundo_id, destino_mundo_id`,
        [payload.tipo_id, mundoId, payload.destino_mundo_id]
    )

    const portal = rows[0]
    return {
        ...portal,
        tipo_portal: portalTipo.nome
    }
}

export async function criarMundo(payload) {
    const { rows } = await query(
        `INSERT INTO mundo (nome, seed, tick_rate)
        VALUES ($1, $2, $3)
        RETURNING id, nome, seed, tick_rate`,
        [payload.nome, payload.seed, payload.tick_rate]
    )

    return formatarMundo(rows[0])
}

async function anexarItensEntidades(entidades) {
    if (!entidades.length) {
        return []
    }

    const entidadeIds = entidades.map((entidade) => entidade.id)
    const { rows: itens } = await query(
        `SELECT 
            item_instancia.id,
            item_instancia.dono_entidade_id AS entidade_id,
            item_tipo.nome AS tipo_item,
            item_instancia.durabilidade
        FROM item_instancia
        JOIN item_tipo ON item_tipo.id = item_instancia.tipo_id
        WHERE item_instancia.dono_entidade_id = ANY($1::int[])
        ORDER BY item_instancia.id`,
        [entidadeIds]
    )

    const itensPorEntidade = itens.reduce((acc, item) => {
        if (!acc.has(item.entidade_id)) {
            acc.set(item.entidade_id, [])
        }
        acc.get(item.entidade_id).push({
            id: item.id,
            tipo_item: item.tipo_item,
            durabilidade: item.durabilidade
        })
        return acc
    }, new Map())

    return entidades.map((entidade) => ({
        ...entidade,
        itens: itensPorEntidade.get(entidade.id) ?? []
    }))
}
