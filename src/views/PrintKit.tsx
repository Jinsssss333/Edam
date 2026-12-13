import { story, strip } from "../content/approved-copy.json";
import type { Reading } from "./Listen";

// Leave room for the cut guide and placement cue on one sheet, even for wide glyphs.
function excerpt(lines:string[]) {
  const text = lines.join(" ").replace(/\s+/g, " ").trim();
  const start = Array.from(text.slice(0, 520)).slice(0, 260).join("");
  if (start.length === text.length) return start;
  const lastSpace = start.lastIndexOf(" ");
  return (lastSpace > 160 ? start.slice(0,lastSpace) : start) + "…";
}

export function PrintKit({reading}:{reading?:Reading}){
  const passage = reading && excerpt(reading.lines);
  return <article className="page print-kit">
    <div className="row">
      <h1 tabIndex={-1}>Paper strip</h1>
      <button className="primary" onClick={async()=>{await document.fonts.ready; window.print();}}>Print / Save as PDF</button>
    </div>
    <p>Choose A4 portrait at 100% scale. Cut along the dashed line.</p>
    {reading && <p className="note">{passage ? "Excerpt from the captions for " : "To include an excerpt, load TXT, SRT or VTT captions in Listen for "}<bdi>{reading.name}</bdi>.</p>}
    <div className="sheet">
      <div className="cut"><span className="paper-marker"/><strong>{strip.cue}</strong></div>
      <div className="excerpt">
        <small>Edam · Reading guide</small>
        <h2>{reading ? passage ? "Reading excerpt" : "Use with your own page" : story.title}</h2>
        {reading ? passage && <p>{passage}</p> : story.excerpt.map(line=><p key={line}>{line}</p>)}
        <hr/><p>{strip.placement}</p>
      </div>
    </div>
    <a href="#listen">Back to listening</a>
  </article>;
}
