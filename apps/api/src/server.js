import { app } from './app.js';
import { env } from './config/env.js';

const port = env.PORT ?? env.API_PORT;
app.listen(port, '0.0.0.0', () => {
  console.info(`RotaSertão API disponível na porta ${port}.`);
});
