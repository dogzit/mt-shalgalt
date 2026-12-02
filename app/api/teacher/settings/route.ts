import { changePin } from "@/lib/server/auth";
import { setSetting } from "@/lib/server/repo";
import { fail, handle, ok, readJson, teacherOnly } from "@/lib/server/http";

/** School logo and teacher PIN. */
export const POST = handle(async (req: Request) => {
  const denied = await teacherOnly();
  if (denied) return denied;
  const body = await readJson<{ logo?: string | null; pin?: string }>(req, 1_500_000);
  if (!body) return fail("Зураг хэт том байна (1MB хүртэл).", 413);

  if (body.logo !== undefined) {
    if (body.logo !== null && !(typeof body.logo === "string" && body.logo.startsWith("data:image/") && body.logo.length < 1_400_000)) {
      return fail("Зөвхөн 1MB хүртэлх зураг оруулна уу.");
    }
    await setSetting("logo", body.logo);
  }
  if (body.pin !== undefined) {
    const pin = String(body.pin).trim();
    if (pin.length < 4 || pin.length > 64) return fail("Нууц үг 4–64 тэмдэгттэй байна.");
    await changePin(pin);
  }
  return ok({ saved: true });
});
