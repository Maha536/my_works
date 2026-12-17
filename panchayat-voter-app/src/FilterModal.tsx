import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { t, type Lang } from "./i18n";
import { DEFAULT_LIST_FILTERS, type ListFilters } from "./listFilters";
import { surfaceInput, theme } from "./theme";

type Props = {
  lang: Lang;
  visible: boolean;
  filters: ListFilters;
  wards: number[];
  lockWard?: number;
  onClose: () => void;
  onApply: (next: ListFilters) => void;
};

function Chip({
  label,
  on,
  onPress,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, on && styles.chipOn]}>
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

export function FilterModal({ lang, visible, filters, wards, lockWard, onClose, onApply }: Props) {
  function living(next: ListFilters["living"]) {
    onApply({ ...filters, living: next });
  }
  function gender(next: ListFilters["gender"]) {
    onApply({ ...filters, gender: next });
  }
  function ward(next: number | null) {
    onApply({ ...filters, ward: next });
  }
  const wardHighlight =
    filters.ward ?? (lockWard != null && filters.ward == null ? lockWard : null);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable onPress={(e) => e.stopPropagation()}>
          <View style={styles.card}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.title}>{t(lang, "filtersTitle")}</Text>
              <Text style={styles.section}>{t(lang, "filterLiving")}</Text>
              <View style={styles.chipRow}>
                <Chip label={t(lang, "filterLivingAlive")} on={filters.living === "alive"} onPress={() => living("alive")} />
                <Chip label={t(lang, "filterLivingDeceased")} on={filters.living === "deceased"} onPress={() => living("deceased")} />
                <Chip label={t(lang, "filterLivingAll")} on={filters.living === "all"} onPress={() => living("all")} />
              </View>
              <Text style={styles.section}>{t(lang, "gender")}</Text>
              <View style={styles.chipRow}>
                <Chip label={t(lang, "filterGenderAll")} on={filters.gender === "all"} onPress={() => gender("all")} />
                <Chip label={t(lang, "male")} on={filters.gender === "male"} onPress={() => gender("male")} />
                <Chip label={t(lang, "female")} on={filters.gender === "female"} onPress={() => gender("female")} />
              </View>
              <Text style={styles.section}>{t(lang, "ward")}</Text>
              {lockWard != null ? (
                <Text style={styles.wardHint}>
                  {t(lang, "wardSearchHint")} ({t(lang, "ward")} {lockWard})
                </Text>
              ) : null}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.wardChipRow}
                nestedScrollEnabled
              >
                <Chip
                  label={t(lang, "filterWardAll")}
                  on={filters.ward == null}
                  onPress={() => ward(null)}
                />
                {wards.map((w) => (
                  <Chip
                    key={w}
                    label={`${t(lang, "ward")} ${w}`}
                    on={wardHighlight === w}
                    onPress={() => ward(w)}
                  />
                ))}
              </ScrollView>
              <View style={styles.actions}>
                <Pressable
                  style={styles.reset}
                  onPress={() =>
                    onApply({ ...DEFAULT_LIST_FILTERS, ward: lockWard != null ? lockWard : null })
                  }
                >
                  <Text style={styles.resetText}>{t(lang, "resetFilters")}</Text>
                </Pressable>
                <Pressable style={styles.done} onPress={onClose}>
                  <Text style={styles.doneText}>{t(lang, "done")}</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    padding: 16,
    maxHeight: "85%",
    backgroundColor: theme.surface,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.borderStrong,
  },
  title: { fontSize: 18, fontWeight: "700", color: theme.text, marginBottom: 12 },
  section: { fontSize: 13, fontWeight: "700", color: theme.textMuted, marginTop: 8, marginBottom: 6 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingBottom: 4 },
  wardChipRow: { flexDirection: "row", gap: 8, paddingBottom: 4, paddingVertical: 4 },
  wardHint: { fontSize: 12, color: theme.textMuted, marginBottom: 6 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: theme.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.border,
  },
  chipOn: { backgroundColor: theme.accentSoft, borderColor: theme.accent },
  chipText: { fontSize: 13, color: theme.text },
  chipTextOn: { color: theme.accent, fontWeight: "700" },
  actions: { flexDirection: "row", gap: 10, marginTop: 16 },
  reset: { flex: 1, paddingVertical: 11, alignItems: "center", ...surfaceInput },
  resetText: { fontWeight: "600", color: theme.text },
  done: { flex: 1, paddingVertical: 11, alignItems: "center", borderRadius: 10, backgroundColor: theme.accent },
  doneText: { fontWeight: "700", color: "#FFFFFF" },
});
