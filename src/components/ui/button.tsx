import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087F78]/40 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-[#087F78] text-white shadow-sm hover:bg-[#0a6f69] active:scale-[0.99]",
        secondary:
          "bg-[#DDF3EE] text-[#102A36] hover:bg-[#cfeae3]",
        outline:
          "border border-[#E5EAE9] bg-white text-[#142D36] hover:border-[#087F78]/40 hover:bg-[#FAFBFA]",
        ghost: "text-[#142D36] hover:bg-[#F3F6F5]",
        dark: "bg-[#102A36] text-white hover:bg-[#1a3a48]",
        danger: "bg-[#B91C1C] text-white hover:bg-[#991B1B]",
        link: "text-[#087F78] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5 py-2",
        sm: "h-9 rounded-md px-3 text-xs",
        lg: "h-12 rounded-xl px-7 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
