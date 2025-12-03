import { getCollection } from '../db/index.js'
import {
    mapearTiposEntidadePorId,
    mapearTiposEstruturaPorId,
    mapearTiposPortalPorId,
    obterTipoEntidadePorId,
    obterTipoEstruturaPorId,
    obterTipoPortalPorId
} from './tipos.service.js'

export async function listarMundos() {
    const collection = await getCollection('mundos')
    const docs = await collection.find({}, { projection: { _id: 0 } }).sort({ id: 1 }).toArray()
    return docs.map(formatarMundo)
}

export async function getDetalhesMundo(id) {
    const mundoDoc = await getMundoPorId(id)
    const mundo = formatarMundo(mundoDoc)

    const biomas = (mundoDoc.biomas ?? []).map((bioma, index) => ({
        id: bioma.id ?? index + 1,
        nome: bioma.nome
    }))

    const estruturas = await montarEstruturas(mundoDoc)
    const portais = await montarPortais(mundoDoc)
    const entidades = await montarEntidades(mundoDoc.id)

    return {
        mundo,
        biomas,
        portais,
        estruturas,
        entidades
    }
}

export async function getEstatisticas(id) {
    await getMundoPorId(id)

    const entidades = await contarEntidadesPorTipo(id)
    const estruturas = await contarEstruturasPorTipo(id)

    return { entidades, estruturas }
}

export async function criarEntidade(mundoId, payload) {
    const tipo = await obterTipoEntidadePorId(payload.tipo_id)
    if (!tipo) {
        const error = new Error('Tipo de entidade inválido')
        error.status = 400
        throw error
    }

    await getMundoPorId(mundoId)

    const collection = await getCollection('entidades')
    const nextId = await gerarProximoIdEmColecao('entidades')

    const coordenadasInformadas = payload.x !== undefined && payload.y !== undefined && payload.z !== undefined
    const coordenada = {
        x: normalizarInteiro(payload.x, 0),
        y: normalizarInteiro(payload.y, 0),
        z: normalizarInteiro(payload.z, 0)
    }

    const documento = {
        id: nextId,
        nome: payload.nome,
        tipoId: payload.tipo_id,
        mundoId,
        vidaAtual: normalizarInteiro(payload.vida_atual, tipo.vidaBase ?? 0),
        inventario: normalizarInteiro(payload.inventario, 0),
        coordenadaEntidade: coordenada,
        coordenadaInformada: coordenadasInformadas,
        efeitos: []
    }

    await collection.insertOne(documento)

    return {
        id: documento.id,
        tipo: tipo.nome,
        nome: documento.nome,
        vida_atual: documento.vidaAtual,
        inventario: documento.inventario,
        x: coordenadasInformadas ? documento.coordenadaEntidade.x : null,
        y: coordenadasInformadas ? documento.coordenadaEntidade.y : null,
        z: coordenadasInformadas ? documento.coordenadaEntidade.z : null
    }
}

export async function criarEstrutura(mundoId, payload) {
    const tipo = await obterTipoEstruturaPorId(payload.tipo_id)
    if (!tipo) {
        const error = new Error('Tipo de estrutura inválido')
        error.status = 400
        throw error
    }

    const mundosCollection = await getCollection('mundos')
    const mundoDoc = await getMundoPorId(mundoId)

    const estruturas = mundoDoc.estruturaInstancias ?? []
    const nextId = gerarProximoIdParaArray(estruturas)

    const estrutura = {
        id: nextId,
        tipoId: payload.tipo_id,
        x: payload.x,
        y: payload.y,
        z: payload.z
    }

    await mundosCollection.updateOne(
        { _id: mundoDoc._id },
        { $push: { estruturaInstancias: estrutura } }
    )

    return { ...estrutura, tipo: tipo.nome }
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

    const origemDimensao = inferirDimensao(origemMundo.nome)
    const destinoDimensao = inferirDimensao(destinoMundo.nome)

    if (!validarCompatibilidadePortal(portalTipo.nome, origemDimensao, destinoDimensao)) {
        const error = new Error('Portal incompatível com os mundos selecionados')
        error.status = 400
        throw error
    }

    const mundosCollection = await getCollection('mundos')
    const portaisAtuais = origemMundo.portalInstancias ?? []
    const nextId = gerarProximoIdParaArray(portaisAtuais)

    const portal = {
        id: nextId,
        tipoId: payload.tipo_id,
        destinoMundoId: payload.destino_mundo_id
    }

    if (payload.x !== undefined && payload.y !== undefined && payload.z !== undefined) {
        portal.x = payload.x
        portal.y = payload.y
        portal.z = payload.z
    }

    await mundosCollection.updateOne(
        { _id: origemMundo._id },
        { $push: { portalInstancias: portal } }
    )

    return {
        ...portal,
        tipo_portal: portalTipo.nome,
        origem_mundo: origemMundo.nome,
        destino_mundo: destinoMundo.nome
    }
}

export async function criarMundo(payload) {
    const collection = await getCollection('mundos')
    const nextId = await gerarProximoIdEmColecao('mundos')

    const documento = {
        id: nextId,
        nome: payload.nome,
        seed: payload.seed,
        tickRate: payload.tick_rate ?? payload.tickRate,
        biomas: [],
        estruturaInstancias: [],
        portalInstancias: []
    }

    await collection.insertOne(documento)
    return formatarMundo(documento)
}

async function montarEstruturas(mundoDoc) {
    const instancias = mundoDoc.estruturaInstancias ?? []
    const tipoIds = instancias.map((instancia) => instancia.tipoId)
    const tiposMap = await mapearTiposEstruturaPorId(tipoIds)

    return instancias.map((instancia, index) => ({
        id: instancia.id ?? index + 1,
        tipo: tiposMap.get(instancia.tipoId)?.nome ?? 'Estrutura desconhecida',
        x: instancia.x,
        y: instancia.y,
        z: instancia.z
    }))
}

async function montarPortais(mundoDoc) {
    const portaisProprios = mundoDoc.portalInstancias ?? []
    const destinos = portaisProprios.map((portal) => portal.destinoMundoId)

    const mundosCollection = await getCollection('mundos')
    const mundosDestino = destinos.length
        ? await mundosCollection.find({ id: { $in: destinos } }, { projection: { id: 1, nome: 1 } }).toArray()
        : []

    const portaisQueChegam = await mundosCollection.find(
        { 'portalInstancias.destinoMundoId': mundoDoc.id },
        { projection: { id: 1, nome: 1, portalInstancias: 1 } }
    ).toArray()

    const tiposIds = [
        ...portaisProprios.map((portal) => portal.tipoId),
        ...portaisQueChegam.flatMap((doc) =>
            (doc.portalInstancias ?? [])
                .filter((portal) => portal.destinoMundoId === mundoDoc.id)
                .map((portal) => portal.tipoId)
        )
    ]

    const tiposMap = await mapearTiposPortalPorId(tiposIds)
    const mundoPorId = new Map([
        [mundoDoc.id, mundoDoc.nome],
        ...mundosDestino.map((destino) => [destino.id, destino.nome])
    ])

    const portaisOrigem = portaisProprios.map((portal, index) => ({
        id: portal.id ?? `out-${index + 1}`,
        tipo_portal: tiposMap.get(portal.tipoId)?.nome ?? 'Portal desconhecido',
        origem_mundo: mundoDoc.nome,
        destino_mundo: mundoPorId.get(portal.destinoMundoId) ?? `Mundo ${portal.destinoMundoId}`
    }))

    const portaisDeEntrada = portaisQueChegam.flatMap((doc) =>
        (doc.portalInstancias ?? [])
            .filter((portal) => portal.destinoMundoId === mundoDoc.id)
            .map((portal, index) => ({
                id: portal.id ?? `in-${doc.id}-${index + 1}`,
                tipo_portal: tiposMap.get(portal.tipoId)?.nome ?? 'Portal desconhecido',
                origem_mundo: doc.nome,
                destino_mundo: mundoDoc.nome
            }))
    )

    return [...portaisOrigem, ...portaisDeEntrada]
}

async function montarEntidades(mundoId) {
    const collection = await getCollection('entidades')
    const docs = await collection.find({ mundoId }, { projection: { _id: 0 } }).sort({ id: 1 }).toArray()
    if (!docs.length) return []

    const tiposMap = await mapearTiposEntidadePorId(docs.map((doc) => doc.tipoId))

    const entidadesBase = docs.map((doc) => {
        const coordenadasInformadas = doc.coordenadaInformada ?? coordenadasPresentes(doc.coordenadaEntidade)
        return {
            id: doc.id,
            tipo: tiposMap.get(doc.tipoId)?.nome ?? 'Entidade desconhecida',
            nome: doc.nome,
            vida_atual: doc.vidaAtual,
            inventario: doc.inventario,
            x: coordenadasInformadas ? doc.coordenadaEntidade?.x : null,
            y: coordenadasInformadas ? doc.coordenadaEntidade?.y : null,
            z: coordenadasInformadas ? doc.coordenadaEntidade?.z : null
        }
    })

    return anexarItensEntidades(entidadesBase)
}

async function contarEntidadesPorTipo(mundoId) {
    const collection = await getCollection('entidades')
    const agregados = await collection.aggregate([
        { $match: { mundoId } },
        { $group: { _id: '$tipoId', quantidade: { $sum: 1 } } },
        { $sort: { quantidade: -1 } }
    ]).toArray()

    if (!agregados.length) return []

    const tiposMap = await mapearTiposEntidadePorId(agregados.map((item) => item._id))
    return agregados.map((item) => ({
        tipo: tiposMap.get(item._id)?.nome ?? 'Entidade desconhecida',
        quantidade: item.quantidade
    }))
}

async function contarEstruturasPorTipo(mundoId) {
    const mundoDoc = await getMundoPorId(mundoId)
    const instancias = mundoDoc.estruturaInstancias ?? []
    if (!instancias.length) return []

    const contador = instancias.reduce((acc, instancia) => {
        const atual = acc.get(instancia.tipoId) ?? 0
        acc.set(instancia.tipoId, atual + 1)
        return acc
    }, new Map())

    const tiposMap = await mapearTiposEstruturaPorId(Array.from(contador.keys()))

    return Array.from(contador.entries()).map(([tipoId, quantidade]) => ({
        tipo: tiposMap.get(tipoId)?.nome ?? 'Estrutura desconhecida',
        quantidade
    })).sort((a, b) => b.quantidade - a.quantidade)
}

async function getMundoPorId(id) {
    const collection = await getCollection('mundos')
    const mundo = await collection.findOne({ id })
    if (!mundo) {
        const error = new Error('Mundo não encontrado')
        error.status = 404
        throw error
    }
    return mundo
}

async function gerarProximoIdEmColecao(collectionName) {
    const collection = await getCollection(collectionName)
    const ultimo = await collection.find({}, { projection: { id: 1 }, sort: { id: -1 }, limit: 1 }).next()
    return (ultimo?.id ?? 0) + 1
}

function gerarProximoIdParaArray(items = []) {
    const ids = items.map((item) => item.id).filter((id) => Number.isInteger(id))
    const maior = ids.length ? Math.max(...ids) : 0
    return maior + 1
}

function inferirDimensao(nome) {
    const base = (nome ?? '').toLowerCase()
    if (base.includes('nether')) return 'nether'
    if (base.includes('end')) return 'end'
    return 'overworld'
}

function formatarMundo(mundo) {
    if (!mundo) return null
    const tickRate = mundo.tick_rate ?? mundo.tickRate
    return {
        id: mundo.id,
        nome: mundo.nome,
        seed: mundo.seed,
        tick_rate: tickRate,
        tickRate,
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

function coordenadasPresentes(coordenada = {}) {
    return ['x', 'y', 'z'].some((chave) => coordenada[chave] !== undefined && coordenada[chave] !== null)
}

function normalizarInteiro(valor, fallback = 0) {
    const numero = Number(valor)
    if (Number.isNaN(numero)) {
        return fallback
    }
    return Math.trunc(numero)
}

async function anexarItensEntidades(entidades) {
    if (!entidades.length) {
        return []
    }

    const entidadeIds = entidades.map((entidade) => entidade.id)
    const collection = await getCollection('itemInstancia')
    const itens = await collection.find(
        { donoEntidadeId: { $in: entidadeIds } }
    ).toArray()

    const itensPorEntidade = itens.reduce((acc, item) => {
        if (!acc.has(item.donoEntidadeId)) {
            acc.set(item.donoEntidadeId, [])
        }
        acc.get(item.donoEntidadeId).push({
            id: item.id ?? item._id?.toString(),
            tipo_item: item.itemTipo?.nome ?? 'Item desconhecido',
            durabilidade: item.durabilidade ?? null
        })
        return acc
    }, new Map())

    return entidades.map((entidade) => ({
        ...entidade,
        itens: itensPorEntidade.get(entidade.id) ?? []
    }))
}
