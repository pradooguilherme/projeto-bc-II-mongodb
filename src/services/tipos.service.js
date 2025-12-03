import { getCollection } from '../db/index.js'

async function listarTipos(collectionName) {
    const collection = await getCollection(collectionName)
    const cursor = collection.find({}, { projection: { _id: 0 } }).sort({ nome: 1 })
    return cursor.toArray()
}

async function obterTipoPorId(collectionName, id) {
    if (Number.isNaN(id)) return null
    const collection = await getCollection(collectionName)
    return collection.findOne({ id })
}

async function obterTiposPorIds(collectionName, ids = []) {
    const filtered = Array.from(
        new Set(ids.filter((value) => typeof value === 'number' && !Number.isNaN(value)))
    )
    if (!filtered.length) return new Map()

    const collection = await getCollection(collectionName)
    const docs = await collection.find({ id: { $in: filtered } }, { projection: { _id: 0 } }).toArray()
    return docs.reduce((acc, doc) => acc.set(doc.id, doc), new Map())
}

export async function listarTiposEntidades() {
    return listarTipos('entidadeTipo')
}

export async function listarTiposEstruturas() {
    return listarTipos('estruturaTipo')
}

export async function listarTiposPortais() {
    return listarTipos('portalTipo')
}

export async function obterTipoEntidadePorId(tipoId) {
    return obterTipoPorId('entidadeTipo', tipoId)
}

export async function obterTipoEstruturaPorId(tipoId) {
    return obterTipoPorId('estruturaTipo', tipoId)
}

export async function obterTipoPortalPorId(tipoId) {
    return obterTipoPorId('portalTipo', tipoId)
}

export async function mapearTiposEntidadePorId(ids) {
    return obterTiposPorIds('entidadeTipo', ids)
}

export async function mapearTiposEstruturaPorId(ids) {
    return obterTiposPorIds('estruturaTipo', ids)
}

export async function mapearTiposPortalPorId(ids) {
    return obterTiposPorIds('portalTipo', ids)
}
