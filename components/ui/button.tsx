import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
const styles = cva("btn", {
  variants: {
    variant: { primary: "primary", outline: "outline", ghost: "ghost" },
  },
  defaultVariants: { variant: "primary" },
});
export function Button({
  asChild,
  variant,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  asChild?: boolean;
  variant?: "primary" | "outline" | "ghost";
}) {
  const Tag = asChild ? Slot : "button";
  return <Tag className={styles({ variant, className })} {...props} />;
}
