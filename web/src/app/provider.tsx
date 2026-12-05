"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Provider } from "@react-spectrum/s2/Provider";

declare module "@react-spectrum/s2/Provider" {
  interface RouterConfig {
    routerOptions: NonNullable<Parameters<ReturnType<typeof useRouter>["push"]>[1]>;
  }
}

type Scheme = "light" | "dark";
const SchemeContext = createContext<{ scheme: Scheme; toggle: () => void }>({ scheme: "dark", toggle: () => {} });
export const useScheme = () => useContext(SchemeContext);

export function ClientProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [scheme, setScheme] = useState<Scheme>("dark");
  // Server renders dark; the saved choice applies right after hydration.
  useEffect(() => {
    if (localStorage.getItem("cutroom.scheme") === "light") setScheme("light"); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);
  const toggle = () =>
    setScheme((s) => {
      const next = s === "dark" ? "light" : "dark";
      localStorage.setItem("cutroom.scheme", next);
      return next;
    });
  return (
    <SchemeContext value={{ scheme, toggle }}>
      <Provider elementType="html" locale="en-US" colorScheme={scheme} background="base" router={{ navigate: router.push }}>
        {children}
      </Provider>
    </SchemeContext>
  );
}
