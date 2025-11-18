import { listarTiposEntidades, listarTiposEstruturas, listarTiposPortais } from '../services/tipos.service.js'

export async function getTiposEntidades(req, res, next) {
    try {
        const tipos = await listarTiposEntidades()
        res.json(tipos)
    } catch (error) {
        next(error)
    }
}

export async function getTiposEstruturas(req, res, next) {
    try {
        const tipos = await listarTiposEstruturas()
        res.json(tipos)
    } catch (error) {
        next(error)
    }
}

export async function getTiposPortais(req, res, next) {
    try {
        const tipos = await listarTiposPortais()
        res.json(tipos)
    } catch (error) {
        next(error)
    }
}
