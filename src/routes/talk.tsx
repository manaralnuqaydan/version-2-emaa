import { createFileRoute } from "@tanstack/react-router";
import { ScreenStage } from "@/components/ScreenStage";
import { CameraScreen } from "@/components/screens/CameraScreen";

// إشارة ↔ إشارة: الكاميرا في جهة، والأفاتار يرد بالإشارة والنص في الجهة الثانية
export const Route = createFileRoute("/talk")({
  component: () => (
    <ScreenStage label="06 · Sign ↔ Sign" caption="محادثة بالإشارة مع الأفاتار">
      <CameraScreen conversation />
    </ScreenStage>
  ),
});
