import "./demo/install"; // primeiro: liga o /demo antes de o app criar o cliente do Supabase
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./i18n/config";

createRoot(document.getElementById("root")!).render(<App />);
