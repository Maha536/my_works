import 'package:intl/intl.dart';
import 'package:sqflite/sqflite.dart';

import '../database/app_database.dart';
import '../models/models.dart';

class DashboardStats {
  DashboardStats({
    required this.totalBeds,
    required this.occupied,
    required this.vacant,
    required this.noticePeriod,
    required this.outstandingRent,
  });

  final int totalBeds;
  final int occupied;
  final int vacant;
  final int noticePeriod;
  final double outstandingRent;
}

class HomestayRepository {
  HomestayRepository({AppDatabase? database})
      : _dbProvider = database ?? AppDatabase.instance;

  final AppDatabase _dbProvider;

  Future<Database> get _db => _dbProvider.database;

  Future<CompanySettings?> getCompanySettings() async {
    final db = await _db;
    final rows = await db.query('company_settings', where: 'id = 1');
    if (rows.isEmpty) return null;
    return CompanySettings.fromMap(rows.first);
  }

  Future<void> completeOnboarding({
    required String companyName,
    required String branchName,
    String? branchAddress,
    String? managerPhone,
  }) async {
    final db = await _db;
    final now = DateTime.now().toIso8601String();
    await db.insert('company_settings', {
      'id': 1,
      'company_name': companyName,
      'rent_due_start_day': 1,
      'rent_due_end_day': 10,
      'onboarding_complete': 1,
      'whatsapp_auto_enabled': 0,
      'notice_min_days': 30,
      'deposit_refund_percent': 0.5,
    });
    await db.insert('branches', {
      'name': branchName,
      'address': branchAddress,
      'manager_phone': managerPhone,
      'created_at': now,
    });
  }

  Future<List<Branch>> listBranches() async {
    final db = await _db;
    final rows = await db.query('branches', orderBy: 'name ASC');
    return rows.map(Branch.fromMap).toList();
  }

  Future<int> insertBranch({
    required String name,
    String? address,
    String? managerPhone,
  }) async {
    final db = await _db;
    return db.insert('branches', {
      'name': name,
      'address': address,
      'manager_phone': managerPhone,
      'created_at': DateTime.now().toIso8601String(),
    });
  }

  Future<List<Room>> listRooms(int branchId) async {
    final db = await _db;
    final rows = await db.query(
      'rooms',
      where: 'branch_id = ?',
      whereArgs: [branchId],
      orderBy: 'room_number ASC',
    );
    return rows.map(Room.fromMap).toList();
  }

  Future<int> insertRoom({
    required int branchId,
    required String roomNumber,
    String? floorLabel,
    required int sharingType,
    required double baseRent,
  }) async {
    final db = await _db;
    final roomId = await db.insert('rooms', {
      'branch_id': branchId,
      'room_number': roomNumber,
      'floor_label': floorLabel,
      'sharing_type': sharingType,
      'base_rent': baseRent,
    });
  for (var i = 0; i < sharingType; i++) {
      final code = String.fromCharCode(65 + i);
      await db.insert('beds', {
        'room_id': roomId,
        'bed_code': code,
        'status': 'vacant',
      });
    }
    return roomId;
  }

  Future<List<Bed>> listBedsForRoom(int roomId) async {
    final db = await _db;
    final rows = await db.query(
      'beds',
      where: 'room_id = ?',
      whereArgs: [roomId],
      orderBy: 'bed_code ASC',
    );
    return rows.map(Bed.fromMap).toList();
  }

  Future<List<Map<String, Object?>>> listBedsWithRoomForBranch(
    int branchId,
  ) async {
    final db = await _db;
    return db.rawQuery(
      '''
      SELECT b.id AS bed_id, b.bed_code, b.status, r.room_number, r.id AS room_id,
             r.sharing_type, r.base_rent
      FROM beds b
      INNER JOIN rooms r ON r.id = b.room_id
      WHERE r.branch_id = ?
      ORDER BY r.room_number, b.bed_code
      ''',
      [branchId],
    );
  }

  /// One row per bed, with optional active tenant columns (for CSV export).
  Future<List<Map<String, Object?>>> branchRoomsInventoryRows(int branchId) async {
    final db = await _db;
    return db.rawQuery(
      '''
      SELECT r.floor_label, r.room_number, r.sharing_type, r.base_rent,
             b.bed_code, b.status AS bed_status,
             t.full_name AS tenant_name, t.phone AS tenant_phone,
             a.monthly_rent, a.status AS assignment_status
      FROM beds b
      INNER JOIN rooms r ON r.id = b.room_id
      LEFT JOIN assignments a ON a.bed_id = b.id AND a.status IN ('active', 'notice_period')
      LEFT JOIN tenants t ON t.id = a.tenant_id
      WHERE r.branch_id = ?
      ORDER BY COALESCE(r.floor_label, ''), r.room_number, b.bed_code
      ''',
      [branchId],
    );
  }

  /// Active tenants in branch with room/bed (for CSV export).
  Future<List<Map<String, Object?>>> branchActiveTenantsExportRows(int branchId) async {
    final db = await _db;
    return db.rawQuery(
      '''
      SELECT t.full_name, t.phone, t.id_type, t.id_number, t.work_company,
             r.room_number, b.bed_code, a.monthly_rent, a.check_in_date, a.status
      FROM assignments a
      INNER JOIN tenants t ON t.id = a.tenant_id
      INNER JOIN beds b ON b.id = a.bed_id
      INNER JOIN rooms r ON r.id = b.room_id
      WHERE a.branch_id = ? AND a.status IN ('active', 'notice_period')
      ORDER BY r.room_number, b.bed_code
      ''',
      [branchId],
    );
  }

  /// All tenant profiles with optional current bed (for CSV export).
  Future<List<Map<String, Object?>>> allTenantsExportRows() async {
    final db = await _db;
    return db.rawQuery(
      '''
      SELECT t.full_name, t.phone, t.id_type, t.id_number, t.dob,
             t.work_company, t.permanent_address, t.created_at,
             r.room_number, b.bed_code, a.status AS assignment_status
      FROM tenants t
      LEFT JOIN assignments a ON a.tenant_id = t.id AND a.status IN ('active', 'notice_period')
      LEFT JOIN beds b ON b.id = a.bed_id
      LEFT JOIN rooms r ON r.id = b.room_id
      ORDER BY t.full_name
      ''',
    );
  }

  Future<List<Tenant>> listTenants() async {
    final db = await _db;
    final rows = await db.query('tenants', orderBy: 'full_name ASC');
    return rows.map(Tenant.fromMap).toList();
  }

  Future<int> insertTenant({
    required String fullName,
    required String phone,
    bool whatsappOptIn = true,
    String? notes,
    DateTime? dob,
    String? permanentAddress,
    String? idType,
    String? idNumber,
    String? workCompany,
    String? workAddress,
  }) async {
    final db = await _db;
    return db.insert('tenants', {
      'full_name': fullName,
      'phone': phone,
      'whatsapp_opt_in': whatsappOptIn ? 1 : 0,
      'created_at': DateTime.now().toIso8601String(),
      'notes': notes,
      'dob': dob?.toIso8601String().substring(0, 10),
      'permanent_address': permanentAddress,
      'id_type': idType,
      'id_number': idNumber,
      'work_company': workCompany,
      'work_address': workAddress,
    });
  }

  Future<void> updateTenantProfile(int tenantId, Map<String, Object?> fields) async {
    final db = await _db;
    await db.update('tenants', fields, where: 'id = ?', whereArgs: [tenantId]);
  }

  Future<List<Tenant>> searchTenants(String query) async {
    final db = await _db;
    final q = '%${query.trim()}%';
    final rows = await db.query(
      'tenants',
      where: 'full_name LIKE ? OR phone LIKE ? OR id_number LIKE ?',
      whereArgs: [q, q, q],
      orderBy: 'full_name ASC',
    );
    return rows.map(Tenant.fromMap).toList();
  }

  Future<void> updateBranchPgType(int branchId, PgType type) async {
    final db = await _db;
    await db.update(
      'branches',
      {'pg_type': type.dbValue},
      where: 'id = ?',
      whereArgs: [branchId],
    );
  }

  Future<Assignment?> activeAssignmentForBed(int bedId) async {
    final db = await _db;
    final rows = await db.query(
      'assignments',
      where: 'bed_id = ? AND status IN (?, ?)',
      whereArgs: [bedId, 'active', 'notice_period'],
      limit: 1,
    );
    if (rows.isEmpty) return null;
    return Assignment.fromMap(rows.first);
  }

  Future<int> createAssignment({
    required int tenantId,
    required int bedId,
    required int branchId,
    required double monthlyRent,
    required double depositPaid,
    required DateTime checkInDate,
    required double firstMonthDue,
  }) async {
    final db = await _db;
    return db.transaction((txn) async {
      final assignmentId = await txn.insert('assignments', {
        'tenant_id': tenantId,
        'bed_id': bedId,
        'branch_id': branchId,
        'monthly_rent': monthlyRent,
        'deposit_paid': depositPaid,
        'check_in_date': checkInDate.toIso8601String(),
        'status': 'active',
      });
      await txn.update(
        'beds',
        {'status': 'occupied'},
        where: 'id = ?',
        whereArgs: [bedId],
      );
      final period = DateFormat('yyyy-MM').format(checkInDate);
      await txn.insert('rent_ledger', {
        'assignment_id': assignmentId,
        'period_yyyy_mm': period,
        'due_amount': firstMonthDue,
        'received_amount': 0,
        'status': 'unpaid',
      });
      if (depositPaid > 0) {
        await txn.insert('deposit_ledger', {
          'assignment_id': assignmentId,
          'amount': depositPaid,
          'event_type': 'initial',
          'event_date': checkInDate.toIso8601String(),
          'note': 'Security deposit at check-in',
        });
      }
      return assignmentId;
    });
  }

  Future<List<RentLedgerRow>> ledgerForAssignment(int assignmentId) async {
    final db = await _db;
    final rows = await db.query(
      'rent_ledger',
      where: 'assignment_id = ?',
      whereArgs: [assignmentId],
      orderBy: 'period_yyyy_mm DESC',
    );
    return rows.map(RentLedgerRow.fromMap).toList();
  }

  Future<void> recordRentPayment({
    required int ledgerId,
    required double amountReceived,
    required DateTime paymentDate,
    bool forcePaid = false,
    String? justification,
  }) async {
    final db = await _db;
    final rows = await db.query('rent_ledger', where: 'id = ?', whereArgs: [ledgerId]);
    if (rows.isEmpty) return;
    final row = RentLedgerRow.fromMap(rows.first);
    final newReceived = row.receivedAmount + amountReceived;
    final balance = row.dueAmount - newReceived;

    LedgerStatus status;
    if (balance <= 0) {
      status = LedgerStatus.paid;
    } else if (newReceived > 0) {
      status = forcePaid ? LedgerStatus.paid : LedgerStatus.partial;
    } else {
      status = LedgerStatus.unpaid;
    }

    if (forcePaid && balance > 0 && (justification == null || justification.trim().isEmpty)) {
      throw ArgumentError('Justification required when marking paid with balance due.');
    }

    await db.transaction((txn) async {
      await txn.update(
        'rent_ledger',
        {
          'received_amount': newReceived,
          'last_payment_date': paymentDate.toIso8601String(),
          'status': RentLedgerRow.statusToDb(status),
          'justification': justification,
        },
        where: 'id = ?',
        whereArgs: [ledgerId],
      );
      if (amountReceived > 0) {
        await txn.insert('rent_payments', {
          'ledger_id': ledgerId,
          'amount': amountReceived,
          'payment_date': paymentDate.toIso8601String(),
        });
      }
    });
  }

  Future<void> ensureCurrentMonthLedger(int assignmentId, double monthlyRent) async {
    final db = await _db;
    final period = DateFormat('yyyy-MM').format(DateTime.now());
    final existing = await db.query(
      'rent_ledger',
      where: 'assignment_id = ? AND period_yyyy_mm = ?',
      whereArgs: [assignmentId, period],
    );
    if (existing.isNotEmpty) return;
    await db.insert('rent_ledger', {
      'assignment_id': assignmentId,
      'period_yyyy_mm': period,
      'due_amount': monthlyRent,
      'received_amount': 0,
      'status': 'unpaid',
    });
  }

  Future<List<Map<String, Object?>>> outstandingLedgerForBranch(int branchId) async {
    final db = await _db;
    return db.rawQuery(
      '''
      SELECT l.*, t.full_name, t.phone, a.monthly_rent
      FROM rent_ledger l
      INNER JOIN assignments a ON a.id = l.assignment_id
      INNER JOIN tenants t ON t.id = a.tenant_id
      WHERE a.branch_id = ?
        AND a.status IN ('active', 'notice_period')
        AND l.status IN ('unpaid', 'partial')
      ORDER BY l.period_yyyy_mm DESC, t.full_name
      ''',
      [branchId],
    );
  }

  Future<DashboardStats> dashboardForBranch(int branchId) async {
    final db = await _db;
    final bedRows = await listBedsWithRoomForBranch(branchId);
    var occupied = 0;
    var vacant = 0;
    var notice = 0;
    for (final row in bedRows) {
      switch (row['status'] as String) {
        case 'occupied':
          occupied++;
        case 'notice_period':
          notice++;
        default:
          vacant++;
      }
    }

    final outRows = await db.rawQuery(
      '''
      SELECT SUM(l.due_amount - l.received_amount) AS outstanding
      FROM rent_ledger l
      INNER JOIN assignments a ON a.id = l.assignment_id
      WHERE a.branch_id = ?
        AND a.status IN ('active', 'notice_period')
        AND l.status IN ('unpaid', 'partial')
      ''',
      [branchId],
    );
    final outstanding = (outRows.first['outstanding'] as num?)?.toDouble() ?? 0;

    return DashboardStats(
      totalBeds: bedRows.length,
      occupied: occupied,
      vacant: vacant,
      noticePeriod: notice,
      outstandingRent: outstanding,
    );
  }

  Future<List<Assignment>> assignmentsForTenant(int tenantId) async {
    final db = await _db;
    final rows = await db.query(
      'assignments',
      where: 'tenant_id = ?',
      whereArgs: [tenantId],
      orderBy: 'check_in_date DESC',
    );
    return rows.map(Assignment.fromMap).toList();
  }

  Future<List<Map<String, Object?>>> activeAssignmentsInBranch(int branchId) async {
    final db = await _db;
    return db.rawQuery(
      '''
      SELECT a.*, a.tenant_id, t.full_name, t.phone, r.room_number, b.bed_code
      FROM assignments a
      INNER JOIN tenants t ON t.id = a.tenant_id
      INNER JOIN beds b ON b.id = a.bed_id
      INNER JOIN rooms r ON r.id = b.room_id
      WHERE a.branch_id = ? AND a.status IN ('active', 'notice_period')
      ORDER BY r.room_number, b.bed_code
      ''',
      [branchId],
    );
  }

  Future<void> updateDepositPolicy({
    required int noticeMinDays,
    required double depositRefundPercent,
  }) async {
    final db = await _db;
    await db.update(
      'company_settings',
      {
        'notice_min_days': noticeMinDays,
        'deposit_refund_percent': depositRefundPercent,
      },
      where: 'id = 1',
    );
  }

  Future<Tenant?> findTenantByPhone(String phone) async {
    final db = await _db;
    final rows = await db.query(
      'tenants',
      where: 'phone = ?',
      whereArgs: [phone.trim()],
      limit: 1,
    );
    if (rows.isEmpty) return null;
    return Tenant.fromMap(rows.first);
  }

  Future<Map<String, Object?>?> assignmentDetail(int assignmentId) async {
    final db = await _db;
    final rows = await db.rawQuery(
      '''
      SELECT a.*, t.id AS tenant_id, t.full_name, t.phone, t.dob, t.id_type, t.id_number,
             t.work_company, t.work_address, t.permanent_address, t.whatsapp_opt_in,
             r.room_number, b.bed_code, b.id AS bed_id
      FROM assignments a
      INNER JOIN tenants t ON t.id = a.tenant_id
      INNER JOIN beds b ON b.id = a.bed_id
      INNER JOIN rooms r ON r.id = b.room_id
      WHERE a.id = ?
      ''',
      [assignmentId],
    );
    if (rows.isEmpty) return null;
    return rows.first;
  }

  double suggestedDepositRefund({
    required double depositPaid,
    required DateTime noticeDate,
    required DateTime plannedVacateDate,
    required int noticeMinDays,
    required double refundPercent,
  }) {
    final days = plannedVacateDate.difference(noticeDate).inDays;
    if (days >= noticeMinDays) {
      return depositPaid * refundPercent;
    }
    return 0;
  }

  Future<void> submitNotice({
    required int assignmentId,
    required int bedId,
    required DateTime noticeDate,
    required DateTime plannedVacateDate,
  }) async {
    final db = await _db;
    await db.transaction((txn) async {
      await txn.update(
        'assignments',
        {
          'notice_date': noticeDate.toIso8601String(),
          'planned_vacate_date': plannedVacateDate.toIso8601String(),
          'status': 'notice_period',
        },
        where: 'id = ?',
        whereArgs: [assignmentId],
      );
      await txn.update(
        'beds',
        {'status': 'notice_period'},
        where: 'id = ?',
        whereArgs: [bedId],
      );
    });
  }

  Future<void> completeVacate({
    required int assignmentId,
    required int bedId,
    required DateTime vacateDate,
    required double depositRefundAmount,
    required double settlementAdjustments,
    String? settlementNotes,
  }) async {
    final db = await _db;
    await db.transaction((txn) async {
      await txn.update(
        'assignments',
        {
          'actual_vacate_date': vacateDate.toIso8601String(),
          'status': 'vacated',
          'deposit_refund_amount': depositRefundAmount,
          'settlement_adjustments': settlementAdjustments,
          'settlement_notes': settlementNotes,
        },
        where: 'id = ?',
        whereArgs: [assignmentId],
      );
      await txn.update(
        'beds',
        {'status': 'vacant'},
        where: 'id = ?',
        whereArgs: [bedId],
      );
      if (depositRefundAmount != 0) {
        await txn.insert('deposit_ledger', {
          'assignment_id': assignmentId,
          'amount': -depositRefundAmount,
          'event_type': 'refund',
          'event_date': vacateDate.toIso8601String(),
          'note': settlementNotes,
        });
      }
    });
  }

  Future<void> syncMonthlyLedgersForBranch(int branchId) async {
    final db = await _db;
    final assignments = await db.query(
      'assignments',
      where: 'branch_id = ? AND status IN (?, ?)',
      whereArgs: [branchId, 'active', 'notice_period'],
    );
    for (final row in assignments) {
      final assignmentId = row['id'] as int;
      final rent = (row['monthly_rent'] as num).toDouble();
      await ensureCurrentMonthLedger(assignmentId, rent);
    }
  }

  Future<List<Map<String, Object?>>> vacancyPipeline(int branchId) async {
    final db = await _db;
    return db.rawQuery(
      '''
      SELECT a.planned_vacate_date, t.full_name, r.room_number, b.bed_code
      FROM assignments a
      INNER JOIN tenants t ON t.id = a.tenant_id
      INNER JOIN beds b ON b.id = a.bed_id
      INNER JOIN rooms r ON r.id = b.room_id
      WHERE a.branch_id = ? AND a.status = 'notice_period'
      ORDER BY a.planned_vacate_date ASC
      ''',
      [branchId],
    );
  }

  Future<List<ExpenseCategory>> listExpenseCategories() async {
    final db = await _db;
    final rows = await db.query('expense_categories', orderBy: 'sort_order ASC, name ASC');
    return rows.map(ExpenseCategory.fromMap).toList();
  }

  Future<int> addExpenseCategory(String name) async {
    final db = await _db;
    return db.insert('expense_categories', {
      'name': name.trim(),
      'is_system': 0,
      'sort_order': 99,
    });
  }

  Future<int> insertExpense({
    required int branchId,
    required int categoryId,
    required DateTime date,
    required double amount,
    String? note,
  }) async {
    final db = await _db;
    return db.insert('expenses', {
      'branch_id': branchId,
      'category_id': categoryId,
      'expense_date': date.toIso8601String().substring(0, 10),
      'amount': amount,
      'note': note,
    });
  }

  Future<int> insertOtherIncome({
    required int branchId,
    required String incomeType,
    required DateTime date,
    required double amount,
    String? note,
  }) async {
    final db = await _db;
    return db.insert('other_income', {
      'branch_id': branchId,
      'income_type': incomeType,
      'income_date': date.toIso8601String().substring(0, 10),
      'amount': amount,
      'note': note,
    });
  }

  Future<double> rentCollectedInRange({
    int? branchId,
    required DateTime start,
    required DateTime end,
  }) async {
    final db = await _db;
    final startIso = start.toIso8601String();
    final endIso = end.add(const Duration(days: 1)).toIso8601String();
    final args = <Object?>[startIso, endIso];
    var branchFilter = '';
    if (branchId != null) {
      branchFilter = 'AND a.branch_id = ?';
      args.add(branchId);
    }
    final rows = await db.rawQuery(
      '''
      SELECT COALESCE(SUM(p.amount), 0) AS total
      FROM rent_payments p
      INNER JOIN rent_ledger l ON l.id = p.ledger_id
      INNER JOIN assignments a ON a.id = l.assignment_id
      WHERE p.payment_date >= ?
        AND p.payment_date < ?
        $branchFilter
      ''',
      args,
    );
    return (rows.first['total'] as num).toDouble();
  }

  Future<double> otherIncomeInRange({
    int? branchId,
    required DateTime start,
    required DateTime end,
  }) async {
    final db = await _db;
    final args = <Object?>[
      start.toIso8601String().substring(0, 10),
      end.toIso8601String().substring(0, 10),
    ];
    var branchFilter = '';
    if (branchId != null) {
      branchFilter = 'AND branch_id = ?';
      args.add(branchId);
    }
    final rows = await db.rawQuery(
      '''
      SELECT COALESCE(SUM(amount), 0) AS total FROM other_income
      WHERE income_date >= ? AND income_date <= ? $branchFilter
      ''',
      args,
    );
    return (rows.first['total'] as num).toDouble();
  }

  Future<double> expensesInRange({
    int? branchId,
    required DateTime start,
    required DateTime end,
  }) async {
    final db = await _db;
    final args = <Object?>[
      start.toIso8601String().substring(0, 10),
      end.toIso8601String().substring(0, 10),
    ];
    var branchFilter = '';
    if (branchId != null) {
      branchFilter = 'AND branch_id = ?';
      args.add(branchId);
    }
    final rows = await db.rawQuery(
      '''
      SELECT COALESCE(SUM(amount), 0) AS total FROM expenses
      WHERE expense_date >= ? AND expense_date <= ? $branchFilter
      ''',
      args,
    );
    return (rows.first['total'] as num).toDouble();
  }

  Future<List<Map<String, Object?>>> expensesDetailInRange({
    int? branchId,
    required DateTime start,
    required DateTime end,
  }) async {
    final db = await _db;
    final args = <Object?>[
      start.toIso8601String().substring(0, 10),
      end.toIso8601String().substring(0, 10),
    ];
    var branchFilter = '';
    if (branchId != null) {
      branchFilter = 'AND e.branch_id = ?';
      args.add(branchId);
    }
    return db.rawQuery(
      '''
      SELECT e.*, c.name AS category_name
      FROM expenses e
      INNER JOIN expense_categories c ON c.id = e.category_id
      WHERE e.expense_date >= ? AND e.expense_date <= ? $branchFilter
      ORDER BY e.expense_date
      ''',
      args,
    );
  }

  Future<List<Map<String, Object?>>> otherIncomeDetailInRange({
    int? branchId,
    required DateTime start,
    required DateTime end,
  }) async {
    final db = await _db;
    final args = <Object?>[
      start.toIso8601String().substring(0, 10),
      end.toIso8601String().substring(0, 10),
    ];
    var branchFilter = '';
    if (branchId != null) {
      branchFilter = 'AND branch_id = ?';
      args.add(branchId);
    }
    return db.rawQuery(
      '''
      SELECT * FROM other_income
      WHERE income_date >= ? AND income_date <= ? $branchFilter
      ORDER BY income_date
      ''',
      args,
    );
  }

  Future<List<Map<String, Object?>>> currentMonthLedgerForBranch(
    int branchId, {
    String? statusFilter,
  }) async {
    final db = await _db;
    final period = DateFormat('yyyy-MM').format(DateTime.now());
    var statusClause = '';
    final args = <Object?>[branchId, period];
    if (statusFilter == 'unpaid') {
      statusClause = "AND l.status IN ('unpaid', 'partial')";
    } else if (statusFilter != null && statusFilter != 'all') {
      statusClause = 'AND l.status = ?';
      args.add(statusFilter);
    }
    return db.rawQuery(
      '''
      SELECT l.*, t.full_name, t.phone, a.monthly_rent, a.deposit_paid, a.id AS assignment_id
      FROM rent_ledger l
      INNER JOIN assignments a ON a.id = l.assignment_id
      INNER JOIN tenants t ON t.id = a.tenant_id
      WHERE a.branch_id = ?
        AND l.period_yyyy_mm = ?
        AND a.status IN ('active', 'notice_period')
        $statusClause
      ORDER BY t.full_name
      ''',
      args,
    );
  }

  Future<double> totalActiveDepositsForBranch(int branchId) async {
    final db = await _db;
    final rows = await db.rawQuery(
      '''
      SELECT COALESCE(SUM(deposit_paid), 0) AS total
      FROM assignments
      WHERE branch_id = ? AND status IN ('active', 'notice_period')
      ''',
      [branchId],
    );
    return (rows.first['total'] as num).toDouble();
  }

  Future<List<Map<String, Object?>>> depositLedgerForAssignment(int assignmentId) async {
    final db = await _db;
    return db.query(
      'deposit_ledger',
      where: 'assignment_id = ?',
      whereArgs: [assignmentId],
      orderBy: 'event_date DESC',
    );
  }

  Future<void> addDepositTopUp({
    required int assignmentId,
    required double amount,
    String? note,
  }) async {
    final db = await _db;
    await db.transaction((txn) async {
      await txn.insert('deposit_ledger', {
        'assignment_id': assignmentId,
        'amount': amount,
        'event_type': 'top_up',
        'event_date': DateTime.now().toIso8601String(),
        'note': note,
      });
      final rows = await txn.query('assignments', where: 'id = ?', whereArgs: [assignmentId]);
      if (rows.isNotEmpty) {
        final current = (rows.first['deposit_paid'] as num).toDouble();
        await txn.update(
          'assignments',
          {'deposit_paid': current + amount},
          where: 'id = ?',
          whereArgs: [assignmentId],
        );
      }
    });
  }

  Future<Tenant?> getTenant(int tenantId) async {
    final db = await _db;
    final rows = await db.query('tenants', where: 'id = ?', whereArgs: [tenantId], limit: 1);
    if (rows.isEmpty) return null;
    return Tenant.fromMap(rows.first);
  }

  Future<ProfitLossSummary> buildPnl({
    int? branchId,
    required DateTime start,
    required DateTime end,
    required String branchLabel,
  }) async {
    final rent = await rentCollectedInRange(branchId: branchId, start: start, end: end);
    final other = await otherIncomeInRange(branchId: branchId, start: start, end: end);
    final exp = await expensesInRange(branchId: branchId, start: start, end: end);
    return ProfitLossSummary(
      rentIncome: rent,
      otherIncome: other,
      totalExpenses: exp,
      start: start,
      end: end,
      branchLabel: branchLabel,
    );
  }
}
