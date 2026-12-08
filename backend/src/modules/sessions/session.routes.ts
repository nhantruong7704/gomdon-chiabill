import { Router } from 'express';
import { createSessionController } from './session.controller.js';
import type { SessionRepository } from './session.repository.js';
import { createSessionService } from './session.service.js';

export function createSessionRouter(repo?: SessionRepository): Router {
  const router = Router();
  const service = createSessionService(repo);
  const controller = createSessionController(service);

  router.get('/', controller.list);
  router.post('/', controller.create);
  router.get('/:code', controller.getByCode);
  router.post('/:code/items', controller.addItem);
  router.delete('/:code/items/:itemId', controller.deleteItem);
  router.post('/:code/lock', controller.lock);
  router.post('/:code/unlock', controller.unlock);
  router.patch('/:code/payments/:paymentId', controller.updatePayment);

  return router;
}
