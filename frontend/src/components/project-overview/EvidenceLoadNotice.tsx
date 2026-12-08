/** What the evidence panel shows while its data loads, or when that fails. */
export function EvidenceLoadNotice({
  subject,
  failed,
}: {
  /** What is being loaded, such as "Status timeline". */
  subject: string;
  failed: boolean;
}) {
  return failed ? (
    <p role="alert" className="text-red-600">
      The {subject} could not be loaded.
    </p>
  ) : (
    <p role="status" className="text-neutral-500">
      Loading {subject}...
    </p>
  );
}
