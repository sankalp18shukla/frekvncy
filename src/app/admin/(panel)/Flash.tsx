export default async function Flash({ sp }: { sp: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await sp;
  if (s.ok) return <div className="flash" role="status">{String(s.ok)}</div>;
  if (s.err) return <div className="flash bad" role="alert">{String(s.err)}</div>;
  return null;
}
