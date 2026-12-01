"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

/** Shows a one-off toast for redirects such as `?deleted=1`. */
export function FlashToast({ message }: { message: string | null }) {
  const shown = useRef(false);
  useEffect(() => {
    if (message && !shown.current) {
      shown.current = true;
      toast.success(message);
    }
  }, [message]);
  return null;
}
