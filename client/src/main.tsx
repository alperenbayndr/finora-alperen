import { Checkout } from "./pages/Pricing";
import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { query } from "./components/ui";
import Landing from "./pages/Landing";
import { AssistantWidget } from "./components/AssistantWidget";
import "./style.css";
const Auth = lazy(() => import("./pages/Auth")),
  Workspace = lazy(() => import("./pages/Workspace")),
  NotFound = lazy(() => import("./pages/NotFound"));
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={query}>
    <BrowserRouter>
      <Suspense fallback={<div className="skeleton" />}>
        <Routes>
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/" element={<Landing />} />
          {(["login", "register", "reset", "forgot"] as const).map((m) => (
            <Route key={m} path={"/" + m} element={<Auth mode={m} />} />
          ))}
          <Route path="/app/:section?/:symbol?" element={<Workspace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <AssistantWidget />
    </BrowserRouter>
  </QueryClientProvider>,
);