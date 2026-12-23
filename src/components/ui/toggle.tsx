import * as React from "react"
import * as TogglePrimitive from "@radix-ui/react-toggle"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// The app-wide look for every toggle: outlined button, chosen one outlined and tinted in red.
const toggleVariants = cva(
  "inline-flex items-center justify-center gap-[7px] whitespace-nowrap rounded-[10px] border border-border bg-card font-bold text-[var(--ink2)] transition-colors hover:border-[var(--ink3)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-primary data-[state=on]:shadow-[inset_0_0_0_0.5px_var(--red)] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: { default: "", outline: "" },
      size: {
        default: "h-9 px-3.5 text-[13px]",
        sm: "h-8 px-3 text-[12.5px]",
        lg: "h-11 px-4 text-sm",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

const Toggle = React.forwardRef<
  React.ElementRef<typeof TogglePrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TogglePrimitive.Root> &
    VariantProps<typeof toggleVariants>
>(({ className, variant, size, ...props }, ref) => (
  <TogglePrimitive.Root
    ref={ref}
    className={cn(toggleVariants({ variant, size, className }))}
    {...props}
  />
))

Toggle.displayName = TogglePrimitive.Root.displayName

export { Toggle, toggleVariants }
