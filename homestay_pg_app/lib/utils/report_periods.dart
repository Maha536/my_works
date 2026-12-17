enum ReportPeriodType { monthly, quarterly, halfYearly, yearly }

class ReportPeriods {
  static ({DateTime start, DateTime end, String label}) resolve(
    ReportPeriodType type,
    DateTime anchor,
  ) {
    final y = anchor.year;
    final m = anchor.month;
    switch (type) {
      case ReportPeriodType.monthly:
        final start = DateTime(y, m, 1);
        final end = DateTime(y, m + 1, 0);
        return (start: start, end: end, label: '$y-${m.toString().padLeft(2, '0')}');
      case ReportPeriodType.quarterly:
        final q = ((m - 1) ~/ 3) + 1;
        final startMonth = (q - 1) * 3 + 1;
        final start = DateTime(y, startMonth, 1);
        final end = DateTime(y, startMonth + 3, 0);
        return (start: start, end: end, label: 'Q$q $y');
      case ReportPeriodType.halfYearly:
        final startMonth = m <= 6 ? 1 : 7;
        final start = DateTime(y, startMonth, 1);
        final end = DateTime(y, startMonth + 6, 0);
        return (start: start, end: end, label: startMonth == 1 ? 'H1 $y' : 'H2 $y');
      case ReportPeriodType.yearly:
        return (
          start: DateTime(y, 1, 1),
          end: DateTime(y, 12, 31),
          label: '$y',
        );
    }
  }
}
