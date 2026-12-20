import newman from 'newman';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/app';

// Піднімає сервіс на вільному порту, запускає колекцію Postman через Newman
// (звіти: консоль + results/newman.xml у форматі JUnit) і зупиняє сервіс.
const server = createApp().listen(0, () => {
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://localhost:${port}`;
  console.log(`Сервіс запущено: ${baseUrl}`);

  newman.run(
    {
      collection: 'postman/orders.postman_collection.json',
      envVar: [{ key: 'baseUrl', value: baseUrl }],
      reporters: ['cli', 'junit'],
      reporter: { junit: { export: 'results/newman.xml' } },
    },
    (err, summary) => {
      server.close();
      if (err) {
        console.error(err);
        process.exit(1);
      }
      process.exit(summary.run.failures.length > 0 ? 1 : 0);
    },
  );
});
