import * as React from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { CheckIcon, CircleAlertIcon, LoaderCircleIcon } from "lucide-react"

const buttonVariants = cva(
  "transition-all group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
           link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type ButtonState = "idle" | "loading" | "success" | "error"

type ButtonStateProps = {
  /** Force a state manually. Leave it out and the button handles async onClick by itself. */
  state?: ButtonState
  loadingText?: React.ReactNode
  successText?: React.ReactNode
  errorText?: React.ReactNode
  /** Show the ✓ icon on success. Default true */
  successIcon?: boolean
  /** Show the alert icon on error. Default true */
  errorIcon?: boolean
  /** How long the success/error state stays visible (ms). Default 1200 */
  resetDelay?: number
  /** Runs after the success/error flash is over */
  onSettled?: (result: "success" | "error") => void
}

function Button({
  className,
  variant = "default",
  size = "default",
  state: stateProp,
  loadingText,
  successText,
  errorText,
  successIcon = true,
  errorIcon = true,
  resetDelay = 1200,
  onSettled,
  onClick,
  children,
  ref: externalRef,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants> & ButtonStateProps) {
  const [autoState, setAutoState] = React.useState<ButtonState>("idle")
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const mounted = React.useRef(true)

  React.useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(timer.current)
    }
  }, [])

  const state = stateProp ?? autoState
  const isLoading = state === "loading"
  const isIconSize = typeof size === "string" && size.startsWith("icon")

  // --- smooth width transition between states ---
  const innerRef = React.useRef<HTMLButtonElement | null>(null)
  const lastWidth = React.useRef<number | null>(null)

  const setRefs = React.useCallback(
    (node: HTMLButtonElement | null) => {
      innerRef.current = node
      if (typeof externalRef === "function") externalRef(node)
      else if (externalRef)
        (externalRef as React.MutableRefObject<HTMLButtonElement | null>).current = node
    },
    [externalRef]
  )

  React.useLayoutEffect(() => {
    const el = innerRef.current
    if (!el) return
    // if an animation is still running, start from the width we see right now
    const prev = el.style.width ? el.getBoundingClientRect().width : lastWidth.current
    el.style.transition = "none"
    el.style.width = ""
    const next = el.getBoundingClientRect().width
    lastWidth.current = next

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (prev == null || reduce || Math.abs(prev - next) < 1) return

    el.style.overflow = "hidden"
    el.style.width = `${prev}px`
    void el.offsetWidth // force reflow so the transition starts from prev
    el.style.transition = "width 200ms ease"
    el.style.width = `${next}px`

    const done = setTimeout(() => {
      el.style.width = ""
      el.style.transition = ""
      el.style.overflow = ""
    }, 220)
    return () => clearTimeout(done)
  }, [state])

  const settle = (result: "success" | "error") => {
    if (!mounted.current) return
    setAutoState(result)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      if (!mounted.current) return
      setAutoState("idle")
      onSettled?.(result)
    }, resetDelay)
  }

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    // ignore clicks (and form submits) while loading
    if (isLoading) {
      e.preventDefault()
      return
    }
    const result = onClick?.(e as never) as unknown as Promise<unknown> | undefined
    // only async handlers trigger the automatic states
    if (result && typeof result.then === "function") {
      setAutoState("loading")
      try {
        await result
        settle("success")
      } catch {
        settle("error")
      }
    }
  }

   const statusIcon =
    state === "loading" ? (
      <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />
    ) : state === "success" && successIcon ? (
      <CheckIcon data-icon="inline-start" />
    ) : state === "error" && errorIcon ? (
      <CircleAlertIcon data-icon="inline-start" />
    ) : null

  const label =
    state === "loading"
      ? (loadingText ?? children)
      : state === "success"
        ? (successText ?? children)
        : state === "error"
          ? (errorText ?? children)
          : children

  return (
    <ButtonPrimitive
      data-slot="button"
      data-state={state}
      aria-busy={isLoading || undefined}
      aria-disabled={isLoading || undefined}
      className={cn(
        buttonVariants({ variant, size, className }),
        isLoading && "cursor-progress"
      )}
       onClick={handleClick}
      ref={setRefs}
      {...props}
    >
         <span
        key={state}
        className={cn(
          "inline-flex items-center justify-center gap-[inherit]",
          state !== "idle" && "animate-in fade-in-0 duration-200"
        )}
      >
        {statusIcon && isIconSize ? (
          statusIcon
        ) : (
          <>
            {statusIcon}
            {label}
          </>
        )}
      </span>
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }