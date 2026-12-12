import { ArrowLeft, ClipboardList } from "lucide-react";

export function Review() {
  return (
    <article className="page">
      <ClipboardList className="emblem" />
      <h1 tabIndex={-1}>Review</h1>
      <p>No check-in saved.</p>
      <p className="note">Listening does not record any results.</p>
      <a className="pill" href="#listen"><ArrowLeft /> Back to listening</a>
    </article>
  );
}
