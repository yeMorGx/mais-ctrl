import { useEffect, useState } from "react";
import { DesktopLanding, MobileLanding } from "./Landings";

const QUERY = "(min-width: 1024px)";

/** Computador e celular recebem landings diferentes. */
export const StoryLanding = () => {
  const [desktop, setDesktop] = useState(() => typeof window !== "undefined" && window.matchMedia(QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const on = () => setDesktop(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return desktop ? <DesktopLanding /> : <MobileLanding />;
};

export default StoryLanding;
