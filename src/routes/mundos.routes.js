import { Router } from 'express'
import { getMundos, getDetalhesMundo } from '../controllers/mundos.controller.js'

const router = Router()

router.get('/', getMundos)
router.get('/:id/detalhes', getDetalhesMundo)

export default router
