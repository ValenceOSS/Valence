import { useEffect } from "react";
import { Toast } from "@base-ui/react/toast";
import type { ToastData, ToasterProps } from "@ValenceLabs/core/components/Toast/Toast.types";
import { ToastCard } from "@ValenceLabs/core/components/Toast/components/ToastCard/ToastCard";
import { forgetToasts } from "@ValenceLabs/core/components/Toast/forgetToasts";
import { toastManager } from "@ValenceLabs/core/components/Toast/toastManager";
import "@ValenceLabs/core/components/Toaster/toast.css";

const Toasts = ({
  position,
  label,
  contained,
}: {
  position: "bottom-right" | "top-center";
  label: string;
  contained: boolean;
}) => {
  const { toasts, close } = Toast.useToastManager<ToastData>();
  return (
    <Toast.Viewport
      className="v-toaster [--gap:10px] [--dir:-1] fixed z-80 w-[min(26rem,calc(100vw_-_2rem))] [outline:0] data-[position=bottom-right]:bottom-6 data-[position=bottom-right]:[inset-inline-end:24px] data-[position=top-center]:top-6 data-[position=top-center]:[inset-inline-start:50%] data-[position=top-center]:[translate:-50%_0] data-[position=top-center]:[--dir:1] has-[.v-toast[data-compact]]:w-[min(30rem,calc(100vw_-_2rem))] [@media(max-width:639px)]:data-[position=bottom-right]:bottom-4 [@media(max-width:639px)]:data-[position=bottom-right]:[inset-inline-end:16px] [@media(max-width:639px)]:data-[position=top-center]:top-4 data-contained:absolute"
      data-position={position}
      data-contained={contained || undefined}
      aria-label={label}
    >
      {toasts.map((toast) => (
        <ToastCard
          key={toast.id}
          toast={toast}
          swipe={position === "top-center" ? "up" : "right"}
          onAct={() => close(toast.id)}
        />
      ))}
    </Toast.Viewport>
  );
};
Toasts.displayName = "Toasts";

/** Where toasts arrive, mounted once near the root, or once more inside something that goes fullscreen, like the player, which then takes only the toasts sent to it. */
const Toaster = ({
  where = "page",
  position = "bottom-right",
  limit = 4,
  label = "Notifications",
  contained = false,
}: ToasterProps) => {
  useEffect(
    () => () => {
      forgetToasts(where);
    },
    [where],
  );

  return (
    <Toast.Provider toastManager={toastManager(where)} limit={limit}>
      {contained ? (
        <Toasts position={position} label={label} contained={contained} />
      ) : (
        <Toast.Portal>
          <Toasts position={position} label={label} contained={contained} />
        </Toast.Portal>
      )}
    </Toast.Provider>
  );
};
Toaster.displayName = "Toaster";

export { Toaster };
