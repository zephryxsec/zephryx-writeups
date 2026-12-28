import { plainText } from '@/lib/plain';
import { getAllWriteups, getWriteup } from '@/lib/writeups';

/** Each writeup as plain text, written to out/<id>.txt at build time. */
export const dynamic = 'force-static';
export const dynamicParams = false;

const fileOf = (id: string) => `${id}.txt`;

export function generateStaticParams(): { file: string }[] {
  const files = getAllWriteups().map((w) => fileOf(w.id));
  if (new Set(files).size !== files.length) throw new Error('Two writeups have the same `id`.');
  return files.map((file) => ({ file }));
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const meta = getAllWriteups().find((w) => fileOf(w.id) === file);
  const w = meta && getWriteup(meta.slug);
  return w ? new Response(plainText(w), { headers: { 'content-type': 'text/plain; charset=utf-8' } }) : new Response(null, { status: 404 });
}
