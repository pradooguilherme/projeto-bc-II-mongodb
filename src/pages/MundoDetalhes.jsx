import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    ResponsiveContainer
} from 'recharts'

const initialState = {
    loading: true,
    error: null,
    data: null
}

const initialEstatisticasState = {
    loading: true,
    error: null,
    data: null
}

export default function MundoDetalhes() {
    const { id } = useParams()
    const [state, setState] = useState(initialState)
    const [estatisticas, setEstatisticas] = useState(initialEstatisticasState)

    useEffect(() => {
        let isMounted = true

        async function fetchDetalhes() {
            setState(prev => ({ ...prev, loading: true, error: null }))
            try {
                const response = await fetch(`/mundos/${encodeURIComponent(id)}/detalhes`)
                if (!response.ok) {
                    throw new Error('Não foi possível carregar os detalhes do mundo.')
                }
                const data = await response.json()
                if (isMounted) {
                    setState({ loading: false, error: null, data })
                }
            } catch (error) {
                console.error(error)
                if (isMounted) {
                    setState({ loading: false, error: error.message, data: null })
                }
            }
        }

        if (id) {
            fetchDetalhes()
        }

        return () => {
            isMounted = false
        }
    }, [id])

    useEffect(() => {
        let isMounted = true

        async function fetchEstatisticas() {
            setEstatisticas(prev => ({ ...prev, loading: true, error: null }))
            try {
                const response = await fetch(`/mundos/${encodeURIComponent(id)}/estatisticas`)
                if (!response.ok) {
                    throw new Error('Não foi possível carregar as estatísticas do mundo.')
                }
                const data = await response.json()
                if (isMounted) {
                    setEstatisticas({ loading: false, error: null, data })
                }
            } catch (error) {
                console.error(error)
                if (isMounted) {
                    setEstatisticas({ loading: false, error: error.message, data: null })
                }
            }
        }

        if (id) {
            fetchEstatisticas()
        }

        return () => {
            isMounted = false
        }
    }, [id])

    const { loading, error, data } = state

    const sections = useMemo(() => {
        if (!data) {
            return null
        }

        return [
            renderInfoSection(data.mundo),
            renderBiomasSection(data.biomas),
            renderPortaisSection(data.portais),
            renderEstruturasSection(data.estruturas),
            renderEntidadesSection(data.entidades)
        ]
    }, [data])

    const visualizationSection = useMemo(() => {
        const renderWrapper = (content) => (
            <div className="minecraft-section">
                <h2 className="minecraft-title">VISUALIZAÇÃO DO MUNDO</h2>
                {content}
            </div>
        )

        if (estatisticas.loading) {
            return renderWrapper(
                <div className="minecraft-state">
                    <p>Carregando visualização...</p>
                </div>
            )
        }

        if (estatisticas.error) {
            return renderWrapper(
                <div className="minecraft-state minecraft-state--error">
                    <p>{estatisticas.error}</p>
                </div>
            )
        }

        if (!estatisticas.data) {
            return renderWrapper(
                <div className="minecraft-state minecraft-empty">
                    <p>Nada registrado para este mundo.</p>
                </div>
            )
        }

        const { entidades = [], estruturas = [] } = estatisticas.data

        if (!entidades.length && !estruturas.length) {
            return renderWrapper(
                <div className="minecraft-state minecraft-empty">
                    <p>Nada registrado para este mundo.</p>
                </div>
            )
        }

        return renderVisualizationSection(estatisticas.data)
    }, [estatisticas])

    return (
        <section className="details-page minecraft-page">
            <div className="details-page__header">
                <Link className="minecraft-button minecraft-button--secondary back-link" to="/">← Voltar</Link>
                <div>
                    <p className="details-page__subtitle">Visualizando mundo</p>
                    <h1 className="details-page__title">
                        {loading && 'Carregando...'}
                        {!loading && data?.mundo?.nome}
                    </h1>
                </div>
            </div>

            {loading && (
                <div className="minecraft-state">
                    <p>Carregando detalhes...</p>
                </div>
            )}

            {error && !loading && (
                <div className="minecraft-state minecraft-state--error">
                    <p>{error}</p>
                </div>
            )}

            {visualizationSection}

            {!loading && !error && sections}
        </section>
    )
}

function renderSection(title, children) {
    return (
        <section className="details-section minecraft-section" key={title}>
            <div className="details-section__header">
                <h2>{title}</h2>
            </div>
            {children}
        </section>
    )
}

function renderInfoSection(mundo) {
    if (!mundo) return null

    return renderSection(
        'Informações do mundo',
        <div className="details-grid details-grid--info">
            {infoCard('Nome', mundo.nome)}
            {infoCard('Seed', mundo.seed ?? '—')}
            {infoCard('Tick Rate', mundo.tick_rate ?? '—')}
        </div>
    )
}

function renderBiomasSection(biomas = []) {
    if (!biomas.length) {
        return renderSection('Biomas do mundo', <div className="details-empty">Nenhum bioma associado.</div>)
    }

    return renderSection(
        'Biomas do mundo',
        <div className="details-grid details-grid--compact">
            {biomas.map((bioma) => (
                <article className="details-card details-card--center" key={bioma.id}>
                    <h3 className="details-card__title">{bioma.nome}</h3>
                </article>
            ))}
        </div>
    )
}

function renderPortaisSection(portais = []) {
    if (!portais.length) {
        return renderSection('Portais conectados', <div className="details-empty">Nenhum portal conectado a este mundo.</div>)
    }

    return renderSection(
        'Portais conectados',
        <div className="details-grid">
            {portais.map((portal) => (
                <article className="details-card details-card--stacked" key={portal.id}>
                    <h3 className="details-card__title">{portal.tipo_portal}</h3>
                    <p className="details-card__meta"><strong>Origem:</strong> {portal.origem_mundo}</p>
                    <p className="details-card__meta"><strong>Destino:</strong> {portal.destino_mundo}</p>
                </article>
            ))}
        </div>
    )
}

function renderEstruturasSection(estruturas = []) {
    if (!estruturas.length) {
        return renderSection('Estruturas registradas', <div className="details-empty">Nenhuma estrutura cadastrada.</div>)
    }

    return renderSection(
        'Estruturas registradas',
        <div className="details-grid">
            {estruturas.map((estrutura) => (
                <article className="details-card details-card--stacked" key={estrutura.id}>
                    <h3 className="details-card__title">{estrutura.tipo}</h3>
                    <p className="details-card__meta"><strong>ID:</strong> {estrutura.id}</p>
                    <p className="details-card__meta">
                        <strong>Coordenadas:</strong> ({estrutura.x}, {estrutura.y}, {estrutura.z})
                    </p>
                </article>
            ))}
        </div>
    )
}

function renderEntidadesSection(entidades = []) {
    if (!entidades.length) {
        return renderSection('Entidades presentes no mundo', <div className="details-empty">Nenhuma entidade encontrada.</div>)
    }

    return renderSection(
        'Entidades presentes no mundo',
        <div className="details-grid">
            {entidades.map((entidade) => (
                <article className="details-card details-card--stacked" key={entidade.id}>
                    <h3 className="details-card__title">{entidade.nome}</h3>
                    <p className="details-card__meta"><strong>Tipo:</strong> {entidade.tipo}</p>
                    <p className="details-card__meta"><strong>Vida atual:</strong> {entidade.vida_atual ?? '—'}</p>
                    <p className="details-card__meta"><strong>Inventário:</strong> {formatInventario(entidade.inventario)}</p>
                    {renderCoords(entidade)}
                </article>
            ))}
        </div>
    )
}

function infoCard(label, value) {
    return (
        <div className="details-card" key={label}>
            <span className="details-card__label">{label}</span>
            <strong className="details-card__value">{value}</strong>
        </div>
    )
}

function formatInventario(inventario) {
    if (inventario === null || inventario === undefined || inventario === '') {
        return '—'
    }

    if (typeof inventario === 'object') {
        try {
            return JSON.stringify(inventario)
        } catch (error) {
            console.error(error)
            return '—'
        }
    }

    return String(inventario)
}

function renderCoords(entidade) {
    const hasCoordinates = [entidade.x, entidade.y, entidade.z].some((value) => value !== null && value !== undefined)
    if (!hasCoordinates) return null

    return (
        <p className="details-card__meta">
            <strong>Coordenadas:</strong> ({entidade.x ?? '—'}, {entidade.y ?? '—'}, {entidade.z ?? '—'})
        </p>
    )
}

function renderVisualizationSection(data) {
    return (
        <div className="minecraft-section">
            <h2 className="minecraft-title">VISUALIZAÇÃO DO MUNDO</h2>
            <div className="charts-grid">
                <ChartCard title="Entidades por Tipo" color="#6BA543" data={data.entidades} />
                <ChartCard title="Estruturas por Tipo" color="#3A83F5" data={data.estruturas} />
            </div>
        </div>
    )
}

function ChartCard({ title, data, color }) {
    const hasData = Array.isArray(data) && data.length > 0

    return (
        <div className="chart-card">
            <h3>{title}</h3>
            <div className="chart-card__body">
                {hasData ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                            <CartesianGrid stroke="#ccc" strokeDasharray="3 3" />
                            <XAxis dataKey="tipo" tick={{ fill: '#3A3A3A', fontFamily: 'Minecraftia, sans-serif', fontSize: 12 }} interval={0} angle={-10} textAnchor="end" height={60} />
                            <YAxis tick={{ fill: '#3A3A3A', fontFamily: 'Minecraftia, sans-serif', fontSize: 12 }} allowDecimals={false} />
                            <Tooltip contentStyle={{ background: '#1E1E1E', border: '2px solid #5E5E5E', borderRadius: 0, color: '#fff' }} />
                            <Bar dataKey="quantidade" fill={color} />
                        </BarChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="minecraft-state minecraft-empty">
                        <p>Nada registrado para este mundo.</p>
                    </div>
                )}
            </div>
        </div>
    )
}
