import 'dart:async';

import 'package:path/path.dart';
import 'package:sqflite/sqflite.dart';

class AppDatabase {
  AppDatabase._();
  static final AppDatabase instance = AppDatabase._();

  Database? _db;
  static const _dbFileName = 'homestay_pg.db';

  Future<Database> get database async {
    if (_db != null) return _db!;
    _db = await _open();
    return _db!;
  }

  Future<String> get databaseFilePath async {
    final dbPath = await getDatabasesPath();
    return join(dbPath, _dbFileName);
  }

  Future<void> close() async {
    if (_db != null) {
      await _db!.close();
      _db = null;
    }
  }

  Future<Database> _open() async {
    final path = await databaseFilePath;
    return openDatabase(
      path,
      version: 3,
      onConfigure: (db) async => db.execute('PRAGMA foreign_keys = ON'),
      onCreate: _onCreate,
      onUpgrade: _onUpgrade,
    );
  }

  Future<void> _onUpgrade(Database db, int oldVersion, int newVersion) async {
    if (oldVersion < 2) {
      await db.execute(
        'ALTER TABLE company_settings ADD COLUMN notice_min_days INTEGER NOT NULL DEFAULT 30',
      );
      await db.execute(
        'ALTER TABLE company_settings ADD COLUMN deposit_refund_percent REAL NOT NULL DEFAULT 0.5',
      );
      await db.execute(
        'ALTER TABLE assignments ADD COLUMN settlement_notes TEXT',
      );
      await db.execute(
        'ALTER TABLE assignments ADD COLUMN deposit_refund_amount REAL',
      );
      await db.execute(
        'ALTER TABLE assignments ADD COLUMN settlement_adjustments REAL NOT NULL DEFAULT 0',
      );
      await db.execute('''
        CREATE TABLE IF NOT EXISTS rent_payments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          ledger_id INTEGER NOT NULL,
          amount REAL NOT NULL,
          payment_date TEXT NOT NULL,
          FOREIGN KEY (ledger_id) REFERENCES rent_ledger(id) ON DELETE CASCADE
        )
      ''');
    }
    if (oldVersion < 3) {
      await db.execute(
        "ALTER TABLE branches ADD COLUMN pg_type TEXT NOT NULL DEFAULT 'co_living'",
      );
      await db.execute("ALTER TABLE tenants ADD COLUMN id_type TEXT");
      await db.execute("ALTER TABLE tenants ADD COLUMN id_number TEXT");
      await db.execute("ALTER TABLE tenants ADD COLUMN work_company TEXT");
      await db.execute("ALTER TABLE tenants ADD COLUMN work_address TEXT");
      await db.execute('''
        CREATE TABLE IF NOT EXISTS message_templates (
          template_key TEXT PRIMARY KEY,
          body TEXT NOT NULL
        )
      ''');
      await db.execute('''
        CREATE TABLE IF NOT EXISTS deposit_ledger (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          assignment_id INTEGER NOT NULL,
          amount REAL NOT NULL,
          event_type TEXT NOT NULL,
          event_date TEXT NOT NULL,
          note TEXT,
          FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE
        )
      ''');
      final assignments = await db.query(
        'assignments',
        where: 'deposit_paid > 0',
      );
      for (final a in assignments) {
        final paid = (a['deposit_paid'] as num).toDouble();
        final existing = await db.query(
          'deposit_ledger',
          where: 'assignment_id = ?',
          whereArgs: [a['id']],
          limit: 1,
        );
        if (existing.isEmpty) {
          await db.insert('deposit_ledger', {
            'assignment_id': a['id'],
            'amount': paid,
            'event_type': 'initial',
            'event_date': a['check_in_date'],
            'note': 'Migrated from assignment',
          });
        }
      }
    }
  }

  Future<void> _onCreate(Database db, int version) async {
    await db.execute('''
      CREATE TABLE company_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        company_name TEXT NOT NULL,
        rent_due_start_day INTEGER NOT NULL DEFAULT 1,
        rent_due_end_day INTEGER NOT NULL DEFAULT 10,
        onboarding_complete INTEGER NOT NULL DEFAULT 0,
        whatsapp_auto_enabled INTEGER NOT NULL DEFAULT 0,
        notice_min_days INTEGER NOT NULL DEFAULT 30,
        deposit_refund_percent REAL NOT NULL DEFAULT 0.5
      )
    ''');

    await db.execute('''
      CREATE TABLE branches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        address TEXT,
        manager_phone TEXT,
        created_at TEXT NOT NULL,
        pg_type TEXT NOT NULL DEFAULT 'co_living'
      )
    ''');

    await db.execute('''
      CREATE TABLE rooms (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id INTEGER NOT NULL,
        room_number TEXT NOT NULL,
        floor_label TEXT,
        sharing_type INTEGER NOT NULL DEFAULT 1,
        base_rent REAL NOT NULL DEFAULT 0,
        FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
      )
    ''');

    await db.execute('''
      CREATE TABLE beds (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_id INTEGER NOT NULL,
        bed_code TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'vacant',
        FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
      )
    ''');

    await db.execute('''
      CREATE TABLE tenants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        dob TEXT,
        permanent_address TEXT,
        emergency_name TEXT,
        emergency_phone TEXT,
        whatsapp_opt_in INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        notes TEXT,
        id_type TEXT,
        id_number TEXT,
        work_company TEXT,
        work_address TEXT
      )
    ''');

    await db.execute('''
      CREATE TABLE message_templates (
        template_key TEXT PRIMARY KEY,
        body TEXT NOT NULL
      )
    ''');

    await db.execute('''
      CREATE TABLE deposit_ledger (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        assignment_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        event_type TEXT NOT NULL,
        event_date TEXT NOT NULL,
        note TEXT,
        FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE
      )
    ''');

    await db.execute('''
      CREATE TABLE assignments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tenant_id INTEGER NOT NULL,
        bed_id INTEGER NOT NULL,
        branch_id INTEGER NOT NULL,
        monthly_rent REAL NOT NULL,
        deposit_paid REAL NOT NULL DEFAULT 0,
        check_in_date TEXT NOT NULL,
        notice_date TEXT,
        planned_vacate_date TEXT,
        actual_vacate_date TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        settlement_notes TEXT,
        deposit_refund_amount REAL,
        settlement_adjustments REAL NOT NULL DEFAULT 0,
        FOREIGN KEY (tenant_id) REFERENCES tenants(id),
        FOREIGN KEY (bed_id) REFERENCES beds(id),
        FOREIGN KEY (branch_id) REFERENCES branches(id)
      )
    ''');

    await db.execute('''
      CREATE TABLE rent_ledger (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        assignment_id INTEGER NOT NULL,
        period_yyyy_mm TEXT NOT NULL,
        due_amount REAL NOT NULL,
        received_amount REAL NOT NULL DEFAULT 0,
        last_payment_date TEXT,
        status TEXT NOT NULL DEFAULT 'unpaid',
        justification TEXT,
        UNIQUE (assignment_id, period_yyyy_mm),
        FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE
      )
    ''');

    await db.execute('''
      CREATE TABLE expense_categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        is_system INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0
      )
    ''');

    await db.execute('''
      CREATE TABLE expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id INTEGER NOT NULL,
        category_id INTEGER NOT NULL,
        expense_date TEXT NOT NULL,
        amount REAL NOT NULL,
        note TEXT,
        FOREIGN KEY (branch_id) REFERENCES branches(id),
        FOREIGN KEY (category_id) REFERENCES expense_categories(id)
      )
    ''');

    await db.execute('''
      CREATE TABLE rent_payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ledger_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        payment_date TEXT NOT NULL,
        FOREIGN KEY (ledger_id) REFERENCES rent_ledger(id) ON DELETE CASCADE
      )
    ''');

    await db.execute('''
      CREATE TABLE other_income (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id INTEGER NOT NULL,
        income_type TEXT NOT NULL,
        income_date TEXT NOT NULL,
        amount REAL NOT NULL,
        note TEXT,
        FOREIGN KEY (branch_id) REFERENCES branches(id)
      )
    ''');

    const systemCategories = [
      ('Salaries', 1),
      ('Property rent', 2),
      ('Repairs', 3),
      ('Maintenance', 4),
      ('Water', 5),
      ('Electricity', 6),
      ('Internet', 7),
      ('Housekeeping', 8),
      ('Taxes/fees', 9),
      ('Miscellaneous', 10),
    ];
    for (final (name, order) in systemCategories) {
      await db.insert('expense_categories', {
        'name': name,
        'is_system': 1,
        'sort_order': order,
      });
    }
  }
}
