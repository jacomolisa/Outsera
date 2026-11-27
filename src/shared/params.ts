// Parâmetros de caminho e de consulta. Regras em docs/api-contract.md, "Parâmetros".
import { z } from '@hono/zod-openapi';

interface IntegerDoc {
  description: string;
  example: number;
  minimum: number;
  maximum?: number;
}

/** Converte o texto só quando ele é escrito apenas com dígitos. O resto falha na validação. */
function toInteger(value: unknown): unknown {
  return typeof value === 'string' && /^[0-9]+$/.test(value) ? Number(value) : value;
}

function integerBetween({ minimum, maximum = Number.MAX_SAFE_INTEGER }: IntegerDoc) {
  return z.number().int().min(minimum).max(maximum);
}

// O preprocess esconde o tipo do gerador do OpenAPI, então ele é declarado aqui.
function openApiInteger({ description, example, minimum, maximum = Number.MAX_SAFE_INTEGER }: IntegerDoc) {
  return { type: 'integer' as const, description, example, minimum, maximum };
}

export function optionalInteger(doc: IntegerDoc) {
  return z
    .preprocess(toInteger, integerBetween(doc).optional())
    .openapi({ ...openApiInteger(doc), param: { required: false } });
}

export function integerWithDefault(doc: IntegerDoc & { defaultValue: number }) {
  return z
    .preprocess(toInteger, integerBetween(doc).default(doc.defaultValue))
    .openapi({ ...openApiInteger(doc), default: doc.defaultValue, param: { required: false } });
}

export function idParams(description: string) {
  const doc = { description, example: 1, minimum: 1 };
  return z.object({
    id: z.preprocess(toInteger, integerBetween(doc)).openapi({ ...openApiInteger(doc), param: { required: true } }),
  });
}
