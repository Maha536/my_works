import { Asset } from "expo-asset";
import { Directory, File } from "expo-file-system";
import {
  defaultDatabaseDirectory,
  deserializeDatabaseAsync,
  importDatabaseFromAssetAsync,
  openDatabaseAsync,
  type SQLiteDatabase,
} from "expo-sqlite";
import { Platform } from "react-native";
import type { Gender, Relation, RollMeta, Voter } from "./types";

const DB_NAME = "roll.sqlite";
const VOTERS_SCHEMA = 1;
const BUNDLED_ROLL = { assetId: require("../assets/roll.sqlite") };

type VoterRow = {
  id: number;
  ward: number;
  name_te: string;
  name_en: string;
  relation: string;
  relation_name_te: string;
  relation_name_en: string;
  age: number | null;
  gender: string;
  house: string;
  epic: string;
  ac_no: string;
  part_no: string;
  ac_serial: string;
  ac_ref: string;
  name_key: string;
  relation_key: string;
  alive?: number | null;
};

let database: SQLiteDatabase | null = null;

/** expo-sqlite returns a filesystem path; expo-file-system requires an absolute file:// URI on Android. */
function asFileUri(pathOrUri: string): string {
  if (pathOrUri.startsWith("file:") || pathOrUri.startsWith("content:") || pathOrUri.startsWith("asset:")) {
    return pathOrUri;
  }
  return `file://${pathOrUri.startsWith("/") ? pathOrUri : `/${pathOrUri}`}`;
}

function bundledAsset() {
  return Asset.fromModule(require("../assets/roll.sqlite"));
}

async function databaseFile(): Promise<File> {
  const directory = new Directory(asFileUri(defaultDatabaseDirectory));
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  return new File(directory, DB_NAME);
}

/** Native copy from APK asset — more reliable on low-end phones than expo-file-system File.copy. */
async function installBundledRoll(forceOverwrite: boolean): Promise<void> {
  await importDatabaseFromAssetAsync(DB_NAME, {
    ...BUNDLED_ROLL,
    forceOverwrite,
  });
}

async function votersHasColumn(db: SQLiteDatabase, column: string): Promise<boolean> {
  const rows = await db.getAllAsync<{ name: string }>("PRAGMA table_info(voters)");
  return rows.some((row) => row.name === column);
}

/** Old installs keep roll.sqlite without new columns; migrate or refresh from the APK bundle. */
async function ensureVotersSchema(db: SQLiteDatabase): Promise<void> {
  if (!(await votersHasColumn(db, "alive"))) {
    await db.execAsync("ALTER TABLE voters ADD COLUMN alive INTEGER NOT NULL DEFAULT 1");
  }
  const metaRow = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM meta WHERE key = 'voters_schema'"
  );
  const current = metaRow?.value ? Number(metaRow.value) : 0;
  if (current < VOTERS_SCHEMA) {
    await db.runAsync(
      "INSERT INTO meta(key, value) VALUES('voters_schema', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      String(VOTERS_SCHEMA)
    );
  }
}

async function openNative(replaceWithBundled: boolean): Promise<SQLiteDatabase> {
  const destination = await databaseFile();
  if (replaceWithBundled) {
    await installBundledRoll(true);
  } else if (!destination.exists) {
    await installBundledRoll(false);
  }
  let db = await openDatabaseAsync(DB_NAME);
  if (!replaceWithBundled && !(await votersHasColumn(db, "alive"))) {
    await db.closeAsync();
    await installBundledRoll(true);
    db = await openDatabaseAsync(DB_NAME);
  }
  await ensureVotersSchema(db);
  return db;
}

async function openWeb(): Promise<SQLiteDatabase> {
  const asset = bundledAsset();
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  const response = await fetch(uri);
  if (!response.ok) throw new Error("The bundled roll could not be downloaded.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  const db = await deserializeDatabaseAsync(bytes);
  await ensureVotersSchema(db);
  return db;
}

export async function openRoll(replaceWithBundled = false): Promise<SQLiteDatabase> {
  if (database) {
    await database.closeAsync();
    database = null;
  }
  database = Platform.OS === "web" ? await openWeb() : await openNative(replaceWithBundled);
  return database;
}

export async function importRoll(uri: string): Promise<void> {
  if (Platform.OS === "web") {
    const response = await fetch(uri);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (database) await database.closeAsync();
    database = await deserializeDatabaseAsync(bytes);
    await assertRoll(database);
    await ensureVotersSchema(database);
    return;
  }
  const incoming = new File(asFileUri(uri));
  const destination = await databaseFile();
  const backup = new File(destination.uri + ".bak");
  if (destination.exists) {
    if (backup.exists) backup.delete();
    await destination.copy(backup);
  }
  try {
    await incoming.copy(destination, { overwrite: true });
    if (database) {
      await database.closeAsync();
      database = null;
    }
    database = await openDatabaseAsync(DB_NAME);
    await assertRoll(database);
    await ensureVotersSchema(database);
    if (backup.exists) backup.delete();
  } catch (error) {
    if (backup.exists) await backup.copy(destination, { overwrite: true });
    if (database) {
      await database.closeAsync();
      database = null;
    }
    database = await openDatabaseAsync(DB_NAME);
    await ensureVotersSchema(database);
    throw error;
  }
}

async function assertRoll(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM voters");
  if (!row || row.n < 1) throw new Error("That file has no voters.");
}

function mapVoter(row: VoterRow): Voter {
  return {
    id: row.id,
    ward: row.ward,
    nameTe: row.name_te,
    nameEn: row.name_en,
    relation: row.relation as Relation,
    relationNameTe: row.relation_name_te,
    relationNameEn: row.relation_name_en,
    age: row.age,
    gender: row.gender as Gender,
    house: row.house,
    epic: row.epic,
    acNo: row.ac_no,
    partNo: row.part_no,
    acSerial: row.ac_serial,
    acRef: row.ac_ref,
    nameKey: row.name_key,
    relationKey: row.relation_key,
    alive: row.alive == null ? true : row.alive !== 0,
  };
}

export async function readRoll(): Promise<{ meta: RollMeta; voters: Voter[] }> {
  const db = database ?? (await openRoll());
  const metaRows = await db.getAllAsync<{ key: string; value: string }>("SELECT key, value FROM meta");
  const metaMap = Object.fromEntries(metaRows.map((row) => [row.key, row.value]));
  const rows = await db.getAllAsync<VoterRow>(
    `SELECT id, ward, name_te, name_en, relation, relation_name_te, relation_name_en,
            age, gender, house, epic, ac_no, part_no, ac_serial, ac_ref, name_key, relation_key,
            COALESCE(alive, 1) AS alive
     FROM voters ORDER BY id`
  );
  return {
    meta: {
      year: metaMap.year ?? "",
      panchayatTe: metaMap.panchayat_te ?? "",
      panchayatEn: metaMap.panchayat_en ?? "",
      mandalTe: metaMap.mandal_te ?? "",
      mandalEn: metaMap.mandal_en ?? "",
      districtTe: metaMap.district_te ?? "",
      districtEn: metaMap.district_en ?? "",
      constituencyTe: metaMap.constituency_te ?? "",
      constituencyEn: metaMap.constituency_en ?? "",
      source: metaMap.source ?? "",
    },
    voters: rows.map(mapVoter),
  };
}

async function photoBytes(id: number): Promise<Uint8Array | null> {
  const db = database ?? (await openRoll());
  const row = await db.getFirstAsync<{ photo: Uint8Array | null }>("SELECT photo FROM voters WHERE id = ?", id);
  if (!row?.photo || row.photo.length === 0) return null;
  return row.photo;
}

export async function readPhoto(id: number): Promise<string | null> {
  const bytes = await photoBytes(id);
  return bytes ? `data:image/jpeg;base64,${bytesToBase64(bytes)}` : null;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const size = 0x8000;
  for (let index = 0; index < bytes.length; index += size) {
    binary += String.fromCharCode(...bytes.subarray(index, index + size));
  }
  return btoa(binary);
}
