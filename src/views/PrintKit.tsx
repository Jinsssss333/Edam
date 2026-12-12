import { story, strip } from "../content/approved-copy.json";
export function PrintKit(){
  return <article className="page print-kit">
    <div className="row">
      <h1 tabIndex={-1}>Paper strip</h1>
      <button className="primary" onClick={async()=>{await document.fonts.ready; window.print();}}>Print / Save as PDF</button>
    </div>
    <p>Choose A4 portrait at 100% scale. Cut along the dashed line.</p>
    <div className="sheet">
      <div className="cut"><span className="paper-marker"/><strong>{strip.cue}</strong></div>
      <div className="excerpt">
        <small>Edam · Reading guide</small>
        <h2>{story.title}</h2>
        {story.excerpt.map(line=><p key={line}>{line}</p>)}
        <hr/><p>{strip.placement}</p>
      </div>
    </div>
    <a href="#listen">Back to listening</a>
  </article>;
}
