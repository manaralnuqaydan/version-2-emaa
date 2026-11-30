import { RotateCcw, X } from "lucide-react";
import { useEffect } from "react";
import AvatarViewer from "./AvatarViewer";
import type { SpellState } from "./AvatarViewer";
import { spellOnAvatar } from "@/lib/avatar";
import { useI18n, type SignLang } from "@/lib/i18n";

export type AvatarReply = { text: string; sign: string; signLang: SignLang; id: number };

// الأفاتار يحتاج لحظة ينحمل أول مرة: نعيد طلب الإشارة لين يبدأ فعلاً (أقصى حد 20 ثانية)
export function useSignReply(reply: AvatarReply | null) {
  useEffect(() => {
    if (!reply) return;
    let started = false;
    const onState = (e: Event) => {
      if ((e as CustomEvent<SpellState>).detail.status !== "idle") started = true;
    };
    window.addEventListener("spellState", onState);
    spellOnAvatar(reply.sign, reply.signLang);
    let tries = 0;
    const timer = setInterval(() => {
      if (started || ++tries > 40) return clearInterval(timer);
      spellOnAvatar(reply.sign, reply.signLang);
    }, 500);
    return () => {
      clearInterval(timer);
      window.removeEventListener("spellState", onState);
    };
  }, [reply]);
}

// صندوق صغير تحت ترجمة الكاميرا: الأفاتار يرد بالإشارة، وفوقه فقاعة فيها الرد.
// يطلع وقت الرد بس، عشان صفحة الكاميرا تبقى بسيطة.
export default function ReplyAvatar({
  reply,
  onClose,
}: {
  reply: AvatarReply;
  onClose: () => void;
}) {
  const { t } = useI18n();
  useSignReply(reply);

  return (
    // فوق الكاميرا نفسها (في الزاوية)، عشان الرد يطلع قدام المستخدم وهو يأشّر بدون ما ينزل للأسفل
    <div className="absolute start-3 top-3 bottom-16 z-20 flex w-[58%] max-w-[340px] sm:w-[44%] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[oklch(0.14_0.04_290/0.92)] shadow-glow animate-in fade-in zoom-in-95 duration-300">
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(70% 60% at 50% 18%, oklch(0.5 0.2 295 / 0.45), transparent 70%)",
        }}
      />
      <div className="absolute start-2 top-2 z-10 hidden rounded-full sm:block border border-white/10 bg-black/40 px-2 py-0.5 text-[10px] font-semibold backdrop-blur">
        {t("reply.mode")}
      </div>
      <div className="relative min-h-0 w-full flex-1">
        <AvatarViewer closeUp={false} />
      </div>
      <div
        dir="auto"
        aria-live="polite"
        className="absolute inset-x-2 bottom-2 z-10 mx-auto w-fit max-w-[95%] rounded-2xl rounded-es-md bg-white/95 px-3 py-1.5 text-center text-[11px] leading-snug sm:text-[14px] font-bold text-[oklch(0.25_0.08_290)] shadow-glow"
      >
        {reply.text}
      </div>
      <div className="absolute end-2 top-2 z-20 flex flex-col gap-1.5">
        <button
          onClick={onClose}
          aria-label="close"
          className="grid h-7 w-7 place-items-center rounded-full bg-black/40 text-white/80 hover:bg-black/60"
        >
          <X className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => spellOnAvatar(reply.sign, reply.signLang)}
          aria-label="replay"
          className="grid h-7 w-7 place-items-center rounded-full bg-black/40 text-white/80 hover:bg-black/60"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
