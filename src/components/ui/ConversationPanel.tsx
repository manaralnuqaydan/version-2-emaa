import { RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import AvatarViewer from "./AvatarViewer";
import SpellCaption from "./SpellCaption";
import { useSignReply, type AvatarReply } from "./ReplyAvatar";
import { spellOnAvatar } from "@/lib/avatar";
import { useI18n } from "@/lib/i18n";

export type Turn = { said: string; reply: AvatarReply };

// صفحة «إشارة ↔ إشارة»: الأفاتار الكبير يرد بالإشارة، وفوقه فقاعة الرد، وتحته المحادثة كاملة
export default function ConversationPanel({ turns }: { turns: Turn[] }) {
  const { t } = useI18n();
  const last = turns[turns.length - 1]?.reply ?? null;
  useSignReply(last);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [turns.length]);

  return (
    <div className="relative flex min-h-[520px] flex-col overflow-hidden rounded-[28px] surface lg:min-h-0 lg:flex-1">
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(70% 60% at 50% 18%, oklch(0.5 0.2 295 / 0.5), transparent 70%), linear-gradient(180deg, oklch(0.2 0.06 290 / 0.3), oklch(0.1 0.03 288 / 0.6))",
        }}
      />
      {/* الأفاتار */}
      <div className="relative h-[340px] w-full shrink-0 sm:h-[400px] lg:h-auto lg:min-h-0 lg:flex-[1.4]">
        <AvatarViewer />
        {last && (
          <div
            key={last.id}
            dir="auto"
            aria-live="polite"
            className="absolute inset-x-4 top-[48%] z-10 mx-auto w-fit max-w-[90%] animate-in fade-in zoom-in-95 rounded-2xl rounded-es-md bg-white/95 px-4 py-2.5 text-center text-[15px] font-bold text-[oklch(0.25_0.08_290)] shadow-glow duration-300"
          >
            {last.text}
          </div>
        )}
        <SpellCaption dark />
      </div>

      {/* المحادثة: إشارتك (نص) ← رد الأفاتار (إشارة + نص) */}
      <div
        ref={listRef}
        className="relative flex max-h-[240px] min-h-[120px] flex-col gap-2 overflow-y-auto border-t border-white/[0.06] p-3 sm:p-4 lg:max-h-none lg:flex-1"
      >
        {turns.length === 0 && (
          <div className="m-auto max-w-xs text-center text-[13px] leading-relaxed text-white/50">
            {t("talk.empty")}
          </div>
        )}
        {turns.map((turn) => (
          <div key={turn.reply.id} className="flex flex-col gap-1.5">
            <div
              dir="auto"
              className="max-w-[85%] self-end rounded-2xl rounded-se-md grad-purple px-3.5 py-2 text-[15px] font-semibold shadow-soft"
            >
              {turn.said}
            </div>
            <div className="flex max-w-[90%] items-center gap-2 self-start rounded-2xl rounded-ss-md border border-white/10 bg-white/[0.08] px-3.5 py-2">
              <span dir="auto" className="text-[15px] font-semibold">
                {turn.reply.text}
              </span>
              <button
                onClick={() => spellOnAvatar(turn.reply.sign, turn.reply.signLang)}
                aria-label={t("t2s.replay")}
                title={t("t2s.replay")}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
