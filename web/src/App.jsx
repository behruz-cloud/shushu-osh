import React from "react";
import Customer, { MenuOnly } from "./Customer.jsx";
import Kitchen from "./Kitchen.jsx";
import Waiter from "./Waiter.jsx";
import Cashier from "./Cashier.jsx";
import Admin from "./Admin.jsx";
import Demo from "./Demo.jsx";
import { StaffApp, Toaster } from "./ui.jsx";

export default function App() {
  const p = window.location.pathname.replace(/\/+$/, "") || "/";
  let page;
  const m = /^\/t\/([a-z0-9-]+)$/.exec(p);
  if (m) page = <Customer slug={m[1]} />;
  else if (p === "/oshxona") page = <StaffApp role="kitchen">{(x) => <Kitchen {...x} />}</StaffApp>;
  else if (p === "/ofitsiant") page = <StaffApp role="waiter">{(x) => <Waiter {...x} />}</StaffApp>;
  else if (p === "/kassa") page = <StaffApp role="cashier">{(x) => <Cashier {...x} />}</StaffApp>;
  else if (p === "/admin") page = <StaffApp role="admin">{(x) => <Admin {...x} />}</StaffApp>;
  else if (p === "/demo") page = <Demo />;
  else page = <MenuOnly />;
  return <>{page}<Toaster /></>;
}
