import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg";
}

/**
 * Reads the *current* value of a CSS custom property from <html>.
 * This works regardless of Tailwind's dark-mode strategy, because
 * we pull the resolved value directly from the DOM at render time.
 */
function useCssVar(prop: string): string {
  const [val, setVal] = React.useState("");
  React.useLayoutEffect(() => {
    const update = () => {
      const v = getComputedStyle(document.documentElement)
        .getPropertyValue(prop)
        .trim();
      setVal(v ? `hsl(${v})` : "");
    };
    update();
    // Re-read whenever the class changes (light ↔ dark toggle)
    const obs = new MutationObserver(update);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, [prop]);
  return val;
}

export function Modal({ open, onOpenChange, title, children, size = "md" }: ModalProps) {
  const bg     = useCssVar("--card");
  const fg     = useCssVar("--card-foreground");
  const border = useCssVar("--border");
  const muted  = useCssVar("--muted-foreground");

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        {/* Backdrop */}
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" />

        {/* Panel — colors pulled directly from CSS vars, bypassing Tailwind dark: issues */}
        <Dialog.Content
          style={{
            backgroundColor: bg   || "#1e293b",
            color:            fg   || "#f8fafc",
            borderColor:      border || "#334155",
          }}
          className={cn(
            "fixed left-[50%] top-[50%] z-50 w-full translate-x-[-50%] translate-y-[-50%]",
            "rounded-2xl border shadow-2xl p-6 focus:outline-none",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
            size === "sm" && "max-w-sm",
            size === "md" && "max-w-lg",
            size === "lg" && "max-w-2xl",
          )}
        >
          {/* Header */}
          <div className="mb-4 pr-8">
            <Dialog.Title className="text-lg font-semibold" style={{ color: fg || "#f8fafc" }}>
              {title}
            </Dialog.Title>
          </div>

          {/* Close button */}
          <Dialog.Close
            style={{ color: muted || "#94a3b8" }}
            className="absolute right-4 top-4 rounded-lg p-1.5 transition-colors hover:opacity-80 focus:outline-none"
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </Dialog.Close>

          {/* Body */}
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}