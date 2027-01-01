import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const cardVariants = cva("rounded-xl border border-border bg-card transition-shadow duration-250 ease-out-quint", {
  variants: {
    /** Inner spacing: none (rows and tables fill the card), md for panels, lg for forms. */
    padding: { none: "", sm: "p-3", md: "p-4 sm:p-5", lg: "p-4 sm:p-6" },
    /** A soft lift for panels that stand on their own; lists and tables stay flat. */
    raised: { true: "shadow-card hover:shadow-lg hover:-translate-y-0.5", false: "" },
    /** Rows separated by a thin line. */
    divided: { true: "divide-y divide-border", false: "" },
    /** Clip children to the rounded corners (tables, lists). */
    clip: { true: "overflow-hidden", false: "" },
  },
  defaultVariants: { padding: "none", raised: false, divided: false, clip: false },
});

/**
 * The one card: a bordered panel on the card colour. Every panel, table frame and list frame in the app is a
 * Card, so radius, border and shadow change in one place. Use `render` to make it a `section`, `li` and so on.
 */
function Card({
  as: Tag = "div",
  padding,
  raised,
  divided,
  clip,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "ref"> &
  VariantProps<typeof cardVariants> & { as?: "div" | "section" | "article" | "ul" | "ol" | "li" | "form" | "header" | "aside" | "figure" }) {
  const Component = Tag as React.ElementType;
  return <Component data-slot="card" className={cn(cardVariants({ padding, raised, divided, clip }), className)} {...props} />;
}

export { Card, cardVariants };

/**
 * A titled panel for settings and forms: a small heading, an optional line of help under it, then the content.
 * `id` names the heading, so the section has an accessible name.
 */
function SettingsCard({
  id,
  title,
  description,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"section">, "title"> & { id: string; title: React.ReactNode; description?: React.ReactNode }) {
  return (
    <Card as="section" raised padding="md" className={cn("space-y-4", className)} aria-labelledby={`${id}-title`} id={id} {...props}>
      <div>
        <h2 id={`${id}-title`} className="text-sm font-semibold">
          {title}
        </h2>
        {description ? <div className="mt-0.5 text-xs text-muted-foreground">{description}</div> : null}
      </div>
      {children}
    </Card>
  );
}

export { SettingsCard };
