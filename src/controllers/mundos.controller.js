import { listarMundos, getDetalhesMundo as getDetalhesMundoService, getEstatisticas as getEstatisticasService } from '../services/mundos.service.js'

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
