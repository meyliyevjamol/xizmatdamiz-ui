"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Database, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { removeDemoVendors, seedDemoVendors } from "@/app/actions/vendors";
import { Button } from "@/components/ui/button";

export function DemoButtons({ demoCount }: { demoCount: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-line px-4 py-3.5 lg:flex-row lg:items-center">
      <p className="min-w-0 flex-1 text-[13px] leading-snug text-muted">
        Namuna xizmatlar: <span className="font-semibold text-ink tnum">{demoCount}</span> ta. Haqiqiy xizmatlar ko‘paygach o‘chirib tashlang.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await seedDemoVendors();
              toast.success(`${r.created} ta namuna qo‘shildi`);
              router.refresh();
            })
          }
        >
          {pending ? <Loader2 className="animate-spin" /> : <Database />} Namunalarni yuklash
        </Button>
        {demoCount > 0 && (
          <Button
            size="sm"
            variant="danger"
            disabled={pending}
            onClick={() =>
              confirm("Barcha namuna xizmatlar o‘chirilsinmi?") &&
              start(async () => {
                const r = await removeDemoVendors();
                toast.success(`${r.deleted} ta o‘chirildi`);
                router.refresh();
              })
            }
          >
            <Trash2 /> Namunalarni o‘chirish
          </Button>
        )}
      </div>
    </div>
  );
}
