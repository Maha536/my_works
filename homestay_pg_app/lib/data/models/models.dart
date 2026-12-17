enum BedStatus { vacant, occupied, reserved, noticePeriod }

enum AssignmentStatus { active, noticePeriod, vacated }

enum LedgerStatus { unpaid, partial, paid }

enum PgType { coLiving, femaleOnly, boysOnly }

extension PgTypeDb on PgType {
  String get dbValue => switch (this) {
        PgType.coLiving => 'co_living',
        PgType.femaleOnly => 'female_only',
        PgType.boysOnly => 'boys_only',
      };

  static PgType fromDb(String? v) => switch (v) {
        'female_only' => PgType.femaleOnly,
        'boys_only' => PgType.boysOnly,
        _ => PgType.coLiving,
      };

  String get label => switch (this) {
        PgType.coLiving => 'Co-living',
        PgType.femaleOnly => 'Female only',
        PgType.boysOnly => 'Boys only',
      };
}

class CompanySettings {
  CompanySettings({
    required this.companyName,
    required this.rentDueStartDay,
    required this.rentDueEndDay,
    required this.onboardingComplete,
    required this.whatsappAutoEnabled,
    required this.noticeMinDays,
    required this.depositRefundPercent,
  });

  final String companyName;
  final int rentDueStartDay;
  final int rentDueEndDay;
  final bool onboardingComplete;
  final bool whatsappAutoEnabled;
  final int noticeMinDays;
  final double depositRefundPercent;

  factory CompanySettings.fromMap(Map<String, Object?> m) => CompanySettings(
        companyName: m['company_name'] as String,
        rentDueStartDay: m['rent_due_start_day'] as int,
        rentDueEndDay: m['rent_due_end_day'] as int,
        onboardingComplete: (m['onboarding_complete'] as int) == 1,
        whatsappAutoEnabled: (m['whatsapp_auto_enabled'] as int) == 1,
        noticeMinDays: (m['notice_min_days'] as int?) ?? 30,
        depositRefundPercent: (m['deposit_refund_percent'] as num?)?.toDouble() ?? 0.5,
      );
}

class ExpenseCategory {
  ExpenseCategory({
    required this.id,
    required this.name,
    required this.isSystem,
  });

  final int id;
  final String name;
  final bool isSystem;

  factory ExpenseCategory.fromMap(Map<String, Object?> m) => ExpenseCategory(
        id: m['id'] as int,
        name: m['name'] as String,
        isSystem: (m['is_system'] as int) == 1,
      );
}

class ProfitLossSummary {
  ProfitLossSummary({
    required this.rentIncome,
    required this.otherIncome,
    required this.totalExpenses,
    required this.start,
    required this.end,
    required this.branchLabel,
  });

  final double rentIncome;
  final double otherIncome;
  final double totalExpenses;
  final DateTime start;
  final DateTime end;
  final String branchLabel;

  double get totalIncome => rentIncome + otherIncome;
  double get netProfit => totalIncome - totalExpenses;
  bool get isLoss => netProfit < 0;
}


class Branch {
  Branch({
    required this.id,
    required this.name,
    this.address,
    this.managerPhone,
    required this.createdAt,
    required this.pgType,
  });

  final int id;
  final String name;
  final String? address;
  final String? managerPhone;
  final DateTime createdAt;
  final PgType pgType;

  factory Branch.fromMap(Map<String, Object?> m) => Branch(
        id: m['id'] as int,
        name: m['name'] as String,
        address: m['address'] as String?,
        managerPhone: m['manager_phone'] as String?,
        createdAt: DateTime.parse(m['created_at'] as String),
        pgType: PgTypeDb.fromDb(m['pg_type'] as String?),
      );
}

class Room {
  Room({
    required this.id,
    required this.branchId,
    required this.roomNumber,
    this.floorLabel,
    required this.sharingType,
    required this.baseRent,
  });

  final int id;
  final int branchId;
  final String roomNumber;
  final String? floorLabel;
  final int sharingType;
  final double baseRent;

  factory Room.fromMap(Map<String, Object?> m) => Room(
        id: m['id'] as int,
        branchId: m['branch_id'] as int,
        roomNumber: m['room_number'] as String,
        floorLabel: m['floor_label'] as String?,
        sharingType: m['sharing_type'] as int,
        baseRent: (m['base_rent'] as num).toDouble(),
      );
}

class Bed {
  Bed({
    required this.id,
    required this.roomId,
    required this.bedCode,
    required this.status,
  });

  final int id;
  final int roomId;
  final String bedCode;
  final BedStatus status;

  factory Bed.fromMap(Map<String, Object?> m) => Bed(
        id: m['id'] as int,
        roomId: m['room_id'] as int,
        bedCode: m['bed_code'] as String,
        status: _bedStatusFromDb(m['status'] as String),
      );

  static BedStatus _bedStatusFromDb(String v) => switch (v) {
        'occupied' => BedStatus.occupied,
        'reserved' => BedStatus.reserved,
        'notice_period' => BedStatus.noticePeriod,
        _ => BedStatus.vacant,
      };

  static String statusToDb(BedStatus s) => switch (s) {
        BedStatus.occupied => 'occupied',
        BedStatus.reserved => 'reserved',
        BedStatus.noticePeriod => 'notice_period',
        BedStatus.vacant => 'vacant',
      };
}

class Tenant {
  Tenant({
    required this.id,
    required this.fullName,
    required this.phone,
    this.dob,
    this.permanentAddress,
    this.emergencyName,
    this.emergencyPhone,
    required this.whatsappOptIn,
    required this.createdAt,
    this.notes,
    this.idType,
    this.idNumber,
    this.workCompany,
    this.workAddress,
  });

  final int id;
  final String fullName;
  final String phone;
  final DateTime? dob;
  final String? permanentAddress;
  final String? emergencyName;
  final String? emergencyPhone;
  final bool whatsappOptIn;
  final DateTime createdAt;
  final String? notes;
  final String? idType;
  final String? idNumber;
  final String? workCompany;
  final String? workAddress;

  factory Tenant.fromMap(Map<String, Object?> m) => Tenant(
        id: m['id'] as int,
        fullName: m['full_name'] as String,
        phone: m['phone'] as String,
        dob: m['dob'] != null ? DateTime.tryParse(m['dob'] as String) : null,
        permanentAddress: m['permanent_address'] as String?,
        emergencyName: m['emergency_name'] as String?,
        emergencyPhone: m['emergency_phone'] as String?,
        whatsappOptIn: (m['whatsapp_opt_in'] as int) == 1,
        createdAt: DateTime.parse(m['created_at'] as String),
        notes: m['notes'] as String?,
        idType: m['id_type'] as String?,
        idNumber: m['id_number'] as String?,
        workCompany: m['work_company'] as String?,
        workAddress: m['work_address'] as String?,
      );
}

class Assignment {
  Assignment({
    required this.id,
    required this.tenantId,
    required this.bedId,
    required this.branchId,
    required this.monthlyRent,
    required this.depositPaid,
    required this.checkInDate,
    this.noticeDate,
    this.plannedVacateDate,
    this.actualVacateDate,
    required this.status,
  });

  final int id;
  final int tenantId;
  final int bedId;
  final int branchId;
  final double monthlyRent;
  final double depositPaid;
  final DateTime checkInDate;
  final DateTime? noticeDate;
  final DateTime? plannedVacateDate;
  final DateTime? actualVacateDate;
  final AssignmentStatus status;

  bool get isActive =>
      status == AssignmentStatus.active ||
      status == AssignmentStatus.noticePeriod;

  factory Assignment.fromMap(Map<String, Object?> m) => Assignment(
        id: m['id'] as int,
        tenantId: m['tenant_id'] as int,
        bedId: m['bed_id'] as int,
        branchId: m['branch_id'] as int,
        monthlyRent: (m['monthly_rent'] as num).toDouble(),
        depositPaid: (m['deposit_paid'] as num).toDouble(),
        checkInDate: DateTime.parse(m['check_in_date'] as String),
        noticeDate: m['notice_date'] != null
            ? DateTime.parse(m['notice_date'] as String)
            : null,
        plannedVacateDate: m['planned_vacate_date'] != null
            ? DateTime.parse(m['planned_vacate_date'] as String)
            : null,
        actualVacateDate: m['actual_vacate_date'] != null
            ? DateTime.parse(m['actual_vacate_date'] as String)
            : null,
        status: _assignmentStatus(m['status'] as String),
      );

  static AssignmentStatus _assignmentStatus(String v) => switch (v) {
        'notice_period' => AssignmentStatus.noticePeriod,
        'vacated' => AssignmentStatus.vacated,
        _ => AssignmentStatus.active,
      };

  static String statusToDb(AssignmentStatus s) => switch (s) {
        AssignmentStatus.noticePeriod => 'notice_period',
        AssignmentStatus.vacated => 'vacated',
        AssignmentStatus.active => 'active',
      };
}

class RentLedgerRow {
  RentLedgerRow({
    required this.id,
    required this.assignmentId,
    required this.periodYyyyMm,
    required this.dueAmount,
    required this.receivedAmount,
    this.lastPaymentDate,
    required this.status,
    this.justification,
  });

  final int id;
  final int assignmentId;
  final String periodYyyyMm;
  final double dueAmount;
  final double receivedAmount;
  final DateTime? lastPaymentDate;
  final LedgerStatus status;
  final String? justification;

  double get balance => dueAmount - receivedAmount;

  factory RentLedgerRow.fromMap(Map<String, Object?> m) => RentLedgerRow(
        id: m['id'] as int,
        assignmentId: m['assignment_id'] as int,
        periodYyyyMm: m['period_yyyy_mm'] as String,
        dueAmount: (m['due_amount'] as num).toDouble(),
        receivedAmount: (m['received_amount'] as num).toDouble(),
        lastPaymentDate: m['last_payment_date'] != null
            ? DateTime.parse(m['last_payment_date'] as String)
            : null,
        status: _ledgerStatus(m['status'] as String),
        justification: m['justification'] as String?,
      );

  static LedgerStatus _ledgerStatus(String v) => switch (v) {
        'partial' => LedgerStatus.partial,
        'paid' => LedgerStatus.paid,
        _ => LedgerStatus.unpaid,
      };

  static String statusToDb(LedgerStatus s) => switch (s) {
        LedgerStatus.partial => 'partial',
        LedgerStatus.paid => 'paid',
        LedgerStatus.unpaid => 'unpaid',
      };
}
