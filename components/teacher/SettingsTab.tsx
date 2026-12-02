"use client";

import { useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { SchoolLogo } from "@/components/SchoolLogo";
import { useTeacherData } from "@/components/teacher/TeacherData";
import { Button, Field, PageHeader, Panel, fieldCls } from "@/components/teacher/ui";
import { shrinkImage } from "@/lib/image";

export function SettingsTab() {
  const { toast, setDefaultPin } = useApp();
  const { saveSettings } = useTeacherData();
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [busy, setBusy] = useState<"logo" | "pin" | null>(null);

  async function uploadLogo(file: File | undefined) {
    if (!file) return;
    setBusy("logo");
    try {
      const url = await shrinkImage(file, 400);
      if (url.length > 1_300_000) toast("Зураг хэт том байна.", "error");
      else if (await saveSettings({ logo: url })) toast("Сургуулийн лого шинэчлэгдлээ.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Зургийг уншиж чадсангүй.", "error");
    }
    setBusy(null);
  }

  async function savePin() {
    if (pin.trim().length < 4) return toast("Нууц үг дор хаяж 4 тэмдэгттэй байна.", "error");
    if (pin !== pin2) return toast("Хоёр удаа оруулсан нууц үг таарахгүй байна.", "error");
    setBusy("pin");
    if (await saveSettings({ pin: pin.trim() })) {
      setDefaultPin(false);
      setPin("");
      setPin2("");
      toast("Нууц үг солигдлоо. Дараагийн нэвтрэхэд шинэ нууц үгээ ашиглана.");
    }
    setBusy(null);
  }

  return (
    <>
      <PageHeader title="Тохиргоо" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
        <Panel title="Сургуулийн лого" description="Толгой хэсэг болон сурагчийн нүүр хуудсанд харагдана.">
          <div className="flex items-center gap-4">
            <div className="w-16 h-20 bg-paper p-2 rounded-xl border border-line flex items-center justify-center">
              <SchoolLogo className="w-full h-full" />
            </div>
            <div className="space-y-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-school-tint text-school font-semibold text-sm cursor-pointer hover:brightness-95">
                {busy === "logo" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                Зураг сонгох
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void uploadLogo(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              <button
                type="button"
                onClick={async () => {
                  if (await saveSettings({ logo: null })) toast("Үндсэн бамбай лого сэргээгдлээ.");
                }}
                className="block text-sm font-semibold text-ink-soft hover:text-ink"
              >
                Үндсэн бамбай лого руу буцаах
              </button>
            </div>
          </div>
        </Panel>

        <Panel title="Нууц үг солих" description="Багшийн самбарт нэвтрэх болон дүн устгахад шаардлагатай.">
          <div className="space-y-3">
            <Field label="Шинэ нууц үг">
              <input type="password" autoComplete="new-password" value={pin} onChange={(e) => setPin(e.target.value)} className={fieldCls} />
            </Field>
            <Field label="Дахин оруулах">
              <input type="password" autoComplete="new-password" value={pin2} onChange={(e) => setPin2(e.target.value)} onKeyDown={(e) => e.key === "Enter" && savePin()} className={fieldCls} />
            </Field>
            <Button variant="primary" className="w-full" onClick={savePin} disabled={busy === "pin"} icon={busy === "pin" ? <Loader2 className="w-4 h-4 animate-spin" /> : null}>
              Нууц үг хадгалах
            </Button>
          </div>
        </Panel>
      </div>
    </>
  );
}
