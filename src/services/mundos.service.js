import { query, getClient } from '../db/index.js'

export async function listarMundos() {
    const { rows } = await query(
        'SELECT id, nome, seed, tick_rate, dimensao FROM mundo'
    )

    return rows
}

export async function getDetalhesMundo(id) {
    const { rows: mundos } = await query(
        'SELECT id, nome, seed, tick_rate, dimensao FROM mundo WHERE id = $1',
        [id]
    )

    const mundo = mundos[0]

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
            m_origem.nome AS origem_mundo,
            m_destino.nome AS destino_mundo
        FROM portal_instancia pi
        JOIN portal_tipo pt ON pt.id = pi.tipo_id
        JOIN mundo m_origem ON m_origem.id = pi.origem_mundo_id
        JOIN mundo m_destino ON m_destino.id = pi.destino_mundo_id
        WHERE pi.origem_mundo_id = $1 OR pi.destino_mundo_id = $1`,
        [id]
    )

    const { rows: estruturas } = await query(
        `SELECT 
            ei.id,
            et.nome AS tipo,
            ei.x,
            ei.y,
            ei.z
        FROM estrutura_instancia ei
        JOIN estrutura_tipo et ON et.id = ei.tipo_id
        WHERE ei.mundo_id = $1`,
        [id]
    )

    const { rows: entidades } = await query(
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
        WHERE e.mundo_id = $1`,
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
        FROM estrutura_instancia ei
        JOIN estrutura_tipo st ON st.id = ei.tipo_id
        WHERE ei.mundo_id = $1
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
    const client = await getClient()
    try {
        await client.query('BEGIN')

        const { rows } = await client.query(
            `INSERT INTO entidade (tipo_id, mundo_id, nome, vida_atual, inventario)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, tipo_id, mundo_id, nome, vida_atual, inventario`,
            [payload.tipo_id, mundoId, payload.nome, payload.vida_atual, payload.inventario]
        )

        const entidade = rows[0]

        if (payload.x !== undefined && payload.y !== undefined && payload.z !== undefined) {
            await client.query(
                `INSERT INTO coordenada_entidade (entidade_id, x, y, z)
                VALUES ($1, $2, $3, $4)` ,
                [entidade.id, payload.x, payload.y, payload.z]
            )
        }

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
    const { rows } = await query(
        `INSERT INTO estrutura_instancia (tipo_id, mundo_id, x, y, z)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, tipo_id, mundo_id, x, y, z`,
        [payload.tipo_id, mundoId, payload.x, payload.y, payload.z]
    )

    return rows[0]
}

async function getMundoDimension(id) {
    const { rows } = await query('SELECT id, nome, dimensao FROM mundo WHERE id = $1', [id])
    const mundo = rows[0]
    if (!mundo) {
        const error = new Error('Mundo não encontrado')
        error.status = 404
        throw error
    }
    return mundo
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
    const { rows: portalTipoRows } = await query('SELECT id, nome FROM portal_tipo WHERE id = $1', [payload.tipo_id])
    const portalTipo = portalTipoRows[0]

    if (!portalTipo) {
        const error = new Error('Tipo de portal não encontrado')
        error.status = 400
        throw error
    }

    const origemMundo = await getMundoDimension(mundoId)
    const destinoMundo = await getMundoDimension(payload.destino_mundo_id)

    if (!validarCompatibilidadePortal(portalTipo.nome, origemMundo.dimensao, destinoMundo.dimensao)) {
        const error = new Error('Portal incompatível com os mundos selecionados')
        error.status = 400
        throw error
    }

    const { rows } = await query(
        `INSERT INTO portal_instancia (tipo_id, origem_mundo_id, destino_mundo_id, x, y, z)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, tipo_id, origem_mundo_id, destino_mundo_id, x, y, z`,
        [payload.tipo_id, mundoId, payload.destino_mundo_id, payload.x, payload.y, payload.z]
    )

    return rows[0]
}
