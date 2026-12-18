import { beforeAll, afterEach, afterAll } from 'vitest';
import { server } from './msw/server';

// 'error' - запит до неописаної адреси не йде в реальну мережу, а валить тест
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
// Повертає обробники до початкових: server.use() з одного тесту не впливає на інші
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
