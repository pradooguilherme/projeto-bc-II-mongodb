import { query } from '../db/index.js'

export async function listarMundos() {
    const { rows } = await query(
        'SELECT id, nome, seed, tick_rate FROM mundo'
    )

    return rows
}

export async function getDetalhesMundo(id) {
    const { rows: mundos } = await query(
        'SELECT id, nome, seed, tick_rate FROM mundo WHERE id = $1',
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
