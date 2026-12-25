import { useState } from "react";
import { Link } from "react-router-dom";
import { slugOf, type Chapter, type Launch } from "@/lib/launches";
import { Camera, coverOf, isLong, longDate, NOTE, toneVars } from "./parts";

const Part = ({ chapter: c, preview }: { chapter: Chapter; preview?: boolean }) => {
  const [on, setOn] = useState(0);
  const at = Math.min(on, c.steps.length - 1), s = c.steps[at], image = s?.image ?? c.image;
  // As fotos dos outros passos chegam antes do clique.
  const ahead = () => c.steps.forEach((x) => { if (x.image) new Image().src = x.image; });
  const button = c.link && c.cta && (preview ? <span className="nw-btn">{c.cta}</span> : <Link to={c.link} className="nw-btn">{c.cta}</Link>);
  return (
    <section className="nw-ch">
      <h3 className="nw-serif">{c.title}</h3>
      <p>{c.text}</p>
      <div className={`nw-how ${c.steps.length ? "" : "solo"}`} onPointerEnter={ahead} onFocus={ahead}>
        {(c.steps.length > 0 || button) && (
          <div className="nw-steps">
            {c.steps.length > 0 && <ol>{c.steps.map((x, i) => (
              <li key={i}><button type="button" className={`nw-step ${i === at ? "on" : ""}`} aria-expanded={i === at} onClick={() => setOn(i)}><i>{i + 1}</i><b>{x.title}</b><span><span>{x.text}</span></span></button></li>
            ))}</ol>}
            {button}
          </div>
        )}
        <Camera key={image} intro image={image} alt={`Tela: ${s?.image ? s.title : c.title}`} x={s?.x} y={s?.y} z={s?.z} pin={s ? at + 1 : undefined} />
      </div>
    </section>
  );
};

/** Um lançamento na página Novidades: capa, como usar cada parte e o que mais mudou. */
export const LaunchArticle = ({ launch: l, id, preview }: { launch: Launch; id?: string; preview?: boolean }) => {
  const cover = coverOf(l);
  return (
    <article id={id ?? slugOf(l)} className="nw-rel" style={toneVars(l.tone)}>
      <div className={`nw-cover ${cover ? "" : "flat"}`}>
        <div className="nw-cover-t">
          <span>{`Versão ${l.version}, ${longDate(l.at)}`}</span>
          <h2 className={`nw-serif ${isLong(l.title) ?? ""}`}>{l.title}</h2>
          <p>{l.description}</p>
        </div>
        {cover && <div aria-hidden className="nw-cover-im"><img src={cover} alt="" /></div>}
      </div>
      {l.chapters.map((c) => <Part key={c.id} chapter={c} preview={preview} />)}
      {l.notes.length > 0 && (
        <div className="nw-also">
          <h3>{l.chapters.length ? "Também mudou" : "O que mudou"}</h3>
          <ul>{l.notes.map((n, i) => <li key={i}><span>{NOTE[n.kind]}</span>{n.text}</li>)}</ul>
        </div>
      )}
    </article>
  );
};
