import 'dart:io';

import 'package:intl/intl.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';

class ListExportService {
  static String _csvCell(Object? value) {
    final s = value?.toString() ?? '';
    if (s.contains(',') || s.contains('"') || s.contains('\n')) {
      return '"${s.replaceAll('"', '""')}"';
    }
    return s;
  }

  static String _rowsToCsv(List<String> headers, List<List<Object?>> rows) {
    final lines = <String>[
      headers.map(_csvCell).join(','),
      for (final row in rows) row.map(_csvCell).join(','),
    ];
    return lines.join('\n');
  }

  static Future<void> shareCsv({
    required String fileName,
    required List<String> headers,
    required List<List<Object?>> rows,
    String? shareSubject,
  }) async {
    final csv = _rowsToCsv(headers, rows);
    final dir = await getTemporaryDirectory();
    final stamp = DateFormat('yyyyMMdd-HHmm').format(DateTime.now());
    final file = File('${dir.path}/$fileName-$stamp.csv');
    await file.writeAsString(csv, flush: true);
    await SharePlus.instance.share(
      ShareParams(
        files: [XFile(file.path)],
        subject: shareSubject ?? fileName,
        text: 'Homestay/PG export: $fileName',
      ),
    );
  }
}
