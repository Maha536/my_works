import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { t, type Lang } from "./i18n";
import type { Voter } from "./types";
import type { VoterNameCorrection } from "./corrections";
import { surfaceInput, surfacePanel, theme } from "./theme";

type Props = {
  lang: Lang;
  visible: boolean;
  voter: Voter;
  baseline: Voter;
  onClose: () => void;
  onSave: (patch: VoterNameCorrection) => void;
  onReset: () => void;
};

function EditForm({
  lang,
  voter,
  baseline,
  onClose,
  onSave,
  onReset,
}: Omit<Props, "visible">) {
  const [nameTe, setNameTe] = useState(voter.nameTe);
  const [nameEn, setNameEn] = useState(voter.nameEn);
  const [relationNameTe, setRelationNameTe] = useState(voter.relationNameTe);
  const [relationNameEn, setRelationNameEn] = useState(voter.relationNameEn);
  const [phone, setPhone] = useState(voter.phone ?? "");

  function save() {
    onSave({
      nameTe: nameTe.trim(),
      nameEn: nameEn.trim(),
      relationNameTe: relationNameTe.trim(),
      relationNameEn: relationNameEn.trim(),
      phone: phone.trim(),
    });
    onClose();
  }

  const hasCorrection =
    voter.nameTe !== baseline.nameTe ||
    voter.nameEn !== baseline.nameEn ||
    voter.relationNameTe !== baseline.relationNameTe ||
    voter.relationNameEn !== baseline.relationNameEn ||
    (voter.phone ?? "") !== (baseline.phone ?? "");

  return (
        <View style={styles.card}>
          <Text style={styles.title}>{t(lang, "editNames")}</Text>
          <Text style={styles.label}>{t(lang, "nameTe")}</Text>
          <TextInput
            value={nameTe}
            onChangeText={setNameTe}
            style={styles.input}
            multiline
            underlineColorAndroid="transparent"
          />
          <Text style={styles.label}>{t(lang, "nameEn")}</Text>
          <TextInput
            value={nameEn}
            onChangeText={setNameEn}
            style={styles.input}
            autoCapitalize="words"
            underlineColorAndroid="transparent"
          />
          <Text style={styles.label}>{t(lang, "relationNameTe")}</Text>
          <TextInput
            value={relationNameTe}
            onChangeText={setRelationNameTe}
            style={styles.input}
            multiline
            underlineColorAndroid="transparent"
          />
          <Text style={styles.label}>{t(lang, "relationNameEn")}</Text>
          <TextInput
            value={relationNameEn}
            onChangeText={setRelationNameEn}
            style={styles.input}
            autoCapitalize="words"
            underlineColorAndroid="transparent"
          />
          <Text style={styles.label}>{t(lang, "phone")}</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            style={styles.input}
            keyboardType="phone-pad"
            placeholder={t(lang, "phoneHint")}
            placeholderTextColor={theme.textMuted}
            underlineColorAndroid="transparent"
          />
          {hasCorrection ? (
            <Pressable style={styles.reset} onPress={onReset}>
              <Text style={styles.resetText}>{t(lang, "resetNames")}</Text>
            </Pressable>
          ) : null}
          <View style={styles.row}>
            <Pressable style={styles.cancel} onPress={onClose}>
              <Text style={styles.cancelText}>{t(lang, "cancel")}</Text>
            </Pressable>
            <Pressable style={styles.ok} onPress={save}>
              <Text style={styles.okText}>{t(lang, "save")}</Text>
            </Pressable>
          </View>
        </View>
  );
}

export function VoterNameEditModal({ lang, visible, voter, baseline, onClose, onSave, onReset }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        {visible ? (
          <EditForm
            key={voter.id}
            lang={lang}
            voter={voter}
            baseline={baseline}
            onClose={onClose}
            onSave={onSave}
            onReset={onReset}
          />
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: 20 },
  card: { ...surfacePanel, padding: 18, gap: 8, maxHeight: "90%" },
  title: { fontSize: 20, fontWeight: "700", color: theme.text, marginBottom: 4 },
  label: { color: theme.textMuted, fontSize: 13, marginTop: 4 },
  input: {
    ...surfaceInput,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 17,
    color: theme.text,
  },
  reset: { paddingVertical: 10, alignItems: "center" },
  resetText: { color: theme.danger, fontWeight: "600" },
  row: { flexDirection: "row", gap: 10, marginTop: 12 },
  cancel: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    ...surfaceInput,
  },
  cancelText: { color: theme.text, fontWeight: "600" },
  ok: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: theme.radiusSm,
    backgroundColor: theme.accent,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
  },
  okText: { color: theme.textOnAccent, fontWeight: "700" },
});
