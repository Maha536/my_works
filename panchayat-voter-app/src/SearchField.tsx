import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import { useCallback, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from "react-native";
import { t, type Lang } from "./i18n";
import { surfaceCard, theme } from "./theme";

function FilterIcon({ active }: { active: boolean }) {
  const color = active ? theme.accent : theme.textMuted;
  return (
    <View style={styles.filterIcon}>
      <View style={[styles.filterBar, { width: 14, backgroundColor: color }]} />
      <View style={[styles.filterBar, { width: 10, backgroundColor: color }]} />
      <View style={[styles.filterBar, { width: 6, backgroundColor: color }]} />
    </View>
  );
}

export function ListFilterButton({
  lang,
  active,
  onPress,
  style,
}: {
  lang: Lang;
  active: boolean;
  onPress: () => void;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      accessibilityLabel={t(lang, "filtersTitle")}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.iconButton, active && styles.iconOn, style]}
    >
      <FilterIcon active={active} />
    </Pressable>
  );
}

type Props = {
  lang: Lang;
  value: string;
  onChange: (text: string) => void;
  onExportPdf?: () => void;
  filtersActive?: boolean;
  onOpenFilters?: () => void;
};

export function SearchField({ lang, value, onChange, onExportPdf, filtersActive, onOpenFilters }: Props) {
  const [listening, setListening] = useState(false);

  useSpeechRecognitionEvent("start", () => setListening(true));
  useSpeechRecognitionEvent("end", () => setListening(false));
  useSpeechRecognitionEvent("result", (event) => {
    const text = event.results[0]?.transcript?.trim();
    if (text) onChange(text);
  });
  useSpeechRecognitionEvent("error", () => setListening(false));

  const toggleVoice = useCallback(async () => {
    if (listening) {
      ExpoSpeechRecognitionModule.stop();
      return;
    }
    if (Platform.OS === "web") return;
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) return;
    ExpoSpeechRecognitionModule.start({
      lang: lang === "te" ? "te-IN" : "en-IN",
      interimResults: true,
      continuous: false,
    });
  }, [lang, listening]);

  return (
    <View style={styles.row}>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={t(lang, "searchPlaceholder")}
        placeholderTextColor={theme.textMuted}
        style={styles.input}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        underlineColorAndroid="transparent"
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityLabel={t(lang, "clearSearch")}
          onPress={() => onChange("")}
          style={styles.iconButton}
        >
          <Text style={styles.clearText}>×</Text>
        </Pressable>
      ) : null}
      {onOpenFilters ? (
        <ListFilterButton lang={lang} active={Boolean(filtersActive)} onPress={onOpenFilters} />
      ) : null}
      {Platform.OS !== "web" ? (
        <Pressable
          accessibilityLabel={t(lang, "voiceSearch")}
          onPress={() => toggleVoice().catch(() => undefined)}
          style={[styles.iconButton, listening && styles.iconOn]}
        >
          <Text style={styles.micText}>{listening ? "■" : "🎤"}</Text>
        </Pressable>
      ) : null}
      {onExportPdf ? (
        <Pressable
          accessibilityLabel={t(lang, "exportPdf")}
          onPress={onExportPdf}
          style={styles.iconButton}
        >
          <Text style={styles.printText}>🖨</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 4,
    paddingRight: 4,
    borderRadius: theme.radius,
    ...surfaceCard,
  },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: theme.text,
    backgroundColor: "transparent",
  },
  iconButton: {
    minWidth: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  iconOn: { backgroundColor: theme.accentSoft },
  clearText: { fontSize: 22, color: theme.textMuted, lineHeight: 24 },
  micText: { fontSize: 16 },
  printText: { fontSize: 17 },
  filterIcon: { alignItems: "center", gap: 2 },
  filterBar: { height: 2, borderRadius: 1 },
});
