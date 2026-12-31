export function Brand({ label }: { label: string }) {
  return (
    <a className="brand" href="#top" aria-label={label}>
      <span className="mark" aria-hidden="true"><i /><i /><i /></span>
      islandbuild<span className="dot">.</span>
    </a>
  );
}
