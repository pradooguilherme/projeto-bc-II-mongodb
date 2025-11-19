import {
    listarMundos,
    getDetalhesMundo as getDetalhesMundoService,
    getEstatisticas as getEstatisticasService,
    criarEntidade as criarEntidadeService,
    criarEstrutura as criarEstruturaService,
    criarPortal as criarPortalService,
    criarMundo as criarMundoService
} from '../services/mundos.service.js'

export async function getMundos(req, res, next) {
    try {
        const mundos = await listarMundos()
        res.json(mundos)
    } catch (error) {
        next(error)
    }
}

export async function getDetalhesMundo(req, res, next) {
    try {
        const id = Number(req.params.id)

        if (Number.isNaN(id)) {
            return res.status(400).json({ message: 'ID de mundo inválido' })
        }

        const detalhes = await getDetalhesMundoService(id)
        res.json(detalhes)
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message })
        }
        next(error)
    }
}

export async function getEstatisticas(req, res, next) {
    try {
        const id = Number(req.params.id)

        if (Number.isNaN(id)) {
            return res.status(400).json({ message: 'ID de mundo inválido' })
        }

        const data = await getEstatisticasService(id)
        res.json(data)
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message })
        }
        next(error)
    }
}

function parseCoordinate(value) {
    if (value === undefined || value === null || value === '') {
        return undefined
    }
    const parsed = Number(value)
    if (Number.isNaN(parsed)) {
        return undefined
    }
    return parsed
}

export async function criarEntidade(req, res, next) {
    try {
        const mundoId = Number(req.params.id)
        if (Number.isNaN(mundoId)) {
            return res.status(400).json({ message: 'ID de mundo inválido' })
        }

        const payload = {
            tipo_id: Number(req.body.tipo_id),
            nome: req.body.nome,
            vida_atual: req.body.vida_atual ? Number(req.body.vida_atual) : null,
            inventario: req.body.inventario ?? null,
            x: parseCoordinate(req.body.x),
            y: parseCoordinate(req.body.y),
            z: parseCoordinate(req.body.z)
        }

        if (!payload.tipo_id || !payload.nome) {
            return res.status(400).json({ message: 'Dados inválidos para entidade' })
        }

        const entidade = await criarEntidadeService(mundoId, payload)
        res.status(201).json(entidade)
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message })
        }
        next(error)
    }
}

export async function criarEstrutura(req, res, next) {
    try {
        const mundoId = Number(req.params.id)
        if (Number.isNaN(mundoId)) {
            return res.status(400).json({ message: 'ID de mundo inválido' })
        }

        const payload = {
            tipo_id: Number(req.body.tipo_id),
            x: parseCoordinate(req.body.x),
            y: parseCoordinate(req.body.y),
            z: parseCoordinate(req.body.z)
        }

        if (!payload.tipo_id || payload.x === undefined || payload.y === undefined || payload.z === undefined) {
            return res.status(400).json({ message: 'Dados inválidos para estrutura' })
        }

        const estrutura = await criarEstruturaService(mundoId, payload)
        res.status(201).json(estrutura)
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message })
        }
        next(error)
    }
}

export async function criarPortal(req, res, next) {
    try {
        const mundoId = Number(req.params.id)
        if (Number.isNaN(mundoId)) {
            return res.status(400).json({ message: 'ID de mundo inválido' })
        }

        const payload = {
            tipo_id: Number(req.body.tipo_id),
            destino_mundo_id: Number(req.body.destino_mundo_id),
            x: parseCoordinate(req.body.x),
            y: parseCoordinate(req.body.y),
            z: parseCoordinate(req.body.z)
        }

        if (!payload.tipo_id || !payload.destino_mundo_id) {
            return res.status(400).json({ message: 'Dados inválidos para portal' })
        }

        const portal = await criarPortalService(mundoId, payload)
        res.status(201).json(portal)
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message })
        }
        next(error)
    }
}

export async function criarMundo(req, res, next) {
    try {
        const nome = (req.body.nome ?? '').trim()
        const seed = Number(req.body.seed)
        const tickRate = Number(req.body.tick_rate ?? req.body.tickRate)

        if (!nome || Number.isNaN(seed) || Number.isNaN(tickRate)) {
            return res.status(400).json({ message: 'Dados inválidos para criação de mundo' })
        }

        const mundo = await criarMundoService({
            nome,
            seed,
            tick_rate: tickRate
        })

        res.status(201).json(mundo)
    } catch (error) {
        next(error)
    }
}
