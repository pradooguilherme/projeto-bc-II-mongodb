import jogadoresRoutes from './jogadores.routes.js'
import mundosRoutes from './mundos.routes.js'

export function registerRoutes(app) {
    app.use('/jogadores', jogadoresRoutes)
    app.use('/mundos', mundosRoutes)
}
