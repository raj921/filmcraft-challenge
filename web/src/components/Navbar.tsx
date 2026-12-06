"use client";

import { usePathname, useRouter } from "next/navigation";
import { ActionButton } from "@react-spectrum/s2/ActionButton";
import { ToggleButtonGroup, ToggleButton } from "@react-spectrum/s2/ToggleButtonGroup";
import { Text } from "@react-spectrum/s2/Text";
import Contrast from "@react-spectrum/s2/icons/Contrast";
import MagicWand from "@react-spectrum/s2/icons/MagicWand";
import Cut from "@react-spectrum/s2/icons/Cut";
import ViewGrid from "@react-spectrum/s2/icons/ViewGrid";
import { style } from "@react-spectrum/s2/style" with { type: "macro" };
import { useScheme } from "@/app/provider";

const LINKS = [
  { href: "/create", label: "Create", Icon: MagicWand },
  { href: "/edit", label: "Edit", Icon: Cut },
  { href: "/library", label: "Library", Icon: ViewGrid },
] as const;

export function Navbar() {
  const path = usePathname();
  const router = useRouter();
  const { scheme, toggle } = useScheme();
  const current = LINKS.find((l) => path.startsWith(l.href))?.href ?? (path.startsWith("/app") ? "" : "/create");
  if (path === "/") return null; // the landing page carries its own FramePilot navigation

  return (
    <header
      className={style({
        display: "flex",
        alignItems: "center",
        gap: 24,
        paddingX: 24,
        height: 64,
        borderBottomWidth: 1,
        borderStyle: "solid",
        borderColor: "gray-200",
        backgroundColor: "layer-1",
      })}
    >
      <span className={style({ font: "title", color: "title" })}>FramePilot</span>
      <nav aria-label="Main">
        <ToggleButtonGroup
          aria-label="Main"
          isQuiet
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[current]}
          onSelectionChange={(keys) => {
            const next = [...keys][0];
            if (typeof next === "string") router.push(next);
          }}
        >
          {LINKS.map(({ href, label, Icon }) => (
            <ToggleButton key={href} id={href}>
              <Icon />
              <Text>{label}</Text>
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </nav>
      <ActionButton
        isQuiet
        aria-label={scheme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        onPress={toggle}
        styles={style({ marginStart: "auto" })}
      >
        <Contrast />
      </ActionButton>
    </header>
  );
}
