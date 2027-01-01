import { CircleCheckIcon, OctagonAlertIcon } from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/** The short messages after a save, in Raspberry when something went wrong. */
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-right"
      icons={{
        success: <CircleCheckIcon className="size-4 text-message-tick" />,
        error: <OctagonAlertIcon className="size-4" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-(--width) items-center gap-2.5 rounded-lg bg-inverse px-4 py-3 font-sans text-sm font-medium text-on-inverse shadow-xl shadow-shadow/25",
          error: "bg-alert! text-white!",
          content: "flex-1",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
