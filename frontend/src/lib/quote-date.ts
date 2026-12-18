export function formatQuoteDate(value: unknown): string {
  if (!value) return "-";
  const input = String(value);
  const day = /^(\d{4})-(\d{2})-(\d{2})(?=$|[T ])/.exec(input);
  return day ? `${day[3]}/${day[2]}/${day[1]}` : input.slice(0, 10);
}
