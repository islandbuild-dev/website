export function emit(
  target: EventTarget,
  name: string,
  fields: Record<string, unknown> = {},
) {
  const event = new Event(name, { cancelable: true });
  for (const [key, value] of Object.entries(fields)) {
    Object.defineProperty(event, key, { value });
  }
  target.dispatchEvent(event);
  return event.defaultPrevented;
}
