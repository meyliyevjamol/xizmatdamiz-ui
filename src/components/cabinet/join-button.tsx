"use client";

import { useTransition } from "react";
import { Loader2, PartyPopper } from "lucide-react";
import { toast } from "sonner";
import { joinWedding } from "@/app/actions/family";
import { Button } from "@/components/ui/button";

export function JoinButton({ token }: { token: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="lg"
      className="w-full"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await joinWedding(token);
          if (r?.error) toast.error(r.error);
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <PartyPopper />} To‘yga qo‘shilish
    </Button>
  );
}
