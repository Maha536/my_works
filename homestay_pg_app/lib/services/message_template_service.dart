import 'package:intl/intl.dart';
import 'package:sqflite/sqflite.dart';

import '../data/database/app_database.dart';

class MessageTemplateService {
  MessageTemplateService({AppDatabase? db}) : _db = db ?? AppDatabase.instance;

  final AppDatabase _db;

  static const defaultRentReminder =
      'Hi {name}, rent for {period} (Room {room}) ₹{amount} is due by the 10th. Thank you.';
  static const defaultBirthday =
      'Happy Birthday {name}! Wishing you a wonderful day from {company}.';

  Future<Database> get database => _db.database;

  Future<void> seedDefaultsIfNeeded() async {
    final db = await database;
    final defaults = {
      'rent_reminder': defaultRentReminder,
      'birthday': defaultBirthday,
    };
    for (final e in defaults.entries) {
      await db.insert(
        'message_templates',
        {'template_key': e.key, 'body': e.value},
        conflictAlgorithm: ConflictAlgorithm.ignore,
      );
    }
  }

  Future<String> getTemplate(String key, {String? fallback}) async {
    final db = await database;
    final rows = await db.query(
      'message_templates',
      where: 'template_key = ?',
      whereArgs: [key],
      limit: 1,
    );
    if (rows.isEmpty) return fallback ?? '';
    return rows.first['body'] as String;
  }

  Future<void> saveTemplate(String key, String body) async {
    final db = await database;
    await db.insert(
      'message_templates',
      {'template_key': key, 'body': body},
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<Map<String, String>> allTemplates() async {
    final db = await database;
    final rows = await db.query('message_templates');
    return {for (final r in rows) r['template_key'] as String: r['body'] as String};
  }

  String apply(String template, Map<String, String> vars) {
    var out = template;
    for (final e in vars.entries) {
      out = out.replaceAll('{${e.key}}', e.value);
    }
    return out;
  }

  Future<String> rentReminderMessage({
    required String tenantName,
    required String roomLabel,
    required double amountDue,
    required String periodLabel,
    String? companyName,
  }) async {
    final tpl = await getTemplate('rent_reminder', fallback: defaultRentReminder);
    return apply(tpl, {
      'name': tenantName,
      'room': roomLabel,
      'amount': amountDue.toStringAsFixed(0),
      'period': periodLabel,
      'company': companyName ?? 'PG',
    });
  }

  Future<String> birthdayMessage({
    required String tenantName,
    String? companyName,
  }) async {
    final tpl = await getTemplate('birthday', fallback: defaultBirthday);
    return apply(tpl, {
      'name': tenantName,
      'company': companyName ?? 'PG',
    });
  }

  static bool isBirthdayToday(DateTime? dob) {
    if (dob == null) return false;
    final now = DateTime.now();
    return dob.month == now.month && dob.day == now.day;
  }

  static String formatDob(DateTime? dob) =>
      dob == null ? '—' : DateFormat('d MMM yyyy').format(dob);
}
