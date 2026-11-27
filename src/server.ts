const MINIMUM_NODE_MAJOR = 24;

function fail(error: unknown): never {
  const reason = error instanceof Error ? error.message : String(error);
  console.error(`Falha ao iniciar a aplicação: ${reason}`);
  process.exit(1);
}

async function main(): Promise<void> {
  if (Number(process.versions.node.split('.')[0]) < MINIMUM_NODE_MAJOR) {
    throw new Error(`é necessário Node.js ${MINIMUM_NODE_MAJOR} ou superior. Versão atual: ${process.versions.node}.`);
  }

  // Import dinâmico: um import estático que chegue ao node:sqlite falharia antes da checagem acima.
  const [{ serve }, { createApp }, { readPort }] = await Promise.all([
    import('@hono/node-server'),
    import('./app.js'),
    import('./config.js'),
  ]);

  const port = readPort();
  const app = await createApp();

  serve({ fetch: app.fetch, port }, () => {
    console.log(`API em http://localhost:${port} (documentação em /docs)`);
  }).on('error', fail);
}

main().catch(fail);
