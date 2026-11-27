// Variáveis de ambiente. Documentadas em docs/api-contract.md. Variável vazia conta como ausente.
const DEFAULT_CSV_PATH = 'docs/challenge/Movielist.csv';
const DEFAULT_PORT = 3000;
const MAX_PORT = 65535;

export function readCsvPath(env: NodeJS.ProcessEnv = process.env): string {
  return env.CSV_PATH || DEFAULT_CSV_PATH;
}

export function readPort(env: NodeJS.ProcessEnv = process.env): number {
  const value = env.PORT;
  if (!value) return DEFAULT_PORT;

  const port = Number(value);
  if (!/^[0-9]+$/.test(value) || port < 1 || port > MAX_PORT) {
    throw new Error(`PORT inválida: "${value}". Use um número de 1 a ${MAX_PORT}.`);
  }
  return port;
}
