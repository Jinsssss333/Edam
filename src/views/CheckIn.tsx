import { ArrowLeft, CircleDot } from "lucide-react";

export function CheckIn() {
  return (
    <article className="page">
      <CircleDot className="emblem" />
      <h1 tabIndex={-1}>Check-in</h1>
      <p>Four circles will appear one at a time. Tap the circle when it appears.</p>
      <p className="note">This optional activity is not available in this preview.</p>
      <a className="pill" href="#listen"><ArrowLeft /> Back to listening</a>
    </article>
  );
}
