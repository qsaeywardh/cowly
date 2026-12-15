import React from "react";
import { Pressable, Switch, Text, TextInput, View } from "react-native";
import { useTheme, fonts } from "../theme";
import { GlassCard } from "./ui";

/** Shared Arabic form primitives in the COWLY glass identity. */
export function Field({ label, value, onChangeText, placeholder, keyboardType, multiline }: {
  label: string; value: string; onChangeText: (v: string) => void;
  placeholder?: string; keyboardType?: "default" | "decimal-pad" | "numeric";
  multiline?: boolean;
}) {
  const { theme } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: theme.muted, fontFamily: fonts.arabic, fontSize: 13 }}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder}
        placeholderTextColor={theme.muted} keyboardType={keyboardType ?? "default"}
        multiline={multiline}
        style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 14,
          padding: 13, color: theme.text, fontFamily: fonts.arabic,
          backgroundColor: theme.surface, minHeight: multiline ? 72 : undefined }} />
    </View>
  );
}
export function Choice<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
}) {
  const { theme } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: theme.muted, fontFamily: fonts.arabic, fontSize: 13 }}>{label}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {options.map(([v, text]) => (
          <Pressable key={v} onPress={() => onChange(v)}
            style={{ borderWidth: 1, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14,
              borderColor: value === v ? theme.primary : theme.border,
              backgroundColor: value === v ? theme.primary : theme.surface }}>
            <Text style={{ fontFamily: fonts.arabicBold, fontSize: 13,
              color: value === v ? "#FFFFFF" : theme.text }}>{text}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
export function CowPicker({ cows, value, onChange, allowNone }: {
  cows: any[]; value: string; onChange: (id: string) => void; allowNone?: boolean;
}) {
  if (!cows.length)
    return <BodyText>لا توجد أبقار في مزرعتك بعد — أضف بقرة أولاً من تبويب «أبقاري».</BodyText>;
  const options: [string, string][] = [
    ...(allowNone ? [["", "كل القطيع"] as [string, string]] : []),
    ...cows.map((c): [string, string] => [c.id, c.name || `بقرة ${c.tag_number}`]),
  ];
  return <Choice label="البقرة" value={value} options={options} onChange={onChange} />;
}
export function SectionTitle({ children }: { children: string }) {
  const { theme } = useTheme();
  return <Text style={{ color: theme.text, fontFamily: fonts.arabicBold, fontSize: 18, marginTop: 8 }}>{children}</Text>;
}
export function BodyText({ children, danger }: { children: React.ReactNode; danger?: boolean }) {
  const { theme } = useTheme();
  return <Text style={{ color: danger ? theme.danger : theme.muted,
    fontFamily: fonts.arabic, lineHeight: 22 }}>{children}</Text>;
}
export function SuccessCard({ message }: { message: string }) {
  const { theme } = useTheme();
  if (!message) return null;
  return (
    <GlassCard>
      <Text style={{ color: theme.primary, fontFamily: fonts.arabicBold }}>{message}</Text>
    </GlassCard>
  );
}
export function ToggleRow({ label, value, onChange }: {
  label: string; value: boolean; onChange: (v: boolean) => void;
}) {
  const { theme } = useTheme();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
      <Text style={{ color: theme.text, fontFamily: fonts.arabic, flex: 1 }}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: theme.primary }} />
    </View>
  );
}
export const todayIso = () => new Date().toISOString().slice(0, 10);
export const num = (v: string): number => Number(v.replace(",", "."));
export const cowLabel = (cows: any[], id?: string | null): string => {
  const c = cows.find((x) => x.id === id);
  return c ? (c.name || `بقرة ${c.tag_number}`) : "—";
};
