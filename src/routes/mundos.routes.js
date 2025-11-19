import { Router } from 'express'
import { getMundos, getDetalhesMundo, getEstatisticas, criarEntidade, criarEstrutura, criarPortal, criarMundo } from '../controllers/mundos.controller.js'

const router = Router()

router.get('/', getMundos)
router.post('/', criarMundo)
router.get('/:id/detalhes', getDetalhesMundo)
router.get('/:id/estatisticas', getEstatisticas)
router.post('/:id/entidades', criarEntidade)
router.post('/:id/estruturas', criarEstrutura)
router.post('/:id/portais', criarPortal)

export default router
