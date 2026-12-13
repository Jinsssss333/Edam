"use client";

import { useEffect, useRef, useState } from "react";
import { CircleDot, ClipboardList, Headphones, ScrollText, X } from "lucide-react";
import { Offline } from "./Offline";
import type { Source } from "../audio/engine";
import { Listen, type Reading } from "../views/Listen";
import { CheckIn } from "../views/CheckIn";
import { Review } from "../views/Review";
import { PrintKit } from "../views/PrintKit";
import { Runs } from "../storage/Runs";

const routes = [
  { id: "listen", title: "Listen", Icon: Headphones, View: null },
  { id: "checkin", title: "Check-in", Icon: CircleDot, View: CheckIn },
  { id: "review", title: "Review", Icon: ClipboardList, View: Review },
  { id: "print", title: "Paper strip", Icon: ScrollText, View: PrintKit },
] as const;

export default function Page() {
  const [source,setSource] = useState<Source>();
  const [reading,setReading] = useState<Reading>();
  const [route, setRoute] = useState<(typeof routes)[number] | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLElement>(null);
  const current = route ?? routes[0];
  const { View } = current;

  useEffect(() => {
    const sync = () => {
      const match = routes.find(({ id }) => location.hash === "#" + id);
      if (!match) history.replaceState(history.state, "", "#listen");
      menu.current?.close();
      setRoute(match ?? routes[0]);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    if (!route) return;
    document.title = route.title + " · Edam";
    main.current?.querySelector("h1")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [route]);

  return (
    <div className={current.id === "listen" ? "home" : "inner"} inert={!route}>
      <header>
        <div className="brand">Edam <small>Spatial Attention Aid</small><Offline source={source}/></div>
        <nav className="tabs" aria-label="Main" hidden={menuOpen}>
          {routes.map(({id,title})=><a key={id} href={"#"+id} aria-current={current.id===id?"page":undefined}>{title}</a>)}
        </nav>
        <button className="pill menu-button" onClick={() => {
          setMenuOpen(true);
          menu.current?.showModal();
        }} aria-haspopup="dialog">
          Menu
        </button>
        <dialog ref={menu} aria-label="Menu" onClose={() => setMenuOpen(false)} onClick={e => {
          if (e.target === e.currentTarget) menu.current?.close();
        }}>
          <div className="dialog-body">
            <div className="dialog-title">
              <h2>Menu</h2>
              <button aria-label="Close menu" onClick={() => menu.current?.close()}><X /></button>
            </div>
            <nav aria-label="Main">
              {routes.map(({id, title, Icon}) =>
                <a key={id} href={"#" + id} aria-current={current.id === id ? "page" : undefined}
                  onClick={() => menu.current?.close()}><Icon />{title}</a>
              )}
            </nav>
          </div>
        </dialog>
      </header>
      <main ref={main}>
        {/* Keep the selected clip in this tab only. Leaving Listen always stops it. */}
        <Listen visible={current.id==="listen"} menuOpen={menuOpen} onSource={setSource} onReading={setReading}/>
        <Runs>{View && <View menuOpen={menuOpen} reading={reading}/>}</Runs>
      </main>
    </div>
  );
}
