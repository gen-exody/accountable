import { CircleCheckIcon, OctagonAlertIcon } from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/** The short messages after a save: Midnight, or Raspberry when something went wrong. */
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="light"
      position="bottom-right"
      icons={{
        success: <CircleCheckIcon className="size-4 text-green" />,
        error: <OctagonAlertIcon className="size-4" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-(--width) items-center gap-2.5 rounded-lg bg-ink px-4 py-3 font-sans text-sm font-medium text-white shadow-xl shadow-ink/25",
          error: "bg-alert!",
          content: "flex-1",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
