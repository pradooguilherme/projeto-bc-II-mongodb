import { Router } from 'express'
import { getMundos, getDetalhesMundo, getEstatisticas } from '../controllers/mundos.controller.js'

const router = Router()

router.get('/', getMundos)
router.get('/:id/detalhes', getDetalhesMundo)
router.get('/:id/estatisticas', getEstatisticas)

export default router
