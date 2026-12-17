import { SettingsTabs } from "@/components/settings/settings-tabs";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <h1 className="text-page-title">Settings</h1>
      <SettingsTabs />
      {children}
    </div>
  );
}
