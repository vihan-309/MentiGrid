"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CheckCircle2, Info, AlertTriangle, XCircle, Loader2 } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500 shrink-0" />
        ),
        info: (
          <Info className="h-4.5 w-4.5 text-blue-500 shrink-0" />
        ),
        warning: (
          <AlertTriangle className="h-4.5 w-4.5 text-amber-500 shrink-0" />
        ),
        error: (
          <XCircle className="h-4.5 w-4.5 text-red-500 shrink-0" />
        ),
        loading: (
          <Loader2 className="h-4.5 w-4.5 text-blue-500 animate-spin shrink-0" />
        ),
      }}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-white/95 dark:group-[.toaster]:bg-slate-900/95 group-[.toaster]:backdrop-blur-2xl group-[.toaster]:text-slate-900 dark:group-[.toaster]:text-white group-[.toaster]:border group-[.toaster]:border-slate-200/90 dark:group-[.toaster]:border-slate-800/90 group-[.toaster]:shadow-[0_12px_36px_rgba(0,0,0,0.12)] dark:group-[.toaster]:shadow-[0_12px_36px_rgba(0,0,0,0.6)] group-[.toaster]:rounded-full group-[.toaster]:px-5 group-[.toaster]:py-3 group-[.toaster]:font-extrabold group-[.toaster]:text-xs group-[.toaster]:tracking-tight group-[.toaster]:flex group-[.toaster]:items-center group-[.toaster]:gap-2.5",
          description: "group-[.toast]:text-slate-500 text-xs font-normal",
          actionButton:
            "group-[.toast]:bg-blue-600 group-[.toast]:text-white font-bold group-[.toast]:rounded-full px-3.5 py-1.5 text-xs shadow-xs",
          cancelButton:
            "group-[.toast]:bg-slate-100 dark:group-[.toast]:bg-slate-800 group-[.toast]:text-slate-500 font-semibold group-[.toast]:rounded-full px-3.5 py-1.5 text-xs",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
