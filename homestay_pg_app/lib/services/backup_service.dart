import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:crypto/crypto.dart';
import 'package:encrypt/encrypt.dart';
import 'package:intl/intl.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

import '../data/database/app_database.dart';

const _magic = 'PGDBK1';
const localBackupKeep = 3;

class BackupService {
  BackupService({AppDatabase? database}) : _db = database ?? AppDatabase.instance;

  final AppDatabase _db;

  Uint8List _deriveKey(String passphrase) {
    final hash = sha256.convert(utf8.encode(passphrase.trim()));
    return Uint8List.fromList(hash.bytes);
  }

  Future<File> createEncryptedBackup(String passphrase) async {
    await _db.close();
    try {
      final dbFile = File(await _db.databaseFilePath);
      if (!await dbFile.exists()) {
        throw StateError('Database file not found.');
      }
      final plain = await dbFile.readAsBytes();
      final key = Key(_deriveKey(passphrase));
      final iv = IV.fromSecureRandom(16);
      final encrypter = Encrypter(AES(key));
      final encrypted = encrypter.encryptBytes(plain, iv: iv).bytes;
      final payload = utf8.encode(_magic) + iv.bytes + encrypted;
      final dir = await getApplicationDocumentsDirectory();
      final backupsDir = Directory(p.join(dir.path, 'backups'));
      await backupsDir.create(recursive: true);
      final stamp = DateFormat('yyyyMMdd_HHmmss').format(DateTime.now());
      final out = File(p.join(backupsDir.path, 'homestay_$stamp.pgbackup'));
      await out.writeAsBytes(payload, flush: true);
      await _pruneLocalBackups(backupsDir);
      return out;
    } finally {
      await _db.database;
    }
  }

  Future<void> _pruneLocalBackups(Directory dir) async {
    final files = dir
        .listSync()
        .whereType<File>()
        .where((f) => f.path.endsWith('.pgbackup'))
        .toList()
      ..sort((a, b) => b.lastModifiedSync().compareTo(a.lastModifiedSync()));
    for (var i = localBackupKeep; i < files.length; i++) {
      await files[i].delete();
    }
  }

  Future<List<File>> listLocalBackups() async {
    final dir = await getApplicationDocumentsDirectory();
    final backupsDir = Directory(p.join(dir.path, 'backups'));
    if (!await backupsDir.exists()) return [];
    final files = backupsDir
        .listSync()
        .whereType<File>()
        .where((f) => f.path.endsWith('.pgbackup'))
        .toList()
      ..sort((a, b) => b.lastModifiedSync().compareTo(a.lastModifiedSync()));
    return files;
  }

  Future<void> restoreFromEncryptedFile(File file, String passphrase) async {
    final raw = await file.readAsBytes();
    if (raw.length < 6 + 16) {
      throw FormatException('Invalid backup file.');
    }
    final magic = utf8.decode(raw.sublist(0, 6));
    if (magic != _magic) {
      throw FormatException('Not a Homestay PG backup file.');
    }
    final iv = IV(raw.sublist(6, 22));
    final encrypted = Encrypted(raw.sublist(22));
    final key = Key(_deriveKey(passphrase));
    final encrypter = Encrypter(AES(key));
    final plain = encrypter.decryptBytes(encrypted, iv: iv);

    await _db.close();
    final dbPath = await _db.databaseFilePath;
    final out = File(dbPath);
    await out.writeAsBytes(plain, flush: true);
    await _db.database;
  }
}
