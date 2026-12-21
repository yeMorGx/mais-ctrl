import { useState } from "react";
import { typeInfo, type Valued } from "@/lib/investments";

/** Logo do ativo, ou as duas primeiras letras. */
export const AssetLogo = ({ item }: { item: Valued }) => {
  const [broken, setBroken] = useState(false);
  const logo = item.quote?.logo;
  if (logo && !broken) {
    return <img src={logo} alt="" className="h-10 w-10 shrink-0 rounded-xl bg-secondary object-contain p-1" onError={() => setBroken(true)} />;
  }
  const t = typeInfo(item.type);
  const letters = (item.ticker || item.name).replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase();
  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-xs font-bold" style={{ color: t.color }}>
      {letters || "•"}
    </span>
  );
};
