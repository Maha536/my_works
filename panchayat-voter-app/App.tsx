import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useRef, useState, memo, useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { importRoll, openRoll, readPhoto, readRoll } from "./src/db";
import { shareVoterCardImage } from "./src/shareVoterCard";
import { t, type Lang } from "./src/i18n";
import { formatRollMeta } from "./src/glossary";
import { FilterModal } from "./src/FilterModal";
import {
  applyListFilters,
  DEFAULT_LIST_FILTERS,
  filtersActive,
  loadListFilters,
  saveListFilters,
  type ListFilters,
} from "./src/listFilters";
import { ListFilterButton, SearchField } from "./src/SearchField";
import { householdOf, isSharedPlaceholder, searchVoters } from "./src/search";
import type { Match, RollMeta, Voter } from "./src/types";
import { appVersionLabel } from "./src/appVersion";
import {
  applyCorrections,
  clearVoterCorrection,
  loadCorrections,
  setVoterCorrection,
  type CorrectionMap,
  type VoterNameCorrection,
} from "./src/corrections";
import { VoterNameEditModal } from "./src/VoterNameEditModal";
import { exportVotersToPdf } from "./src/exportVoterListPdf";
import { importDeviceEditsFromUri, shareDeviceEdits } from "./src/deviceEdits";
import { theme, surfaceCard, surfaceInput } from "./src/theme";
type Route =
  | { screen: "home" }
  | { screen: "voter"; id: number }
  | { screen: "household"; id: number }
  | { screen: "wards" }
  | { screen: "ward"; ward: number }
  | { screen: "all" }
  | { screen: "stats" };

function stackKey(route: Route, index: number): string {
  switch (route.screen) {
    case "home":
      return "home";
    case "wards":
      return "wards";
    case "stats":
      return "stats";
    case "ward":
      return `ward-${route.ward}`;
    case "all":
      return "all-voters";
    case "voter":
      return `voter-${route.id}@${index}`;
    case "household":
      return `household-${route.id}@${index}`;
  }
}

const AGE_BANDS = [
  { label: "18–25", test: (age: number) => age <= 25 },
  { label: "26–40", test: (age: number) => age >= 26 && age <= 40 },
  { label: "41–60", test: (age: number) => age >= 41 && age <= 60 },
  { label: "61+", test: (age: number) => age >= 61 },
];

export default function App() {
  const [lang, setLang] = useState<Lang>("te");
  const [meta, setMeta] = useState<RollMeta | null>(null);
  const [rollVoters, setRollVoters] = useState<Voter[]>([]);
  const [corrections, setCorrections] = useState<CorrectionMap>({});
  const [listFilters, setListFilters] = useState<ListFilters>(DEFAULT_LIST_FILTERS);
  const [booting, setBooting] = useState(true);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [stack, setStack] = useState<Route[]>([{ screen: "home" }]);
  const route = stack[stack.length - 1];

  const voters = useMemo(() => applyCorrections(rollVoters, corrections), [rollVoters, corrections]);
  const wardNumbers = useMemo(() => {
    const set = new Set<number>();
    for (const voter of voters) set.add(voter.ward);
    return [...set].sort((a, b) => a - b);
  }, [voters]);

  const filterLockWard = route.screen === "ward" ? route.ward : undefined;
  const filters = listFilters ?? DEFAULT_LIST_FILTERS;
  const filtersOn = filtersActive(filters);

  useEffect(() => {
    AsyncStorage.getItem("lang").then((saved) => {
      if (saved === "te" || saved === "en") setLang(saved);
    });
    loadListFilters()
      .then(setListFilters)
      .catch(() => setListFilters(DEFAULT_LIST_FILTERS));
  }, []);

  function applyFilters(next: ListFilters) {
    setListFilters(next);
    saveListFilters(next).catch(() => undefined);
  }

  async function load(replace = false) {
    setError("");
    setBooting(true);
    try {
      await openRoll(replace);
      const roll = await readRoll();
      if (roll.voters.length < 1) {
        throw new Error("roll-empty");
      }
      setMeta(roll.meta);
      setRollVoters(roll.voters);
      loadCorrections()
        .then(setCorrections)
        .catch(() => setCorrections({}));
    } catch (reason: unknown) {
      const msg = reason instanceof Error ? reason.message : String(reason);
      setError(msg === "roll-empty" ? t(lang, "rollEmpty") : msg || t(lang, "loadFailed"));
      setMeta(null);
      setRollVoters([]);
    } finally {
      setBooting(false);
    }
  }

  async function saveCorrection(id: number, patch: VoterNameCorrection) {
    const next = await setVoterCorrection(id, patch);
    setCorrections(next);
  }

  async function resetCorrection(id: number) {
    const next = await clearVoterCorrection(id);
    setCorrections(next);
  }

  async function shareEditsFromPhone() {
    try {
      const label = lang === "te" ? meta?.panchayatTe : meta?.panchayatEn;
      await shareDeviceEdits(corrections, label ?? "panchayat");
    } catch (reason: unknown) {
      const err = reason as Error;
      if (err.message === "empty") setError(t(lang, "shareEditsFailed"));
      else setError(t(lang, "shareEditsFailed"));
    }
  }

  async function importEditsFromPicker() {
    const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, type: "application/json" });
    if (picked.canceled) return;
    try {
      const next = await importDeviceEditsFromUri(picked.assets[0].uri);
      setCorrections(next);
      setError(t(lang, "importEditsOk"));
    } catch {
      setError(t(lang, "importEditsFailed"));
    }
  }

  async function importRollFromPicker() {
    const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, type: "*/*" });
    if (picked.canceled) return;
    try {
      await importRoll(picked.assets[0].uri);
      const roll = await readRoll();
      setMeta(roll.meta);
      setRollVoters(roll.voters);
      home();
    } catch {
      setError(t(lang, "importFailed"));
    }
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  function push(next: Route) {
    setStack((current) => [...current, next]);
  }
  function back() {
    setStack((current) => (current.length > 1 ? current.slice(0, -1) : current));
  }
  function home() {
    setStack([{ screen: "home" }]);
  }
  function chooseLang(next: Lang) {
    setLang(next);
    AsyncStorage.setItem("lang", next).catch(() => undefined);
  }

  const voterById = useMemo(() => new Map(voters.map((voter) => [voter.id, voter])), [voters]);
  const rollById = useMemo(() => new Map(rollVoters.map((voter) => [voter.id, voter])), [rollVoters]);

  const displayMeta = useMemo(() => (meta ? formatRollMeta(meta) : null), [meta]);

  if (booting || !meta || voters.length === 0) {
    return (
      <View style={styles.center}>
        {booting ? <ActivityIndicator color={theme.accent} size="large" /> : null}
        <Text style={styles.muted}>{error || t(lang, "loading")}</Text>
        {!booting && error ? (
          <Pressable onPress={() => load(true)} style={styles.retryButton}>
            <Text style={styles.retryText}>{t(lang, "tryAgainRoll")}</Text>
          </Pressable>
        ) : null}
        {booting ? <Text style={styles.loadingHint}>{t(lang, "loadingHint")}</Text> : null}
        <StatusBar style="dark" />
      </View>
    );
  }

  const title = lang === "te" ? displayMeta!.panchayatTe : displayMeta!.panchayatEn;
  const place =
    lang === "te"
      ? `${displayMeta!.mandalTe}, ${displayMeta!.districtTe}`
      : `${displayMeta!.mandalEn}, ${displayMeta!.districtEn}`;

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.headerNav}>
            {stack.length > 1 ? (
              <Pressable onPress={back} style={styles.backButton}>
                <Text style={styles.backText}>{t(lang, "back")}</Text>
              </Pressable>
            ) : (
              <View />
            )}
            {stack.length > 1 ? (
              <Pressable onPress={home} style={styles.homeButton}>
                <Text style={styles.backText}>{t(lang, "home")}</Text>
              </Pressable>
            ) : null}
          </View>
          <View style={styles.langSwitch}>
            <Pressable onPress={() => chooseLang("te")} style={[styles.langChip, lang === "te" && styles.langOn]}>
              <Text style={[styles.langText, lang === "te" && styles.langTextOn]}>తెలుగు</Text>
            </Pressable>
            <Pressable onPress={() => chooseLang("en")} style={[styles.langChip, lang === "en" && styles.langOn]}>
              <Text style={[styles.langText, lang === "en" && styles.langTextOn]}>English</Text>
            </Pressable>
          </View>
        </View>
        <Pressable onPress={home}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>
            {place} · {meta.year} · {appVersionLabel()} · {voters.length} {t(lang, "voters")}
          </Text>
        </Pressable>
      </View>
      <View style={styles.stackHost}>
        {stack.map((item, index) => {
          const active = index === stack.length - 1;
          return (
            <View
              key={stackKey(item, index)}
              style={[styles.stackLayer, !active && styles.stackHidden]}
              pointerEvents={active ? "auto" : "none"}
            >
              {item.screen === "home" && (
                <Home
                  lang={lang}
                  voters={voters}
                  onOpen={(id) => push({ screen: "voter", id })}
                  onWards={() => push({ screen: "wards" })}
                  onStats={() => push({ screen: "stats" })}
                  onImport={importRollFromPicker}
                  onRestore={() => load(true).then(home)}
                  onShareEdits={shareEditsFromPhone}
                  onImportEdits={importEditsFromPicker}
                  filters={filters}
                  filtersOn={filtersOn}
                  onOpenFilters={() => setFilterModalOpen(true)}
                  correctedIds={corrections}
                />
              )}
              {item.screen === "voter" && (
                <VoterCard
                  lang={lang}
                  meta={displayMeta!}
                  voter={voterById.get(item.id)!}
                  baseline={rollById.get(item.id)!}
                  corrected={Boolean(corrections[item.id])}
                  onHousehold={() => push({ screen: "household", id: item.id })}
                  onSaveNames={(patch) => saveCorrection(item.id, patch)}
                  onResetNames={() => resetCorrection(item.id)}
                  onSetAlive={(alive) => saveCorrection(item.id, { alive })}
                />
              )}
              {item.screen === "household" && (
                <Household
                  lang={lang}
                  voter={voterById.get(item.id)!}
                  voters={voters}
                  correctedIds={corrections}
                  onOpen={(id) => push({ screen: "voter", id })}
                />
              )}
              {item.screen === "wards" && (
                <Wards
                  lang={lang}
                  voters={voters}
                  onOpen={(ward) => push({ screen: "ward", ward })}
                  onOpenAll={() => push({ screen: "all" })}
                />
              )}
              {(item.screen === "ward" || item.screen === "all") && (
                <WardList
                  lang={lang}
                  meta={displayMeta!}
                  ward={item.screen === "all" ? null : item.ward}
                  voters={voters}
                  correctedIds={corrections}
                  filters={filters}
                  filtersOn={filtersOn}
                  onOpenFilters={() => setFilterModalOpen(true)}
                  onOpen={(id) => push({ screen: "voter", id })}
                />
              )}
              {item.screen === "stats" && (
                <Stats
                  lang={lang}
                  meta={displayMeta!}
                  voters={voters}
                  filters={filters}
                  filtersOn={filtersOn}
                  onOpenFilters={() => setFilterModalOpen(true)}
                />
              )}
            </View>
          );
        })}
      </View>
      {error ? <Text style={styles.banner}>{error}</Text> : null}
      <FilterModal
        lang={lang}
        visible={filterModalOpen}
        filters={filters}
        wards={wardNumbers}
        lockWard={filterLockWard}
        onClose={() => setFilterModalOpen(false)}
        onApply={applyFilters}
      />
    </View>
  );
}

function Home({
  lang,
  voters,
  onOpen,
  onWards,
  onStats,
  onImport,
  onRestore,
  onShareEdits,
  onImportEdits,
  filters,
  filtersOn,
  onOpenFilters,
  correctedIds,
}: {
  lang: Lang;
  voters: Voter[];
  onOpen: (id: number) => void;
  onWards: () => void;
  onStats: () => void;
  onImport: () => void;
  onRestore: () => void;
  onShareEdits: () => void;
  onImportEdits: () => void;
  filters: ListFilters;
  filtersOn: boolean;
  onOpenFilters: () => void;
  correctedIds: CorrectionMap;
}) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  useEffect(() => {
    const handle = setTimeout(() => setDebouncedQuery(query), 100);
    return () => clearTimeout(handle);
  }, [query]);
  const searchPool = useMemo(() => applyListFilters(voters, filters), [voters, filters]);
  const results = useMemo(() => searchVoters(searchPool, debouncedQuery), [searchPool, debouncedQuery]);
  const trimmed = query.trim();
  const renderItem = useCallback(
    ({ item }: { item: Match }) => (
      <VoterRow
        lang={lang}
        match={item}
        corrected={Boolean(correctedIds[item.voter.id])}
        onPress={() => onOpen(item.voter.id)}
      />
    ),
    [lang, onOpen, correctedIds]
  );
  const listFooter = useMemo(
    () => (
      <>
        <Pressable onPress={onImport} style={styles.textButton}>
          <Text style={styles.link}>{t(lang, "import")}</Text>
        </Pressable>
        <Text style={styles.importHelp}>{t(lang, "importHelp")}</Text>
        <Pressable onPress={onRestore} style={styles.textButton}>
          <Text style={styles.link}>{t(lang, "restore")}</Text>
        </Pressable>
        <Pressable onPress={onShareEdits} style={styles.textButton}>
          <Text style={styles.link}>{t(lang, "shareEdits")}</Text>
        </Pressable>
        <Text style={styles.importHelp}>{t(lang, "editsHelp")}</Text>
        <Pressable onPress={onImportEdits} style={styles.textButton}>
          <Text style={styles.link}>{t(lang, "importEdits")}</Text>
        </Pressable>
      </>
    ),
    [lang, onImport, onRestore, onShareEdits, onImportEdits]
  );
  return (
    <View style={styles.body}>
      <SearchField
        lang={lang}
        value={query}
        onChange={setQuery}
        filtersActive={filtersOn}
        onOpenFilters={onOpenFilters}
      />
      <Text style={styles.hint}>{t(lang, "searchHint")}</Text>
      <View style={styles.actions}>
        <Pressable style={styles.action} onPress={onWards}>
          <Text style={styles.actionText}>{t(lang, "wards")}</Text>
        </Pressable>
        <Pressable style={styles.action} onPress={onStats}>
          <Text style={styles.actionText}>{t(lang, "stats")}</Text>
        </Pressable>
      </View>
      <FlatList
        data={trimmed.length > 0 ? results : []}
        keyExtractor={(item) => String(item.voter.id)}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        initialNumToRender={18}
        maxToRenderPerBatch={24}
        windowSize={8}
        ListHeaderComponent={
          trimmed.length > 0 ? (
            <>
              {results.length === 0 ? <Text style={styles.muted}>{t(lang, "empty")}</Text> : null}
              {results.length > 0 ? (
                <Text style={styles.count}>
                  {results.length} {t(lang, "results")}
                </Text>
              ) : null}
            </>
          ) : undefined
        }
        ListFooterComponent={listFooter}
      />
    </View>
  );
}

const VoterRow = memo(function VoterRow({
  lang,
  match,
  corrected,
  onPress,
}: {
  lang: Lang;
  match: Match;
  corrected?: boolean;
  onPress: () => void;
}) {
  const voter = match.voter;
  return (
    <Pressable style={[styles.row, !voter.alive && styles.rowDeceased]} onPress={onPress}>
      <Photo id={voter.id} size="thumb" />
      <View style={styles.rowText}>
        <Text style={styles.name}>{voter.nameTe}</Text>
        <Text style={styles.english}>{voter.nameEn}</Text>
        <Text style={styles.metaLine}>
          {voter.epic} · {t(lang, "ward")} {voter.ward} · {voter.house}
          {voter.phone ? ` · ${voter.phone}` : ""}
        </Text>
        {match.similar ? <Text style={styles.similar}>{t(lang, "similar")}</Text> : null}
        {!voter.alive ? <Text style={styles.deceasedBadge}>{t(lang, "deceased")}</Text> : null}
        {corrected ? <Text style={styles.editedBadge}>{t(lang, "editedBadge")}</Text> : null}
      </View>
    </Pressable>
  );
});

function VoterCard({
  lang,
  meta,
  voter,
  baseline,
  corrected,
  onHousehold,
  onSaveNames,
  onResetNames,
  onSetAlive,
}: {
  lang: Lang;
  meta: RollMeta;
  voter: Voter;
  baseline: Voter;
  corrected: boolean;
  onHousehold: () => void;
  onSaveNames: (patch: VoterNameCorrection) => void;
  onResetNames: () => void;
  onSetAlive: (alive: boolean) => void;
}) {
  const shareRef = useRef(null);
  const [editOpen, setEditOpen] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    readPhoto(voter.id).then((uri) => {
      if (live) setPhotoUri(uri);
    });
    return () => {
      live = false;
    };
  }, [voter.id]);

  const relationLabel =
    voter.relation === "father"
      ? t(lang, "father")
      : voter.relation === "husband"
        ? t(lang, "husband")
        : voter.relation === "mother"
          ? t(lang, "mother")
          : t(lang, "relative");
  const gender =
    voter.gender === "male" ? t(lang, "male") : voter.gender === "female" ? t(lang, "female") : t(lang, "other");
  const placeTe = `${meta.mandalTe}, ${meta.districtTe}`;
  const placeEn = `${meta.mandalEn}, ${meta.districtEn}`;
  const message = [
    voter.nameTe,
    voter.nameEn,
    `${relationLabel}: ${voter.relationNameTe} / ${voter.relationNameEn}`,
    `${t(lang, "age")}: ${voter.age ?? "-"}`,
    `${t(lang, "gender")}: ${gender}`,
    `${t(lang, "house")}: ${voter.house}`,
    `${t(lang, "ward")}: ${voter.ward}`,
    `${t(lang, "epic")}: ${voter.epic}`,
    `${t(lang, "serial")}: ${voter.id}`,
    `${t(lang, "acSerial")}: ${voter.acRef}`,
    voter.phone ? `${t(lang, "phone")}: ${voter.phone}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <ScrollView contentContainerStyle={styles.cardPage}>
      <View style={styles.card}>
        <Photo id={voter.id} size="card" />
        <Text style={styles.cardName}>{voter.nameTe}</Text>
        <Text style={styles.cardEnglish}>{voter.nameEn}</Text>
        {!voter.alive ? <Text style={styles.deceasedBadge}>{t(lang, "deceased")}</Text> : null}
        {corrected ? <Text style={styles.editedBadge}>{t(lang, "editedBadge")}</Text> : null}
        <Pressable style={styles.action} onPress={() => setEditOpen(true)}>
          <Text style={styles.actionText}>{t(lang, "editNames")}</Text>
        </Pressable>
        <Pressable style={styles.action} onPress={() => onSetAlive(!voter.alive)}>
          <Text style={styles.actionText}>{voter.alive ? t(lang, "markDeceased") : t(lang, "markAlive")}</Text>
        </Pressable>
        <Field label={relationLabel} value={`${voter.relationNameTe}\n${voter.relationNameEn}`} />
        <Field label={t(lang, "age")} value={voter.age == null ? "-" : String(voter.age)} />
        <Field label={t(lang, "gender")} value={gender} />
        <Field label={t(lang, "house")} value={voter.house || "-"} />
        <Field label={t(lang, "ward")} value={String(voter.ward)} />
        <Field label={t(lang, "epic")} value={voter.epic} />
        <Field label={t(lang, "serial")} value={String(voter.id)} />
        <Field label={t(lang, "acSerial")} value={voter.acRef} />
        {voter.phone ? (
          <Pressable onPress={() => Linking.openURL(`tel:${voter.phone}`)}>
            <Field label={t(lang, "phone")} value={voter.phone} />
          </Pressable>
        ) : (
          <Field label={t(lang, "phone")} value="-" />
        )}
        <Pressable style={styles.primary} onPress={onHousehold}>
          <Text style={styles.primaryText}>{t(lang, "household")}</Text>
        </Pressable>
        <View style={styles.actions}>
          <Pressable style={styles.action} onPress={() => Share.share({ message })}>
            <Text style={styles.actionText}>{t(lang, "shareDetails")}</Text>
          </Pressable>
          <Pressable
            style={styles.action}
            onPress={() => shareVoterCardImage(shareRef, voter.id).catch(() => undefined)}
          >
            <Text style={styles.actionText}>{t(lang, "sharePhoto")}</Text>
          </Pressable>
        </View>
      </View>

      <View ref={shareRef} collapsable={false} style={styles.shareCapture}>
        <View style={styles.shareHeader}>
          <Text style={styles.shareHeaderTitle}>{meta.panchayatTe}</Text>
          <Text style={styles.shareHeaderSub}>{meta.panchayatEn}</Text>
          <Text style={styles.shareHeaderMeta}>
            {placeTe} · {meta.year}
          </Text>
          <Text style={styles.shareHeaderMetaEn}>{placeEn}</Text>
        </View>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.sharePhoto} />
        ) : (
          <View style={styles.sharePhoto}>
            <Text style={styles.shareNoPhoto}>{t(lang, "noPhoto")}</Text>
          </View>
        )}
        <Text style={styles.shareName}>{voter.nameTe}</Text>
        <Text style={styles.shareNameEn}>{voter.nameEn}</Text>
        <Text style={styles.shareLine}>
          {relationLabel}: {voter.relationNameTe} / {voter.relationNameEn}
        </Text>
        <Text style={styles.shareLine}>
          {t(lang, "age")}: {voter.age ?? "-"} · {t(lang, "gender")}: {gender}
        </Text>
        <Text style={styles.shareLine}>
          {t(lang, "house")}: {voter.house || "-"} · {t(lang, "ward")}: {voter.ward}
        </Text>
        <Text style={styles.shareLine}>
          {t(lang, "epic")}: {voter.epic}
        </Text>
        <Text style={styles.shareLine}>
          {t(lang, "serial")}: {voter.id} · {t(lang, "acSerial")}: {voter.acRef}
        </Text>
      </View>
      <VoterNameEditModal
        lang={lang}
        visible={editOpen}
        voter={voter}
        baseline={baseline}
        onClose={() => setEditOpen(false)}
        onSave={onSaveNames}
        onReset={() => {
          onResetNames();
          setEditOpen(false);
        }}
      />
    </ScrollView>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.fieldBox}>
        <Text style={styles.fieldValue}>{value}</Text>
      </View>
    </View>
  );
}

function Household({
  lang,
  voter,
  voters,
  correctedIds,
  onOpen,
}: {
  lang: Lang;
  voter: Voter;
  voters: Voter[];
  correctedIds: CorrectionMap;
  onOpen: (id: number) => void;
}) {
  const people = householdOf(voters, voter);
  return (
    <ScrollView contentContainerStyle={styles.list}>
      <Text style={styles.section}>
        {t(lang, "house")} {voter.house} · {people.length}
      </Text>
      {isSharedPlaceholder(voter.house) || people.length > 25 ? (
        <Text style={styles.hint}>{t(lang, "placeholderHouse")}</Text>
      ) : null}
      {people.map((person) => (
        <VoterRow
          key={person.id}
          lang={lang}
          match={{ voter: person, score: 800, similar: false }}
          corrected={Boolean(correctedIds[person.id])}
          onPress={() => onOpen(person.id)}
        />
      ))}
    </ScrollView>
  );
}

function Wards({
  lang,
  voters,
  onOpen,
  onOpenAll,
}: {
  lang: Lang;
  voters: Voter[];
  onOpen: (ward: number) => void;
  onOpenAll: () => void;
}) {
  const counts = new Map<number, number>();
  for (const voter of voters) counts.set(voter.ward, (counts.get(voter.ward) ?? 0) + 1);
  const wards = [...counts.keys()].sort((a, b) => a - b);
  return (
    <ScrollView contentContainerStyle={styles.list}>
      <Pressable style={[styles.wardRow, styles.wardRowAll]} onPress={onOpenAll}>
        <Text style={styles.name}>{t(lang, "browseAll")}</Text>
        <Text style={styles.english}>
          {voters.length} {t(lang, "voters")}
        </Text>
      </Pressable>
      {wards.map((ward) => (
        <Pressable key={ward} style={styles.wardRow} onPress={() => onOpen(ward)}>
          <Text style={styles.name}>
            {t(lang, "ward")} {ward}
          </Text>
          <Text style={styles.english}>
            {counts.get(ward)} {t(lang, "voters")}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function WardList({
  lang,
  meta,
  ward,
  voters,
  correctedIds,
  filters,
  filtersOn,
  onOpenFilters,
  onOpen,
}: {
  lang: Lang;
  meta: RollMeta;
  ward: number | null;
  voters: Voter[];
  correctedIds: CorrectionMap;
  filters: ListFilters;
  filtersOn: boolean;
  onOpenFilters: () => void;
  onOpen: (id: number) => void;
}) {
  const people = useMemo(() => {
    const lock = filters.ward ?? (ward != null ? ward : undefined);
    const list = lock != null ? applyListFilters(voters, filters, lock) : applyListFilters(voters, filters);
    return list.sort((a, b) => (a.ward !== b.ward ? a.ward - b.ward : a.id - b.id));
  }, [voters, filters, ward]);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  useEffect(() => {
    const handle = setTimeout(() => setDebouncedQuery(query), 100);
    return () => clearTimeout(handle);
  }, [query]);
  const results = useMemo((): Match[] => {
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      return people.map((voter) => ({ voter, score: 800, similar: false }));
    }
    return searchVoters(people, trimmed);
  }, [people, debouncedQuery]);
  const trimmed = query.trim();
  const exportRows = useMemo(
    () => (trimmed.length > 0 ? results.map((m) => m.voter) : people),
    [trimmed, results, people]
  );
  const [exportErr, setExportErr] = useState("");
  const exportPdf = useCallback(() => {
    setExportErr("");
    const title = lang === "te" ? meta.panchayatTe : meta.panchayatEn;
    const subtitle = ward != null ? `${t(lang, "ward")} ${ward}` : t(lang, "filterWardAll");
    exportVotersToPdf(title, subtitle, exportRows, meta).catch((reason: Error) => {
      if (reason.message === "empty") setExportErr(t(lang, "exportPdfEmpty"));
      else setExportErr(t(lang, "exportPdfFailed"));
    });
  }, [lang, meta, ward, exportRows]);
  const renderItem = useCallback(
    ({ item }: { item: Match }) => (
      <VoterRow
        lang={lang}
        match={item}
        corrected={Boolean(correctedIds[item.voter.id])}
        onPress={() => onOpen(item.voter.id)}
      />
    ),
    [lang, onOpen, correctedIds]
  );
  return (
    <View style={styles.body}>
      <SearchField
        lang={lang}
        value={query}
        onChange={setQuery}
        onExportPdf={exportPdf}
        filtersActive={filtersOn}
        onOpenFilters={onOpenFilters}
      />
      {exportErr ? <Text style={styles.exportErr}>{exportErr}</Text> : null}
      <Text style={styles.hint}>{ward != null ? t(lang, "wardSearchHint") : t(lang, "allSearchHint")}</Text>
      <FlatList
        data={results}
        keyExtractor={(item) => String(item.voter.id)}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        initialNumToRender={20}
        maxToRenderPerBatch={30}
        windowSize={8}
        ListHeaderComponent={
          <>
            <Text style={styles.section}>
              {ward != null ? `${t(lang, "ward")} ${ward}` : t(lang, "browseAll")} · {people.length}
            </Text>
            {trimmed.length > 0 && results.length === 0 ? <Text style={styles.muted}>{t(lang, "empty")}</Text> : null}
            {trimmed.length > 0 && results.length > 0 ? (
              <Text style={styles.count}>
                {results.length} {t(lang, "results")}
              </Text>
            ) : null}
          </>
        }
      />
    </View>
  );
}

function Stats({
  lang,
  meta,
  voters,
  filters,
  filtersOn,
  onOpenFilters,
}: {
  lang: Lang;
  meta: RollMeta;
  voters: Voter[];
  filters: ListFilters;
  filtersOn: boolean;
  onOpenFilters: () => void;
}) {
  const pool = useMemo(() => applyListFilters(voters, filters), [voters, filters]);
  const male = pool.filter((voter) => voter.gender === "male").length;
  const female = pool.filter((voter) => voter.gender === "female").length;
  const wards = new Map<number, number>();
  for (const voter of pool) wards.set(voter.ward, (wards.get(voter.ward) ?? 0) + 1);
  const maxWard = Math.max(1, ...wards.values());
  const [exportErr, setExportErr] = useState("");
  const exportAllPdf = useCallback(() => {
    setExportErr("");
    const title = lang === "te" ? meta.panchayatTe : meta.panchayatEn;
    exportVotersToPdf(title, t(lang, "exportPdfAll"), pool, meta).catch((reason: Error) => {
      if (reason.message === "empty") setExportErr(t(lang, "exportPdfEmpty"));
      else setExportErr(t(lang, "exportPdfFailed"));
    });
  }, [lang, meta, pool]);
  return (
    <ScrollView contentContainerStyle={styles.list}>
      <View style={styles.statsTopRow}>
        <Text style={styles.section}>{t(lang, "total")}</Text>
        <View style={styles.statsIcons}>
          <ListFilterButton
            lang={lang}
            active={filtersOn}
            onPress={onOpenFilters}
            style={styles.statsFilterBtn}
          />
          <Pressable accessibilityLabel={t(lang, "exportPdfAll")} onPress={exportAllPdf} style={styles.iconExport}>
            <Text style={styles.iconExportText}>🖨</Text>
          </Pressable>
        </View>
      </View>
      {exportErr ? <Text style={styles.exportErr}>{exportErr}</Text> : null}
      <Text style={styles.statNumber}>{pool.length}</Text>
      <Text style={styles.metaLine}>
        {t(lang, "male")} {male} · {t(lang, "female")} {female}
      </Text>
      <Text style={styles.section}>{t(lang, "wards")}</Text>
      {[...wards.keys()].sort((a, b) => a - b).map((ward) => (
        <View key={ward} style={styles.barRow}>
          <Text style={styles.barLabel}>{ward}</Text>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${(wards.get(ward)! / maxWard) * 100}%` }]} />
          </View>
          <Text style={styles.barCount}>{wards.get(ward)}</Text>
        </View>
      ))}
      <Text style={styles.section}>{t(lang, "ageBands")}</Text>
      {AGE_BANDS.map((band) => {
        const count = pool.filter((voter) => voter.age != null && band.test(voter.age)).length;
        return (
          <View key={band.label} style={styles.barRow}>
            <Text style={styles.barLabel}>{band.label}</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${(count / Math.max(1, pool.length)) * 100}%` }]} />
            </View>
            <Text style={styles.barCount}>{count}</Text>
          </View>
        );
      })}
    </ScrollView>
  );
}

function Photo({ id, size }: { id: number; size: "thumb" | "card" }) {
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    readPhoto(id).then((next) => {
      if (live) setUri(next);
    });
    return () => {
      live = false;
    };
  }, [id]);
  return uri ? (
    <Image source={{ uri }} style={size === "card" ? styles.photo : styles.thumb} />
  ) : (
    <View style={size === "card" ? styles.photo : styles.thumb} />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.screenBg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: theme.screenBg },
  header: {
    backgroundColor: theme.headerBg,
    paddingTop: 48,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { color: theme.textOnAccent, fontSize: 24, fontWeight: "700", marginTop: 8 },
  subtitle: { color: theme.textSubheader, fontSize: 13, marginTop: 2 },
  backButton: { paddingVertical: 6, paddingRight: 12 },
  backText: { color: theme.textOnAccent, fontSize: 16 },
  langSwitch: {
    flexDirection: "row",
    backgroundColor: theme.accentOnHeader,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  langChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  langOn: { backgroundColor: theme.surface },
  langText: { color: theme.textSubheader, fontSize: 14 },
  langTextOn: { color: theme.accent, fontWeight: "700" },
  body: { flex: 1 },
  stackHost: { flex: 1 },
  stackLayer: { flex: 1 },
  stackHidden: { display: "none" },
  headerNav: { flexDirection: "row", alignItems: "center", gap: 8, minWidth: 120 },
  homeButton: { paddingVertical: 6 },
  editedBadge: { color: theme.warn, fontWeight: "700", marginTop: 4, fontSize: 13 },
  deceasedBadge: { color: theme.textMuted, fontWeight: "700", marginTop: 4, fontSize: 13 },
  rowDeceased: { opacity: 0.72 },
  exportErr: { color: theme.danger, fontSize: 12, paddingHorizontal: 18, marginBottom: 4 },
  statsTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  statsIcons: { flexDirection: "row", alignItems: "center", gap: 6 },
  statsFilterBtn: { ...surfaceCard },
  iconExport: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    ...surfaceCard,
  },
  iconExportText: { fontSize: 18 },
  search: {
    margin: 16,
    marginBottom: 6,
    ...surfaceCard,
    borderRadius: theme.radius,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    color: theme.text,
  },
  hint: { color: theme.textMuted, fontSize: 13, paddingHorizontal: 18, marginBottom: 6 },
  actions: { flexDirection: "row", gap: 8, paddingHorizontal: 16 },
  action: {
    flex: 1,
    borderRadius: theme.radiusSm,
    paddingVertical: 10,
    alignItems: "center",
    ...surfaceCard,
  },
  actionText: { color: theme.accent, fontSize: 14, fontWeight: "700" },
  list: { padding: 12, gap: 8, paddingBottom: 32 },
  count: { color: theme.textMuted, fontSize: 14 },
  row: { flexDirection: "row", gap: 10, borderRadius: theme.radiusSm, padding: 8, ...surfaceCard },
  rowText: { flex: 1, justifyContent: "center" },
  name: { fontSize: 16, color: theme.text, fontWeight: "700" },
  english: { fontSize: 13, color: theme.accent, marginTop: 1 },
  metaLine: { color: theme.textMuted, marginTop: 2, fontSize: 12 },
  similar: { color: theme.warn, marginTop: 2, fontWeight: "700", fontSize: 12 },
  thumb: {
    width: 46,
    height: 58,
    borderRadius: 6,
    backgroundColor: theme.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.border,
  },
  photo: {
    width: 112,
    height: 144,
    borderRadius: 10,
    backgroundColor: theme.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.border,
    alignSelf: "center",
  },
  cardPage: { padding: 12 },
  card: { borderRadius: theme.radius, padding: 12, gap: 6, ...surfaceCard },
  cardName: { fontSize: 21, fontWeight: "700", color: theme.text, textAlign: "center" },
  cardEnglish: { fontSize: 15, color: theme.accent, textAlign: "center", marginBottom: 4 },
  field: { paddingTop: 6 },
  fieldLabel: { color: theme.textMuted, fontSize: 12, marginBottom: 4 },
  fieldBox: { ...surfaceInput, paddingHorizontal: 10, paddingVertical: 8 },
  fieldValue: { color: theme.text, fontSize: 15 },
  wardRowAll: { borderWidth: 1, borderColor: theme.accent, backgroundColor: theme.accentSoft },
  primary: {
    backgroundColor: theme.accent,
    borderRadius: theme.radiusSm,
    paddingVertical: 11,
    alignItems: "center",
    marginTop: 6,
    borderWidth: 1,
    borderColor: theme.border,
  },
  primaryText: { color: theme.textOnAccent, fontSize: 15, fontWeight: "700" },
  wardRow: { borderRadius: theme.radiusSm, padding: 12, ...surfaceCard },
  section: { fontSize: 17, fontWeight: "700", color: theme.text },
  statNumber: { fontSize: 34, fontWeight: "700", color: theme.accent },
  barRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  barLabel: { width: 56, color: theme.text },
  barTrack: {
    flex: 1,
    height: 12,
    backgroundColor: theme.surfaceMuted,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.border,
  },
  barFill: { height: 12, backgroundColor: theme.accent },
  barCount: { width: 42, textAlign: "right", color: theme.text },
  textButton: { paddingVertical: 8 },
  link: { color: theme.accent, fontSize: 16 },
  importHelp: { color: theme.textMuted, fontSize: 13, paddingHorizontal: 4, marginBottom: 8, lineHeight: 18 },
  muted: { color: theme.textMuted, fontSize: 16, textAlign: "center", paddingHorizontal: 24 },
  loadingHint: { color: theme.textMuted, fontSize: 13, textAlign: "center", paddingHorizontal: 28, marginTop: 4 },
  retryButton: {
    marginTop: 16,
    backgroundColor: theme.accent,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: theme.radiusSm,
  },
  retryText: { color: theme.textOnAccent, fontWeight: "700", fontSize: 15 },
  banner: { color: theme.danger, padding: 12, textAlign: "center" },
  shareCapture: {
    position: "absolute",
    left: -2000,
    top: 0,
    width: 360,
    backgroundColor: theme.surface,
    padding: 16,
    borderRadius: 16,
  },
  shareHeader: {
    backgroundColor: theme.headerBg,
    marginHorizontal: -16,
    marginTop: -16,
    padding: 14,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    marginBottom: 12,
  },
  shareHeaderTitle: { color: theme.textOnAccent, fontSize: 20, fontWeight: "700", textAlign: "center" },
  shareHeaderSub: { color: theme.textSubheader, fontSize: 15, textAlign: "center", marginTop: 2 },
  shareHeaderMeta: { color: theme.textSubheader, fontSize: 12, textAlign: "center", marginTop: 6 },
  shareHeaderMetaEn: { color: "rgba(255,255,255,0.85)", fontSize: 11, textAlign: "center", marginTop: 2 },
  sharePhoto: {
    width: 140,
    height: 180,
    borderRadius: 12,
    backgroundColor: theme.surfaceMuted,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
  },
  shareNoPhoto: { color: theme.textMuted },
  shareName: { fontSize: 24, fontWeight: "700", color: theme.text, textAlign: "center", marginTop: 12 },
  shareNameEn: { fontSize: 17, color: theme.accent, textAlign: "center", marginBottom: 8 },
  shareLine: { color: theme.text, fontSize: 15, marginTop: 6, lineHeight: 21 },
});
