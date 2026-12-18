import {
  array, type GenericSchema, type InferOutput, integer, lazy, literal, minLength,
  minValue, number, strictObject, optional, parse, picklist, pipe, record, regex, string, union, url, variant,
} from 'valibot';

export const flowId = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const text = pipe(string(), minLength(1));
const web = pipe(text, url(), regex(/^https?:\/\//i));
const messages = union([text, array(text)]);
const ending = variant('type', [
  strictObject({ type: literal('text'), number: pipe(text, regex(/^\+[1-9]\d{6,14}$/)), phrase: text, display: optional(text) }),
  strictObject({ type: picklist(['link', 'qr']), url: web, label: optional(text) }),
  strictObject({ type: literal('demo'), label: optional(text) }),
]);
const theme = strictObject({
  name: text, scheme: optional(picklist(['wall', 'light'])), avatar: optional(text),
  accent: optional(text), menu: optional(text), wallpaper: optional(text), tint: optional(text),
  fade: optional(text), react: optional(text), ask: optional(text), about: optional(web),
  legal: optional(text), privacy: optional(web), terms: optional(web),
});
const deck = strictObject({
  label: optional(text), alts: optional(array(text)), pattern: text,
  count: pipe(number(), integer(), minValue(1)),
});
const reply = strictObject({
  label: text, reply: optional(messages), after: optional(messages), card: optional(text),
  react: optional(picklist(['heart', 'like', 'dislike', 'laugh', 'emphasis', 'question'])),
});
export type Reply = InferOutput<typeof reply> & { options?: Reply[] };
const options: GenericSchema<Reply[]> = lazy(() => array(strictObject({ ...reply.entries, options: optional(options) })));
const branch = strictObject({ ...reply.entries, options: optional(options), key: text, final: optional(text), end: optional(ending) });
const schema = strictObject({
  id: text, theme, opener: messages, branches: array(branch), end: ending, cta: optional(text, 'Get started'),
  cards: optional(record(text, deck), {}), mobileCopy: optional(record(text, text), {}),
});
export type Flow = InferOutput<typeof schema>;
export type Branch = Flow['branches'][number];
export type Deck = InferOutput<typeof deck>;
export type Ending = InferOutput<typeof ending>;

export function parseFlow(data: unknown, id: string) {
  const flow = parse(schema, data);
  if (flow.id !== id || !flowId.test(id)) throw Error('Invalid flow id: ' + id);
  const keys = new Set<string>();
  function validate(node: Reply) {
    if (node.card && !Object.hasOwn(flow.cards, node.card)) throw Error(id + ': unknown card ' + node.card);
    node.options?.forEach(validate);
  }
  for (const root of flow.branches) {
    if (keys.has(root.key)) throw Error(id + ': duplicate branch ' + root.key);
    keys.add(root.key);
    validate(root);
  }
  return flow;
}
