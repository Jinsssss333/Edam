import { ArrowLeft } from "lucide-react";
import { story, strip } from "../content/approved-copy.json";

export function PrintKit() {
  return (
    <article className="page">
      <h1 tabIndex={-1}>Paper strip</h1>
      <p>{strip.placement}</p>
      <div className="excerpt">
        <strong>{strip.cue}</strong>
        <h2>{story.title}</h2>
        {story.excerpt.map(line => <p key={line}>{line}</p>)}
      </div>
      <a className="pill" href="#listen"><ArrowLeft /> Back to listening</a>
    </article>
  );
}
