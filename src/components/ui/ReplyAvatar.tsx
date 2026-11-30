import { RotateCcw, X } from "lucide-react";
import { useEffect, useRef } from "react";
import AvatarViewer from "./AvatarViewer";
import type { SpellState } from "./AvatarViewer";
import { spellOnAvatar } from "@/lib/avatar";
import { useI18n, type SignLang } from "@/lib/i18n";

export type AvatarReply = { text: string; sign: string; signLang: SignLang; id: number };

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
  const boxRef = useRef<HTMLDivElement>(null);
  // يطلع قدام المستخدم على طول، حتى لو الصندوق تحت الشاشة
  useEffect(() => {
    boxRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);
  // الأفاتار يحتاج لحظة ينحمل أول مرة: نعيد طلب الإشارة لين يبدأ فعلاً (أقصى حد 20 ثانية)
  useEffect(() => {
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

  return (
    <div
      ref={boxRef}
      className="relative mt-3 overflow-hidden rounded-2xl surface-inset animate-in fade-in slide-in-from-bottom-2 duration-300"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(70% 60% at 50% 18%, oklch(0.5 0.2 295 / 0.45), transparent 70%)",
        }}
      />
      <div className="absolute start-3 top-3 z-10 rounded-full border border-white/10 bg-black/30 px-2.5 py-1 text-[11px] font-semibold backdrop-blur">
        {t("reply.mode")}
      </div>
      <div className="relative h-72 w-full sm:h-80">
        <AvatarViewer closeUp={false} />
      </div>
      <div
        dir="auto"
        aria-live="polite"
        className="absolute inset-x-12 bottom-3 z-10 mx-auto w-fit max-w-[80%] rounded-2xl rounded-es-md bg-white/95 px-4 py-2 text-center text-[15px] font-bold text-[oklch(0.25_0.08_290)] shadow-glow"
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
